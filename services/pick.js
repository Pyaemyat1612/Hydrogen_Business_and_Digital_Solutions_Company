(() => {
  const catalog = document.querySelector('main.catalog');
  catalog.id = 'main-content';
  const inner = catalog.querySelector('.container');
  const masthead = inner.querySelector('.catalog-header');
  const top = document.createElement('div');
  top.className = 'catalog-top hydrogen-gradient--midnight-sonic';
  const art = document.createElement('img');
  art.src = '../assets/hydrogen-glass.webp';
  art.alt = '';
  art.width = 1254;
  art.height = 1254;
  art.setAttribute('aria-hidden', 'true');
  const scene = document.createElement('div');
  scene.className = 'catalog-sonic-art hydrogen-glass-scene';
  scene.setAttribute('aria-hidden', 'true');
  const plate = document.createElement('span');
  plate.className = 'hydrogen-glass-plate';
  plate.append(art);
  scene.append(plate);
  top.append(scene);
  const wrap = document.createElement('div');
  wrap.className = 'container';
  masthead.before(top);
  wrap.append(masthead);
  top.append(wrap);
  const body = document.createElement('div');
  body.className = 'catalog-body hydrogen-gradient--horizon-arc';
  inner.before(body);
  body.append(inner);
  body.before(top);

  if (new URLSearchParams(location.search).get('pick') !== '1') return;
  const storeKey = 'hydrogen-services';
  const status = document.createElement('p');
  status.setAttribute('role','status');
  status.textContent = 'Choose a service, open its details, and add it to your project brief.';
  document.querySelector('.catalog-header').append(status);
  for (const back of document.querySelectorAll('[data-back-home]')) {
    back.href = '../?brief=1#home';
    back.textContent = 'Back to project brief';
  }
  for (const [dialogId, fixedId] of [['business-model-detail','HYD-A01-001'],['catalog-service-detail',null]]) {
    const dialog = document.getElementById(dialogId);
    const button = document.createElement('button');
    button.type='button';
    button.className='btn btn-secondary';
    button.style.marginTop='1.3rem';
    button.textContent='Add to project brief';
    dialog.querySelector('.catalog-service-scroll').append(button);
    button.addEventListener('click', () => {
      const id = fixedId || dialog.querySelector('[data-field="id"]').textContent;
      try {
        const saved = JSON.parse(sessionStorage.getItem(storeKey) || '[]');
        const selected = new Set(Array.isArray(saved)?saved:[]);
        selected.add(id);
        sessionStorage.setItem(storeKey,JSON.stringify([...selected]));
        location.href = '../?brief=1#home';
      } catch {
        button.textContent='Could not save this selection';
      }
    });
  }
})();
