(() => {
  function init() {
    const dialog = document.getElementById('reel');
    const launch = document.getElementById('play-reel');
    if (!dialog || !launch) return;

    const scenes = [
      {
        start: 0, theme: 'blue', topic: 'Business & digital solutions',
        title: 'What could we build together?'
      },
      {
        start: 4, theme: 'paper', topic: 'Strategy & branding',
        title: 'Launch a brand.',
        copy: 'Turn a coffee roaster’s story into a name, a visual identity and packaging that stands out on the shelf.',
        image: 'brand', alt: 'Concept packaging for a coffee roaster'
      },
      {
        start: 10, theme: 'ice', topic: 'Marketing & e-commerce',
        title: 'Sell online.',
        copy: 'Help customers choose headphones with easy-to-find product pages, clear comparisons and a simple checkout.',
        image: 'shop', alt: 'An example of a headphone store on a laptop'
      },
      {
        start: 16, theme: 'paper', topic: 'AI & automation',
        title: 'Streamline support.',
        copy: 'Let an AI assistant answer order questions and pass more complex requests to your team.',
        image: 'support', alt: 'A sample conversation about an order on a phone'
      },
      {
        start: 22, theme: 'night', topic: 'Working with Hydrogen',
        title: 'Start with your goal.',
        copy: 'We’ll help you choose the services that fit and agree on a plan together.',
        contact: true
      }
    ];
    const length = 27;
    const symbols = {
      play: '<path fill="currentColor" stroke="none" d="M6 4.7a1 1 0 0 1 1.52-.85l12 7.3a1 1 0 0 1 0 1.7l-12 7.3A1 1 0 0 1 6 19.3z"/>',
      pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>',
      replay: '<path d="M4.8 9A8 8 0 1 1 4 14M4.8 4v5h5"/>',
      close: '<path d="M5 5l14 14M19 5 5 19"/>'
    };
    const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">${symbols[name]}</svg>`;
    const orbit = `<svg class="reel-orbit" viewBox="0 0 500 500" fill="none" aria-hidden="true">
      ${Array.from({ length: 23 }, (_, i) => `<ellipse cx="250" cy="250" rx="224" ry="${77 + i * 3.7}" transform="rotate(${i * 4.7 - 73} 250 250)" stroke="currentColor" stroke-width="1.5" opacity="${0.2 + i * 0.032}"/>`).join('')}
    </svg>`;
    const clock = time => '0:' + String(Math.floor(time)).padStart(2, '0');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const ease = value => 1 - Math.pow(1 - Math.max(0, Math.min(1, value)), 3);
    let position = 0;
    let startedAt = 0;
    let running = false;
    let request;
    let active = -1;
    let slide, seek, toggle, elapsed;

    function mount() {
      dialog.innerHTML = `
        <div class="reel-shell">
          <div class="reel-brand"><img src="assets/hydrogen-mark.svg" alt="" width="21" height="29">Hydrogen</div>
          <button type="button" class="reel-close" aria-label="Close overview">${icon('close')}</button>
          <div class="reel-stage" aria-live="off">
            ${scenes.map(s => `
              <div class="reel-scene reel-${s.theme} hydrogen-gradient--${s.theme === 'blue' ? 'horizon-arc' : s.theme === 'night' ? 'orbital-arc' : 'sonic-spectrum'}" hidden>
                <div class="reel-text">
                  <div class="reel-topic">${s.topic}</div>
                  <h2>${s.title}</h2>
                  ${s.copy ? `<p>${s.copy}</p>` : ''}
                  ${s.contact ? '<button type="button" class="reel-contact">Let’s talk</button>' : ''}
                </div>
                ${s.image ? `<img src="assets/${s.image}.webp" alt="${s.alt}">` : orbit}
              </div>`).join('')}
          </div>
          <div class="reel-controls">
            <button type="button" class="reel-toggle" autofocus></button>
            <span class="reel-elapsed" aria-hidden="true"></span>
            <input type="range" class="reel-seek" min="0" max="${length}" step="0.05" value="0" aria-label="Seek in overview">
            <span aria-hidden="true">${clock(length)}</span>
          </div>
        </div>`;
      seek = dialog.querySelector('.reel-seek');
      toggle = dialog.querySelector('.reel-toggle');
      elapsed = dialog.querySelector('.reel-elapsed');
      dialog.querySelector('.reel-close').addEventListener('click', () => dialog.close());
      dialog.querySelector('.reel-contact').addEventListener('click', () => {
        dialog.close();
        document.querySelector('.talk').click();
      });
      toggle.addEventListener('click', switchPlayback);
      seek.addEventListener('input', () => jump(Number(seek.value)));
    }

    function display() {
      let index = scenes.length - 1;
      while (position < scenes[index].start) index--;
      if (index !== active) {
        if (slide) slide.hidden = true;
        active = index;
        slide = dialog.querySelectorAll('.reel-scene')[index];
        slide.hidden = false;
      }
      const t = position - scenes[index].start;
      const still = motion.matches || !running;
      // Drive type and vector transitions from the same clock as the seek bar.
      slide.style.setProperty('--heading', still ? 1 : ease((t + 0.08) / 0.67));
      slide.style.setProperty('--copy', still ? 1 : ease((t - 0.15) / 0.6));
      slide.style.setProperty('--photo', still ? 1 : ease((t + 0.1) / 0.65));
      slide.style.setProperty('--spin', (still ? 0 : t * 6) + 'deg');
      seek.value = position;
      seek.style.setProperty('--played', (position / length * 100) + '%');
      const time = clock(position);
      if (elapsed.textContent !== time) {
        elapsed.textContent = time;
        seek.setAttribute('aria-valuetext', `${Math.floor(position)} of ${length} seconds`);
      }
    }
    function step(now) {
      if (!running) return;
      position = Math.min(length, Math.max(0, (now - startedAt) / 1000));
      display();
      if (position >= length) setRunning(false);
      else request = requestAnimationFrame(step);
    }
    function setRunning(value) {
      cancelAnimationFrame(request);
      running = value;
      const control = value ? 'pause' : position >= length ? 'replay' : 'play';
      toggle.innerHTML = icon(control);
      toggle.setAttribute('aria-label', control[0].toUpperCase() + control.slice(1) + ' overview');
      if (running) {
        startedAt = performance.now() - position * 1000;
        request = requestAnimationFrame(step);
      } else display();
    }
    function jump(time) {
      position = Math.max(0, Math.min(length, time));
      display();
      setRunning(running && position < length);
    }
    function switchPlayback() {
      if (position >= length) jump(0);
      setRunning(!running);
    }
    launch.addEventListener('click', () => {
      if (!seek) mount();
      position = 0;
      setRunning(true);
      display();
      dialog.showModal();
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => setRunning(false));
    dialog.addEventListener('keydown', event => {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      if (event.key === ' ' && !event.target.closest('button')) switchPlayback();
      else if (event.key === 'ArrowLeft') jump(position - 5);
      else if (event.key === 'ArrowRight') jump(position + 5);
      else if (event.key === 'Home') jump(0);
      else if (event.key === 'End') jump(length);
      else return;
      event.preventDefault();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && running) setRunning(false);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
