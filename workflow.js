(() => {
  'use strict';
  const board = document.querySelector('[data-wf-board]');
  if (!board) return;
  const controls = board.querySelector('.wf-controls');
  const play = board.querySelector('[data-wf-play]');
  const progress = board.querySelector('.wf-progress');
  const status = board.querySelector('.wf-status');
  const panels = board.querySelector('.wf-phases');
  const phases = [...panels.querySelectorAll('.wf-phase')];
  const stages = [...panels.querySelectorAll('[data-wf-step]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stageNames = ['Scope agreed', 'Plan approved', 'Ready to launch', 'Next cycle'];
  let count = 0;
  let current = -1;
  let timer = null;
  let state = 'ready';
  let interacted = false;

  const shell = document.createElement('div');
  shell.className = 'wf-console';
  const rail = document.createElement('div');
  rail.className = 'wf-rail';
  rail.setAttribute('role','group');
  rail.setAttribute('aria-label','Select a delivery phase');
  panels.before(shell);
  shell.append(rail,panels);

  const buttons = phases.map((phase,index)=>{
    const title = phase.querySelector('h3');
    const button = document.createElement('button');
    const num = document.createElement('span');
    const copy = document.createElement('span');
    const name = document.createElement('strong');
    const outcome = document.createElement('small');
    phase.id = 'wf-module-'+(index+1);
    title.id = phase.id+'-title';
    phase.setAttribute('aria-labelledby',title.id);
    button.type = 'button';
    button.className = 'wf-phase-choice';
    button.setAttribute('aria-controls',phase.id);
    button.setAttribute('aria-pressed','false');
    num.className='wf-rail-number';
    num.textContent=String(index+1).padStart(2,'0');
    name.textContent=title.textContent;
    outcome.textContent=stageNames[index];
    copy.append(name,outcome);
    button.append(num,copy);
    rail.append(button);
    button.addEventListener('click',()=>inspect(index,true));
    return button;
  });
  board.classList.add('wf-enhanced');

  function select(index) {
    if (current===index) return;
    current=index;
    phases.forEach((phase,i)=>{phase.hidden=i!==index;});
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
  }
  function buildProgress() {
    progress.textContent=`${count} / ${stages.length} steps`;
    const value=(count/stages.length)*100;
    board.style.setProperty('--wf-progress',value+'%');
    phases.forEach((phase,i)=>buttons[i].classList.toggle('has-output',!phase.querySelector('.wf-step:not(.is-built)')));
  }
  function setControls() {
    controls.hidden=reduced.matches;
    play.textContent=state==='playing'?'Pause sequence':state==='paused'?'Resume sequence':state==='complete'?'Replay sequence':'Play sequence';
  }
  function halt() {
    clearTimeout(timer);
    timer=null;
  }
  function inspect(index, announce=false) {
    halt();
    if (announce) interacted=true;
    state='ready';
    board.removeAttribute('data-building');
    select(index);
    progress.textContent='Phase '+(index+1)+' of '+phases.length;
    board.style.setProperty('--wf-progress',((index+1)/phases.length)*100+'%');
    buttons.forEach(button=>button.classList.remove('has-output'));
    stages.forEach(step=>step.classList.remove('is-built','is-new'));
    setControls();
    status.textContent=announce?phases[index].querySelector('h3').textContent+' steps shown.':'';
  }
  function finish() {
    halt();
    state='complete';
    board.removeAttribute('data-building');
    stages.forEach(step=>step.classList.remove('is-new'));
    buildProgress();
    setControls();
    status.textContent='Delivery sequence complete. Select any phase to review.';
  }
  function tick() {
    if(state!=='playing') return;
    const previous=stages[count-1];
    if(previous) previous.classList.remove('is-new');
    const step=stages[count];
    if(!step) return finish();
    const phase=phases.indexOf(step.closest('.wf-phase'));
    select(phase);
    step.classList.add('is-built','is-new');
    count++;
    buildProgress();
    const next=stages[count];
    const changesPhase=next && next.closest('.wf-phase')!==phases[phase];
    timer=setTimeout(tick,changesPhase?1600:820);
  }
  function playSequence(resume=false) {
    if(reduced.matches) return;
    interacted=true;
    if (!resume || count===stages.length) {
      count=0;
      stages.forEach(step=>step.classList.remove('is-built','is-new'));
      select(0);
    }
    state='playing';
    status.textContent='';
    board.setAttribute('data-building','');
    setControls();
    tick();
  }
  function pause() {
    if(state!=='playing') return;
    if (count===stages.length) { finish(); return; }
    halt();
    state='paused';
    setControls();
    status.textContent=`Sequence paused at step ${count} of ${stages.length}.`;
  }
  play.addEventListener('click',()=>state==='playing'?pause():playSequence(state==='paused'));
  panels.addEventListener('focusin',pause);
  panels.addEventListener('pointerdown',pause);
  document.addEventListener('visibilitychange',()=>{if (document.hidden) pause();});
  reduced.addEventListener('change',()=>inspect(Math.max(0,current)));
  inspect(0);

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries=>{
      if (!entries.some(entry=>entry.isIntersecting)) return;
      observer.disconnect();
      if (!interacted && !reduced.matches) playSequence();
    },{threshold:.35});
    observer.observe(board.querySelector('.wf-board-top'));
  }
})();
