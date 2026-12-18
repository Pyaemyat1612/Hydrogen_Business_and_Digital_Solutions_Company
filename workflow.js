(() => {
  'use strict';
  const board = document.querySelector('[data-wf-board]');
  if (!board) return;
  const controls = board.querySelector('.wf-controls');
  const play = board.querySelector('[data-wf-play]');
  const progress = board.querySelector('.wf-progress');
  const status = board.querySelector('.wf-status');
  const stages = [...board.querySelectorAll('[data-wf-step]')];
  const phases = [...board.querySelectorAll('.wf-phase')];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let count = stages.length;
  let timer = null;
  let played = false;

  function update() {
    progress.textContent = `${count} / ${stages.length} built`;
    for (const phase of phases) phase.classList.toggle('has-output', !phase.querySelector('.wf-step:not(.is-built)'));
  }
  function finish() {
    clearTimeout(timer);
    timer = null;
    count = stages.length;
    for (const step of stages) step.classList.add('is-built');
    board.removeAttribute('data-building');
    update();
    play.textContent = 'Replay build';
    status.textContent = 'Workflow complete. Open any step to see its details.';
  }
  function tick() {
    const previous = stages[count - 1];
    if (previous) previous.classList.remove('is-new');
    const step = stages[count];
    if (!step) return finish();
    step.classList.add('is-built', 'is-new');
    count++;
    update();
    if (count===stages.length) timer=setTimeout(finish,680);
    else timer=setTimeout(tick,420);
  }
  function run(reset) {
    played = true;
    status.textContent = '';
    if (reduceMotion.matches) return finish();
    if (reset) {
      count=0;
      board.setAttribute('data-building','');
      for (const step of stages) step.classList.remove('is-built','is-new');
      update();
    }
    play.textContent='Pause build';
    tick();
  }
  play.addEventListener('click',()=>{
    if (timer !== null) {
      clearTimeout(timer);
      timer=null;
      play.textContent=count===stages.length?'Replay build':'Resume build';
      status.textContent=count===stages.length?'Workflow complete.':`Build paused at step ${count} of ${stages.length}.`;
    } else run(count===stages.length);
  });
  function preferenceChanged() {
    if (reduceMotion.matches) {
      finish();
      status.textContent='';
      controls.hidden=true;
    } else {
      controls.hidden=false;
      play.textContent=played?'Replay build':'Play build';
    }
  }
  controls.hidden=reduceMotion.matches;
  reduceMotion.addEventListener('change',preferenceChanged);
  if ('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{
      if (!entries.some(entry=>entry.isIntersecting)) return;
      observer.disconnect();
      if (!played && !reduceMotion.matches) run(true);
    },{threshold:.35});
    observer.observe(board.querySelector('.wf-board-top'));
  }
})();
