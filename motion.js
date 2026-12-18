(() => {
  'use strict';
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const highContrast = matchMedia('(forced-colors: active)');
  const { sin, cos, PI } = Math;
  const preferenceKey = 'hydrogen-background-motion';
  const surfaces = [];
  let chosen = null, frame = 0, lastTime = 0, time = 0, obscured = false;
  try {
    const saved = localStorage.getItem(preferenceKey);
    if (saved === 'pause' || (saved === 'play' && !motionPreference.matches)) chosen = saved;
  } catch {}

  const enabled = () => !highContrast.matches && (chosen === null ? !motionPreference.matches : chosen === 'play');
  const visible = () => !document.hidden && !obscured;
  function animate(now) {
    frame = 0;
    if (now - lastTime >= 1000 / 32) {
      if (lastTime) time += Math.min(75,now - lastTime) / 1000;
      lastTime = now;
      for (const s of surfaces) if (s.visible && s.ctx) draw(s);
    }
    frame = requestAnimationFrame(animate);
  }

  function sync() {
    const playing = enabled(), run = playing && visible();
    let render = false;
    for (const s of surfaces) {
      const label = (playing ? 'Pause' : 'Play') + ' background animation';
      s.button.title = label;
      s.button.setAttribute('aria-label',label);
      s.button.dataset.playing = String(playing);
      s.layer.classList.toggle('is-moving',s.visible && run);
      if (s.visible && s.ctx) render = true;
    }
    if (run && render) {
      if (!frame) frame = requestAnimationFrame(animate);
    } else {
      if (frame) cancelAnimationFrame(frame);
      frame = lastTime = 0;
    }
  }
  function toggle() {
    chosen = enabled() ? 'pause' : 'play';
    try { localStorage.setItem(preferenceKey,chosen); } catch {}
    sync();
  }

  // Curve the wave around the space occupied by the headline and product art.
  // Each strand travels on a slightly different path through the same field.
  function wave(s,x,f,t) {
    const u = f - .5;
    const cycle = 2*PI*x;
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
    if (!s.banner && !s.narrow) {
      const actions = document.getElementById('play-reel').getBoundingClientRect();
      const field = s.layer.getBoundingClientRect();
      s.safeX = (actions.right-field.left)/w;
      s.safeY = (actions.bottom-field.top+28)/h;
    }
    const ratio = Math.min(s.ratio,1.65,Math.sqrt(2300000/(w*h)));
    const ctx=s.ctx;
    ctx.canvas.width=Math.floor(w*ratio);
    ctx.canvas.height=Math.floor(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    s.steps = Math.max(64,Math.min(212,Math.ceil(w / 7)));
    s.strands = s.narrow ? 20 : 30;
    s.paint = ctx.createLinearGradient(0,0,w,0);
    for(const [x,color] of [[0,'#8addff'],[.26,'#399fff'],[.46,'#5de0ff'],[.6,'#007dff'],[.82,'#459bff'],[1,'#84eaff']]) s.paint.addColorStop(x,color);
    draw(s);
  }

  function draw(s) {
    if (!s.w || !s.h) return;
    const {ctx,w,h,steps,strands} = s;
    const t = time + (s.banner ? 2.2 : 0);
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation = 'lighter';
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
    for(const entry of entries) size(surfaces.find(s=>s.layer===entry.target));
  });
  for(const selector of ['#home','.catalog-top','#about','footer']) {
    const section=document.querySelector(selector);
    const layer=document.createElement('div');
    layer.className='sonic-field';
    layer.setAttribute('aria-hidden','true');
    const button=document.createElement('button');
    button.type='button';
    button.className='motion-switch';
    button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><g class="pause-icon"><rect x="6" y="4" width="4" height="16" rx="1.4"/><rect x="14" y="4" width="4" height="16" rx="1.4"/></g><path class="resume-icon" d="M6 5a1 1 0 0 1 1.6-.85l12 7a1 1 0 0 1 0 1.7l-12 7A1 1 0 0 1 6 19z"/></svg>';
    button.addEventListener('click',toggle);
    section.prepend(layer);
    (section.querySelector('.base') || section).append(button);
    const s={layer,button,banner:selector==='.catalog-top',visible:false,glow};
    surfaces.push(s);
    if(gc && (s.banner || selector==='#home')){
      const canvas=document.createElement('canvas');
      s.ctx=canvas.getContext('2d');
      layer.append(canvas);
      resize.observe(layer);
      size(s);
    }
    observer.observe(layer);
  }
  document.fonts.ready.then(()=>{
    for(const s of surfaces) {
      if(s.ctx) {s.ratio = 0; size(s);}
    }
  });
  motionPreference.addEventListener('change',()=>{
    chosen=null;
    try {localStorage.removeItem(preferenceKey);} catch {}
    sync();
  });
  highContrast.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  const dialogs = new MutationObserver(()=>{
    obscured=!!document.querySelector('dialog[open]');
    sync();
  });
  document.querySelectorAll('dialog').forEach(d=>dialogs.observe(d,{attributes:true,attributeFilter:['open']}));
  sync();
})();
