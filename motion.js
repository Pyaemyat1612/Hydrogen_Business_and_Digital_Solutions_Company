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
  const dialogs = new MutationObserver(sync);
  document.querySelectorAll('dialog').forEach(d=>dialogs.observe(d,{attributes:true,attributeFilter:['open']}));
  sync();
})();
