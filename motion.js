(() => {
  'use strict';
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const highContrast = matchMedia('(forced-colors: active)');
  const { sin, cos, PI } = Math;
  const surfaces = [];
  const example = document.querySelector('#example');
  const exampleControl = document.createElement('button');
  let exampleMotion = null;
  let frame = 0, lastTime = 0, time = 0;

  function animate(now) {
    frame = 0;
    if (now - lastTime >= 1000 / 32) {
      if (lastTime) time += Math.min(75,now - lastTime) / 1000;
      lastTime = now;
      for (const s of surfaces) if (s.active && s.ctx) draw(s);
    }
    frame = requestAnimationFrame(animate);
  }

  function sync() {
    const dialog = document.querySelector('dialog[open]');
    // A paused example must never stop the project brief or page.
    if (dialog !== example) exampleMotion = null;
    const playing = !highContrast.matches && (exampleMotion ?? !motionPreference.matches);
    const run = playing && !document.hidden;
    document.documentElement.classList.toggle('background-active',run && !dialog);
    document.documentElement.classList.toggle('background-enabled',playing);
    if (example && dialog === example) {
      const label = (playing ? 'Pause' : 'Play') + ' background animation';
      exampleControl.title = label;
      exampleControl.setAttribute('aria-label',label);
      exampleControl.dataset.playing = String(playing);
    }
    let render = false;
    for (const s of surfaces) {
      s.active = run && s.visible && dialog === s.dialog;
      s.layer.classList.toggle('is-moving',s.active);
      if (s.active && s.ctx) render = true;
    }
    if (run && render) {
      if (!frame) frame = requestAnimationFrame(animate);
    } else {
      if (frame) cancelAnimationFrame(frame);
      frame = lastTime = 0;
    }
  }
  // Curve the wave around the space occupied by the headline and product art.
  // Each strand travels on a slightly different path through the same field.
  function wave(s,x,f,t) {
    const u = f - .5;
    const cycle = 2*PI*x;
    // Each section reserves space for its text, using the margins and gutters for motion.
    if(s.shape === 'divisions'){
      return (s.stacked ? .50 : .92) + (s.stacked ? .055 : .145) *
        (.58*sin(cycle*1.45 + t*.85 + f) + .58*u*cos(cycle*3.3 - t*.53) + .36*sin(cycle*2.6-t*.6+f*2));
    }
    if(s.shape === 'solutions'){
      const arc = .07*sin(cycle*1.35 + t*.56 + f*1.45) + .04*cos(cycle*2.6-t*.69) +
        u*(.18*sin(cycle*.82 + t*.53)+.08*cos(cycle*2.55-t*.71));
      if(s.tail) return .946 + arc*(s.narrow ? .30 : .53);
      return s.narrow ? .118 + arc*.55 : .177 + .11*cos(cycle*1.56 - 1.2) + arc;
    }
    if(s.shape === 'about'){
      const drift=.09*sin(cycle*1.18 + t*.51 + f*1.34) + u*(.23*cos(cycle*1.25 + t*.58) + .12) + .024*sin(cycle*3-t*.68);
      return s.stacked ? .48 + .23*sin(x*4.7+t*.34) + drift : .98 - .92*x + drift;
    }
    if(s.shape === 'footer' || s.shape === 'example' || s.shape === 'brief'){
      const flow=.115*sin(cycle*1.25 + t*.54 + f*1.25) + .052*cos(cycle*2.15 - t*.76) + u*.27*cos(cycle*1.4+t*.57);
      if(s.dialog) return (s.shape==='brief' ? .103 : .905) + flow*.49;
      return (s.narrow ? .74 : .87) - .47*x + flow;
    }
    if(s.shape === 'faq'){
      return .896 + .05*cos(cycle*.8+t*.55) + .045*sin(cycle*1.1-t*.73 + f*1.15) + u*.16*cos(cycle*1.4+t*.7);
    }
    if (s.banner) {
      const field = .83 - .30*x + .14*sin(cycle*1.33 + t*.56 - 1.8) +
        .093*cos(cycle*1.89 - t*.5 + .85) +
        u*(.42*sin(cycle*1.28 + .42*t + .45) + .2*cos(cycle*2.4 - t*.28)) +
        .044*sin(cycle*2.8 - .84*t + f*3.2);
      return s.narrow ? .86 + (field-.67)*.33 : field;
    }
    if (s.narrow) {
      return .73 + .15*sin(4.7*x + t*.38) + .047*cos(7.2*x - t*.52) +
        u*(.19*cos(6.2*x + t*.44) + .12*sin(10*x - t*.33)) +
        .025*sin(11*x + f*2.3 + t*.73);
    }
    const a = Math.max(0,Math.min(1,(x - .38) / .49));
    const blend = a*a*(3 - 2*a);
    const spread = .125 + .26*blend;
    const height = .936 - .545*blend;
    const y = height + (.033 + .097*blend)*sin(cycle*1.2 + .53*t - 1.1) +
      (.025 + blend*.078)*sin(cycle*1.92 - t*.39 + .24) +
      (u * spread)*(sin(cycle*1.5 + .54*t + 1.32) + .48*cos(cycle*2.44 - .34*t)) +
      (.022 + blend*.056)*sin(cycle*1.5 + f*3.7 - .78*t);
    // Keep a band of clear space under the two hero actions at every phase.
    const edge = Math.max(0, Math.min(1, (x - s.safeX + .025) / .12));
    const guard = 1 - edge*edge*(3-2*edge);
    return y + guard * Math.max(0, s.safeY - y)*.86;
  }

  function size(s) {
    const w = s.layer.clientWidth, h = s.layer.clientHeight;
    if (!w || !h || !s.ctx) return;
    if (s.w === w && s.h === h && s.ratio === devicePixelRatio) return;
    s.w=w; s.h=h; s.ratio=devicePixelRatio;
    s.narrow = innerWidth <= 720;
    s.stacked = innerWidth <= 850;
    if (s.shape === 'hero' && !s.narrow) {
      const guard = s.layer.parentElement.querySelector('#play-reel,[data-back-home]');
      const actions = (guard || s.layer.parentElement).getBoundingClientRect();
      const field = s.layer.getBoundingClientRect();
      s.safeX = (actions.right-field.left)/w;
      s.safeY = (actions.bottom-field.top+28)/h;
    }
    const ratio = Math.min(s.ratio,1.65,Math.sqrt((s.shape==='hero' ? 2300000 : 1300000)/(w*h)));
    const ctx=s.ctx;
    ctx.canvas.width=Math.floor(w*ratio);
    ctx.canvas.height=Math.floor(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    s.steps = Math.max(64,Math.min(212,Math.ceil(w / 7)));
    s.strands = s.shape==='hero' || s.banner ? (s.narrow ? 20 : 30) : (s.narrow ? 13 : 21);
    s.paint = ctx.createLinearGradient(0,0,w,0);
    for(const [x,color] of [[0,'#8addff'],[.26,'#399fff'],[.46,'#5de0ff'],[.6,'#007dff'],[.82,'#459bff'],[1,'#84eaff']]) s.paint.addColorStop(x,color);
    draw(s);
  }

  // Project a rotating set of inclined rings into the open side of a section.
  function rings(s,t) {
    const {ctx,w,h}=s, directory=s.shape==='directory';
    const r=directory ? Math.min(w*.57,h*.92) : Math.min(w*.21,h*.44);
    const cx=directory ? 1.16*w : .20*w;
    const cy=directory ? .54*h : Math.min(.86*h, .64*h+42);
    ctx.save();
    ctx.translate(cx,cy);
    const count=directory ? 27 : 32;
    for(let i=0;i<count;i++){
      const f=i/(count-1);
      const tilt=f*1.96 - .86 + .30*sin(t*.47 + f*2.1);
      const radius=r*(.88+.105*cos(t*.48+f*3.5));
      const minor=radius*(.46 + .28*sin(f*2.5 + t*.46));
      ctx.save();
      ctx.rotate(tilt);
      ctx.lineWidth=directory ? 1 : 1.15;
      ctx.beginPath();
      ctx.ellipse(0,0,radius,minor,0,0,2*PI);
      ctx.strokeStyle=i%5===0?'#69dfff':'#228dff';
      ctx.globalAlpha=.19+.137*sin(t*.77-f*7);
      ctx.stroke();
      if(i%3===0){
        const angle=t*(.35+f*.31)+i*1.73;
        const x=radius*cos(angle),y=minor*sin(angle);
        ctx.globalAlpha=.75;
        ctx.drawImage(s.glow,x-10,y-10,20,20);
        ctx.beginPath();
        ctx.arc(x,y,1.25,0,PI*2);
        ctx.fillStyle='#adebff';
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function draw(s) {
    if (!s.w || !s.h) return;
    const t = time + s.phase;
    const ctx=s.ctx;
    ctx.clearRect(0,0,s.w,s.h);
    ctx.globalCompositeOperation='lighter';
    if (s.shape==='directory') {
      rings(s,t);
      return;
    }
    s.tail=false;
    strands(s,t);
    if(s.shape==='solutions'){
      s.tail=true;
      strands(s,t+4.7);
    }
  }
  function strands(s,t) {
    if (!s.w || !s.h) return;
    const {ctx,w,h,steps,strands} = s;
    ctx.strokeStyle = s.paint;
    ctx.lineWidth = s.narrow ? .75 : .9;
    for(let row=0; row<strands; row++){
      const f=row/(strands-1);
      ctx.beginPath();
      for(let i=0;i<=steps;i++){
        const x = i/steps;
        ctx.lineTo(x*w,wave(s,x,f,t)*h);
      }
      ctx.globalAlpha = (.17 + .108*cos(f*7.3-t*.72)) * (s.banner ? .72 : 1);
      ctx.stroke();
      if (row===1 || row===strands-2 || row===Math.floor(strands*.51)) {
        ctx.globalAlpha=.034;
        ctx.lineWidth=7;
        ctx.stroke();
        ctx.lineWidth=1.1;
        ctx.globalAlpha=.26;
        ctx.stroke();
        ctx.lineWidth=s.narrow ? .75 : .9;
      }
    }
    // Pinpoints follow the curves. The edge fade hides each loop's reset.
    for(let i=0;i<(s.narrow?23:44);i++){
      const f = (i*0.61803)%1;
      const x = (i*.35617 + t*(.036+.064*f))%1;
      const px = x*w, py = wave(s,x,f,t)*h;
      const radius = .7 + .75*(.5+.5*sin(19*i));
      const alpha = Math.min(1,x*15,(1-x)*15)*(.53+.30*sin(t*1.6+i*3.8));
      ctx.globalAlpha = alpha*.7;
      ctx.drawImage(s.glow,px-radius*6,py-radius*6,radius*12,radius*12);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#bcefff';
      ctx.beginPath();
      ctx.arc(px,py,radius,0,PI*2);
      ctx.fill();
    }
    ctx.globalAlpha=1;
  }

  const glow = document.createElement('canvas');
  glow.width=glow.height=32;
  const gc=glow.getContext('2d');
  if (gc) {
    const g=gc.createRadialGradient(16,16,0,16,16,16);
    g.addColorStop(0,'#63eaff'); g.addColorStop(.27,'#079dff99'); g.addColorStop(1,'#0088ff00');
    gc.fillStyle=g; gc.fillRect(0,0,32,32);
  }
  const observer = new IntersectionObserver(changes=>{
    for (const entry of changes) {
      const s = surfaces.find(s=>s.layer===entry.target);
      s.visible = entry.isIntersecting;
      if (s.visible && s.ctx) size(s);
    }
    sync();
  });
  const resize = new ResizeObserver(entries=>{
    for(const entry of entries) {
      const s=surfaces.find(s=>s.layer===entry.target);
      if(s.visible) size(s);
    }
  });
  exampleControl.type='button';
  exampleControl.className='motion-switch';
  exampleControl.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><g class="pause-icon"><rect x="6" y="4" width="4" height="16" rx="1.4"/><rect x="14" y="4" width="4" height="16" rx="1.4"/></g><path class="resume-icon" d="M6 5a1 1 0 0 1 1.6-.85l12 7a1 1 0 0 1 0 1.7l-12 7A1 1 0 0 1 6 19z"/></svg>';
  exampleControl.addEventListener('click',()=>{
    exampleMotion = exampleControl.dataset.playing !== 'true';
    sync();
  });
  example?.querySelector('.close')?.after(exampleControl);
  const fields = [
    ['#home','hero',0], ['.divisions','divisions',1.9],
    ['#solutions','solutions',4.1], ['#about','about',6.4],
    ['#identity','footer',2.9], ['#why-hydrogen','solutions',5.5],
    ['#standards','footer',7.2], ['#faq','faq',2.5],
    ['.catalog-top','hero',0], ['.catalog-body','solutions',4.1,true],
    ['body:not(:has(main.catalog)) footer','footer',8.5], ['#example .inside','example',1.5], ['#brief .inside','brief',5.3]
  ];
  for(const [selector,shape,phase,sticky] of fields) {
    const section=document.querySelector(selector);
    if (!section || section.hidden) continue;
    const layer=document.createElement('div');
    layer.className='sonic-field';
    layer.setAttribute('aria-hidden','true');
    if(sticky || shape==='directory'){
      // Constrain the scene to the viewport even when all 317 services are expanded.
      const holder=document.createElement('div');
      holder.className='directory-light';
      holder.append(layer);
      section.prepend(holder);
    } else section.prepend(layer);
    const s={layer,shape,phase,dialog:section.closest('dialog'),banner:shape==='banner',visible:false,glow};
    surfaces.push(s);
    if(gc){
      const canvas=document.createElement('canvas');
      s.ctx=canvas.getContext('2d');
      layer.append(canvas);
      resize.observe(layer);
    }
    observer.observe(layer);
  }
  document.fonts.ready.then(()=>{
    for(const s of surfaces) {
      if(s.ctx) {s.ratio = 0; if(s.visible) size(s);}
    }
  });
  motionPreference.addEventListener('change',()=>{
    exampleMotion=null;
    sync();
  });
  highContrast.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  // One shared observer, so folded and offscreen catalogue cards never animate.
  const cardObserver = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle('neon-in-view', entry.isIntersecting);
  });
  const cardSelectors = [
    '.examples .frame', '#landing .hyd-card', '#standards .hyd-accord details', '.questions details',
    '.catalog .stats-grid', '.catalog-service-models', '.catalog-division',
    '.catalog-category', '.catalog-service-trigger-row'
  ].join(',');
  let cardNumber = 0;
  for (const card of document.querySelectorAll(cardSelectors)) {
    if (card.closest('[hidden]')) continue;
    const host = card.matches('details') ? card.querySelector(':scope > summary') : card;
    if (!host) continue;
    const light = document.createElement('span');
    light.className = 'hyd-neon-edge';
    light.setAttribute('aria-hidden', 'true');
    light.style.setProperty('--hyd-neon-delay', `-${(cardNumber++ % 7) * 1.3}s`);
    card.classList.add('hyd-neon-card');
    host.append(light);
    cardObserver.observe(card);
  }
  // One shared loop connects the six icons. No hover or touch pause.
  const iconGrid = document.querySelector('.division-grid');
  if (iconGrid && typeof Element.prototype.animate === 'function') {
    const icons = [...iconGrid.querySelectorAll('a > svg')];
    const ns = 'http://www.w3.org/2000/svg';
    const strokesToPlay = [];
    const iconDrawMs = 720, staggerMs = 730, gapMs = 2000;
    const cycleMs = (icons.length-1)*staggerMs + iconDrawMs + gapMs;
    let iconAnimations = [];
    let iconsInView = false;
    for (const [index,icon] of icons.entries()) {
      const ref = icon.querySelector('use')?.getAttribute('href');
      const symbol = ref?.startsWith('#') ? document.getElementById(ref.slice(1)) : null;
      if (!symbol) continue;
      icon.setAttribute('viewBox',symbol.getAttribute('viewBox') || '0 0 40 40');
      const trace = document.createElementNS(ns,'g');
      trace.setAttribute('class','division-icon-trace');
      const strokes = [...symbol.children].map(shape=>shape.cloneNode(false));
      trace.append(...strokes);
      icon.append(trace);
      const lengths = strokes.map(shape=>{
        try { return Math.max(1,shape.getTotalLength()) || 1; }
        catch { return 1; }
      });
      const total = lengths.reduce((sum,length)=>sum+length,0);
      let before = 0;
      for (const [i,stroke] of strokes.entries()) {
        stroke.setAttribute('pathLength','1');
        const start = index*staggerMs + iconDrawMs*before/total;
        before += lengths[i];
        const finish = index*staggerMs + iconDrawMs*before/total;
        strokesToPlay.push({stroke,start,finish});
      }
      icon.classList.add('has-neon-trace');
    }
    function syncIconLoop() {
      const active = iconsInView && !motionPreference.matches && !highContrast.matches && !document.hidden;
      if (!active) {
        for (const animation of iconAnimations) animation.cancel();
        iconAnimations = [];
        iconGrid.classList.remove('is-tracing-icons');
        return;
      }
      if (iconAnimations.length || !strokesToPlay.length) return;
      const sharedStart = document.timeline.currentTime;
      for (const {stroke,start,finish} of strokesToPlay) {
        const startAt = start/cycleMs, finishAt = finish/cycleMs;
        const fadeInAt = (start+Math.min(10,(finish-start)/4))/cycleMs;
        const frames = [
          {offset:0,strokeDashoffset:'1',opacity:0},
          {offset:startAt,strokeDashoffset:'1',opacity:0},
          {offset:fadeInAt,strokeDashoffset:String(1-(fadeInAt-startAt)/(finishAt-startAt)),opacity:1},
          {offset:finishAt,strokeDashoffset:'0',opacity:1},
          {offset:1,strokeDashoffset:'0',opacity:1}
        ];
        const animation = stroke.animate(frames,{duration:cycleMs,iterations:Infinity,easing:'linear'});
        if (sharedStart!==null) animation.startTime = sharedStart;
        iconAnimations.push(animation);
      }
      iconGrid.classList.add('is-tracing-icons');
    }
    const iconObserver = new IntersectionObserver(entries=>{
      iconsInView = entries[0].isIntersecting;
      syncIconLoop();
    },{threshold:.23});
    iconObserver.observe(iconGrid);
    motionPreference.addEventListener('change',syncIconLoop);
    highContrast.addEventListener('change',syncIconLoop);
    document.addEventListener('visibilitychange',syncIconLoop);
  }
  // The two heading wordmarks trace the existing site's DM Sans outlines, then settle as real text.
  const wordLetters = [["M512 0V-700H639.5V0Z","M70 0V-700H197.5V0Z","M179.5 -305.5V-409H534.5V-305.5Z"],["M789.5 220 912 -56H882L680.5 -504H819L966 -171L1101.5 -504H1237L924.5 220Z"],["M1497 12Q1427.5 12 1373 -22.2Q1318.5 -56.5 1288 -116.2Q1257.5 -176 1257.5 -252Q1257.5 -328 1288.2 -388Q1319 -448 1374.5 -482Q1430 -516 1500 -516Q1556 -516 1597.2 -495.2Q1638.5 -474.5 1663 -437V-720H1790.5V0H1677L1664 -72Q1648.5 -49 1625.8 -30Q1603 -11 1571.2 0.5Q1539.5 12 1497 12Z","M1526.5 -99Q1568 -99 1599.2 -118.8Q1630.5 -138.5 1648.2 -172.5Q1666 -206.5 1666 -252Q1666 -297 1648.2 -331.5Q1630.5 -366 1599 -385.5Q1567.5 -405 1526 -405Q1485.5 -405 1453.8 -385.5Q1422 -366 1404.5 -331.5Q1387 -297 1387 -252.5Q1387 -207 1404.5 -172.8Q1422 -138.5 1453.8 -118.8Q1485.5 -99 1526.5 -99Z"],["M1875 0V-504H1988.5L1999.5 -411Q2018.5 -443.5 2045.2 -466.8Q2072 -490 2108.2 -503Q2144.5 -516 2188.5 -516V-381.5H2144Q2114 -381.5 2088 -374.2Q2062 -367 2042.8 -350.8Q2023.5 -334.5 2013 -306.5Q2002.5 -278.5 2002.5 -237V0Z"],["M2465 12Q2393.5 12 2336 -21.5Q2278.5 -55 2245.5 -114.5Q2212.5 -174 2212.5 -251Q2212.5 -330 2245.8 -389.8Q2279 -449.5 2336.5 -482.8Q2394 -516 2465.5 -516Q2539.5 -516 2596.5 -482.8Q2653.5 -449.5 2687 -389.8Q2720.5 -330 2720.5 -252Q2720.5 -174 2686.8 -114.5Q2653 -55 2595.8 -21.5Q2538.5 12 2465 12Z","M2465.5 -98Q2500 -98 2528 -115.2Q2556 -132.5 2573.2 -167Q2590.5 -201.5 2590.5 -252Q2590.5 -303 2573.5 -337.2Q2556.5 -371.5 2528.8 -388.8Q2501 -406 2466 -406Q2432.5 -406 2404 -388.8Q2375.5 -371.5 2359 -337.2Q2342.5 -303 2342.5 -252Q2342.5 -201.5 2359.2 -167Q2376 -132.5 2403.8 -115.2Q2431.5 -98 2465.5 -98Z"],["M3001 232Q2929.5 232 2875.8 214.5Q2822 197 2792.8 161.5Q2763.5 126 2763.5 73.5Q2763.5 40 2780.2 9.5Q2797 -21 2830 -46.2Q2863 -71.5 2913 -90L2965.5 -28Q2918 -12 2898.5 11.5Q2879 35 2879 60.5Q2879 85.5 2894.8 102Q2910.5 118.5 2938.2 126.8Q2966 135 3000.5 135Q3034 135 3059 126.5Q3084 118 3097.8 101.5Q3111.5 85 3111.5 62.5Q3111.5 33.5 3091.2 15.8Q3071 -2 3011.5 -6Q2959.5 -10 2919.8 -17.5Q2880 -25 2851 -35.2Q2822 -45.5 2801.8 -58.2Q2781.5 -71 2768.5 -84V-107L2873.5 -219L2966.5 -189L2845 -70L2880 -132Q2890.5 -125 2901 -119Q2911.5 -113 2927.8 -108.8Q2944 -104.5 2970.5 -100.8Q2997 -97 3038 -93.5Q3105.5 -88 3147.5 -69.2Q3189.5 -50.5 3209.2 -18.5Q3229 13.5 3229 59.5Q3229 104 3204.8 143Q3180.5 182 3130 207Q3079.5 232 3001 232Z","M3001.5 -150Q2938.5 -150 2892.8 -174.8Q2847 -199.5 2822.8 -240.8Q2798.5 -282 2798.5 -333Q2798.5 -384 2823.2 -425Q2848 -466 2893.2 -491Q2938.5 -516 3001.5 -516Q3064.5 -516 3109.8 -491Q3155 -466 3179 -425Q3203 -384 3203 -333Q3203 -282 3179 -240.8Q3155 -199.5 3109.8 -174.8Q3064.5 -150 3001.5 -150Z","M3001.5 -248Q3042.5 -248 3067.2 -269.5Q3092 -291 3092 -332.5Q3092 -373.5 3067.2 -395Q3042.5 -416.5 3001.5 -416.5Q2960.5 -416.5 2934.8 -395Q2909 -373.5 2909 -332.5Q2909 -291 2934.5 -269.5Q2960 -248 3001.5 -248Z","M3084.5 -412.5 3062 -504H3269.5V-426.5Z"],["M3566 12Q3490.5 12 3433.2 -20.8Q3376 -53.5 3343.8 -112.2Q3311.5 -171 3311.5 -248Q3311.5 -327 3343 -387.2Q3374.5 -447.5 3432.5 -481.8Q3490.5 -516 3566.5 -516Q3642 -516 3697 -483.2Q3752 -450.5 3782.8 -394.8Q3813.5 -339 3813.5 -268.5Q3813.5 -258.5 3813.2 -246.5Q3813 -234.5 3811.5 -221H3403V-301H3685.5Q3682.5 -352 3649.5 -382.2Q3616.5 -412.5 3566.5 -412.5Q3530.5 -412.5 3500.8 -396Q3471 -379.5 3454 -346.8Q3437 -314 3437 -264.5V-235.5Q3437 -191.5 3453.2 -159.2Q3469.5 -127 3498.8 -109.8Q3528 -92.5 3565 -92.5Q3605 -92.5 3631 -109.5Q3657 -126.5 3669.5 -153.5H3799Q3786 -107 3753.2 -69.2Q3720.5 -31.5 3673.2 -9.8Q3626 12 3566 12Z"],["M3875 0V-504H3987.5L3996 -421Q4019.5 -464.5 4062.2 -490.2Q4105 -516 4164 -516Q4226 -516 4269 -490.2Q4312 -464.5 4335 -415Q4358 -365.5 4358 -292.5V0H4231V-280.5Q4231 -342.5 4204.2 -375.5Q4177.5 -408.5 4123 -408.5Q4088.5 -408.5 4061.2 -392Q4034 -375.5 4018.2 -344.8Q4002.5 -314 4002.5 -269V0Z"]];
  const wordObserver = new IntersectionObserver(entries=>{
    for (const entry of entries) entry.target.classList.toggle('is-writing',entry.isIntersecting);
  },{threshold:.45});
  for (const word of document.querySelectorAll('.hydrogen-word')) {
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('class','hydrogen-word-trace');
    svg.setAttribute('viewBox','0 -760 4417 990');
    svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('focusable','false');
    const writing=document.createElementNS(ns,'g');
    writing.setAttribute('class','hydrogen-word-writing');
    const chase=document.createElementNS(ns,'g');
    chase.setAttribute('class','hydrogen-word-chase');
    for (const [letterIndex,contours] of wordLetters.entries()) {
      const letter=document.createElementNS(ns,'g');
      for (const contour of contours) {
        const stroke=document.createElementNS(ns,'path');
        stroke.setAttribute('d',contour);
        stroke.setAttribute('pathLength','1');
        letter.append(stroke);
        const light=stroke.cloneNode(false);
        light.style.setProperty('--chase-phase',String(letterIndex * .12));
        chase.append(light);
      }
      const fill=document.createElementNS(ns,'path');
      fill.setAttribute('class','hydrogen-word-fill');
      fill.setAttribute('d',contours.join(''));
      letter.style.setProperty('--letter-delay',`${letterIndex*145}ms`);
      letter.append(fill);
      writing.append(letter);
    }
    svg.append(writing,chase);
    word.append(svg);
    wordObserver.observe(word);
  }
  const dialogs = new MutationObserver(sync);
  document.querySelectorAll('dialog').forEach(d=>dialogs.observe(d,{attributes:true,attributeFilter:['open']}));
  sync();
})();
