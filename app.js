(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const node = (tag, value, className) => {
    const el = document.createElement(tag);
    if (value) el.textContent = value;
    if (className) el.className = className;
    return el;
  };
  const examples = [
    { ids:['HYD-A01-001','HYD-B07-002','HYD-C12-006'],
      copy:'A new coffee roaster needs to reach its first customers. Define who will buy the coffee, design a visual identity for bags and cups, then plan the launch across retail and online channels.' },
    { ids:['HYD-D19-004','HYD-C18-003','HYD-C15-007'],
      copy:'An audio retailer wants to sell direct. Build a store with a simple checkout, write product pages that help customers compare headphones, and make the range easier to find in search.' },
    { ids:['HYD-E25-003','HYD-E26-006','HYD-F29-008'],
      copy:'A busy store receives the same delivery questions every day. Give customers a chat assistant for order updates, route exceptions to a person and train the support team to review replies.' }
  ];
  const byId = new Map(services.map(service => [service.id, service]));
  const selected = new Set();
  try {
    const saved = JSON.parse(sessionStorage.getItem('hydrogen-services') || '[]');
    saved.forEach(id => { if (byId.has(id)) selected.add(id); });
  } catch {}
  const brief = $('#brief'), example = $('#example'), nav = $('#nav');
  $('#year').textContent = new Date().getFullYear();

  function menu(visible) {
    nav.classList.toggle('open',visible);
    $('#hamburger').setAttribute('aria-expanded',String(visible));
    $('#hamburger').setAttribute('aria-label',visible?'Close menu':'Open menu');
  }
  $('#hamburger').onclick = () => menu(!nav.classList.contains('open'));
  document.addEventListener('click',e => { if (!e.target.closest('#hamburger')) menu(false); });
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      menu(false);
      $('#hamburger').focus();
    }
  });
  window.addEventListener('resize',() => { if (innerWidth > 850) menu(false); });
  const active = name => {
    for (const link of all('#nav a')) {
      if (link.hash === '#' + name) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
  };
  function updateHeader() {
    $('#header').classList.toggle('scrolled',scrollY>4);
    const current = ['resources','about','service-models','solutions'].find(k=>{
      const section=$('#'+k);
      return section && !section.hidden && section.getBoundingClientRect().top < innerHeight*.37;
    });
    active(current || 'home');
  }
  window.addEventListener('scroll',updateHeader,{passive:true});

  function updateBrief(){
    const count=selected.size;
    $('#total').textContent = count ? '('+count+')' : '(optional)';
    $('#chosen').replaceChildren();
    for(const id of selected) {
      const item = byId.get(id);
      const li = node('li',item.name);
      const remove = node('button','×','remove');
      remove.type = 'button';
      remove.setAttribute('aria-label','Remove '+item.name);
      remove.onclick = () => {
        const next = [...$('#chosen').children].indexOf(li);
        selected.delete(id);
        updateBrief();
        const buttons = all('.remove');
        (buttons[next] || buttons.at(-1) || $('#pick-more')).focus();
      };
      li.append(remove);
      $('#chosen').append(li);
    }
    $('#notice').textContent='';
    $('#manual-copy').hidden=true;
    try {sessionStorage.setItem('hydrogen-services',JSON.stringify([...selected]));} catch {}
  }
  let activePackage = null;
  function prepareBrief(button) {
    const ids = (button.dataset.services || '').split(' ').filter(id=>byId.has(id));
    if (button.dataset.package) activePackage = {name:button.dataset.package, ids};
    for (const id of ids) selected.add(id);
    showBrief();
  }
  function showBrief(){
    updateBrief();
    brief.showModal();
    brief.scrollTop=0;
  }
  for(const button of all('[data-brief]')) button.onclick=()=>prepareBrief(button);
  for(const button of all('[data-close]')) button.onclick=()=>button.closest('dialog').close();
  for(const dialog of [brief,example]) dialog.addEventListener('click',e=>{
    if(e.target!==dialog) return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close();
  });
  all('[data-example]').forEach((button,i)=>{
    button.onclick = () => {
      const item=examples[i];
      $('#ex-name').textContent=button.querySelector('.ex-title').textContent;
      $('#ex-image').src=button.querySelector('img').src;
      $('#ex-copy').textContent=item.copy;
      $('#ex-list').replaceChildren(...item.ids.map(id=>node('li',byId.get(id).name)));
      $('#choose').textContent=item.ids.every(id=>selected.has(id))?'Review project brief':'Add to project brief';
      $('#choose').onclick=()=>{
        item.ids.forEach(id=>selected.add(id));
        example.close();
        showBrief();
      };
      example.showModal();
      example.scrollTop=0;
    };
  });
  const fields=[$('#your-name'),$('#goal')];
  fields.forEach(field=>field.addEventListener('input',()=>{
    field.setCustomValidity('');
    $('#notice').textContent='';
    $('#manual-copy').hidden=true;
  }));
  $('#contact-form').onsubmit=async e=>{
    e.preventDefault();
    for(const input of fields) if(!input.value.trim()) {
      input.setCustomValidity('Please enter '+(input===fields[0]?'your name.':'your project goal.'));
      input.reportValidity();
      return;
    }
    const [name,goal]=fields.map(field=>field.value.trim());
    const subject='Hydrogen project inquiry';
    const lines=['Hello Hydrogen,','',subject,goal];
    if (activePackage?.ids.every(id=>selected.has(id))) lines.push('', 'Suggested package: '+activePackage.name);
    if(selected.size) lines.push('','Services of interest',...[...selected].map(id=>'• '+byId.get(id).name+' ('+id+')'));
    lines.push('','Thank you,',name);
    const content=lines.join('\n');
    const encoded=encodeURIComponent(content);
    const status=$('#notice');
    const action=e.submitter?.value||'email';
    const fallback=()=>{
      const area=$('#manual-copy');
      area.value=content;
      area.hidden=false;
      area.focus();
      area.select();
    };
    $('#manual-copy').hidden=true;
    if(action==='save'){
      const link=node('a');
      link.href=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));
      link.download='Hydrogen-project-brief.txt';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),3000);
      status.textContent='Your brief is ready to save.';
    } else if(action==='copy'){
      try {
        await navigator.clipboard.writeText(content);
        status.textContent='Brief copied to your clipboard.';
      } catch {
        status.textContent='Use your device’s copy command to copy the selected brief.';
        fallback();
      }
    } else {
      const url=action==='wa'?'https://wa.me/959954355505?text='+encoded:'mailto:pyaephonemyat1612@gmail.com?subject='+encodeURIComponent(subject)+'&body='+encoded;
      if(url.length>2000) {
        status.textContent='Your brief is too long for a direct link. Copy or download it and use the contact details below.';
        fallback();
        return;
      }
      status.textContent='Send your message in '+(action==='wa'?'WhatsApp':'your email app')+'. If it didn’t open, copy the brief and use the contact details below.';
      if(action==='wa') window.open(url,'_blank','noopener,noreferrer');
      else window.location.href=url;
    }
  };

  function route(initial=false) {
    const [target,key]=location.hash.slice(1).split('/');
    if (target==='services') {
      const division=/^[A-F]$/i.test(key||'')?'#division-'+key.toLowerCase():'';
      location.replace(new URL('services/'+division,location.href));
      return;
    }
    for (const dialog of all('dialog[open]')) dialog.close();
    if (target==='main') $('#main').focus();
    const element=document.getElementById(target||'home');
    if (initial && element) element.scrollIntoView({behavior:'instant'});
    updateHeader();
  }
  window.addEventListener('hashchange',()=>route());
  $('#roi-form').onsubmit = event => {
    event.preventDefault();
    const gain=$('#roi-gain').valueAsNumber, cost=$('#roi-cost').valueAsNumber;
    const ratio=(gain-cost)/cost;
    $('#roi-result').textContent=cost>0 && Number.isFinite(ratio)
      ? 'Estimated marketing ROI: '+new Intl.NumberFormat('en',{style:'percent',maximumFractionDigits:2}).format(ratio)+'.'
      : 'Enter a valid gross profit and a positive marketing cost.';
  };
  $('#roi-form').addEventListener('input',()=>{$('#roi-result').textContent='';});
  updateBrief();
  route(true);
  if (new URLSearchParams(location.search).get('brief')==='1') {
    history.replaceState(null,'',location.pathname+location.hash);
    showBrief();
  }

})();
