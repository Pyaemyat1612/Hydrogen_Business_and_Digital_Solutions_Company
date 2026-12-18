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
  const divisions = {
    all:'All services', A:'Business & Strategy', B:'Branding & Creative',
    C:'Marketing & Growth', D:'Technology & IT', E:'AI, Data & Automation',
    F:'Digital Transformation & Professional'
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
  const compact = text => text.toLowerCase().replace(/[^a-z0-9]/g,'');
  const index = services.map(item => ({
    item,
    title: compact(item.name),
    terms: [item.name,item.category,item.id,item.description].map(compact),
    words: new Set([item.name,item.category,item.description].join(' ').toLowerCase().split(/[^a-z0-9]+/))
  }));
  const selected = new Set();
  try {
    const saved = JSON.parse(sessionStorage.getItem('hydrogen-services') || '[]');
    saved.forEach(id => { if (byId.has(id)) selected.add(id); });
  } catch {}
  const brief = $('#brief'), example = $('#example'), nav = $('#nav');
  const catalog = $('#catalog'), term = $('#term'), category = $('#category'), results = $('#results');
  let division = 'all', limit = 12;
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
    if (!catalog.hidden) return;
    const current = ['resources','about','service-models','solutions'].find(k=>$('#'+k).getBoundingClientRect().top < innerHeight*.37);
    active(current || 'home');
  }
  window.addEventListener('scroll',updateHeader,{passive:true});

  function updateBrief(){
    const count = selected.size;
    $('.count').textContent = count;
    $('.count').hidden = !count;
    $('.talk span').textContent = count ? 'My brief' : 'Let’s talk';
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
    for (const button of all('[data-toggle]')) {
      const added=selected.has(button.dataset.toggle);
      button.textContent=added?'Remove from brief':'Add to brief';
      button.classList.toggle('primary',!added);
      button.classList.toggle('outline',added);
      button.nextElementSibling.hidden=!added;
    }
    $('#notice').textContent='';
    $('#manual-copy').hidden=true;
    try {sessionStorage.setItem('hydrogen-services',JSON.stringify([...selected]));} catch {}
  }
  let intent = '', activePackage = null;
  function prepareBrief(button) {
    intent = button.dataset.intent || '';
    const ids = (button.dataset.services || '').split(' ').filter(id=>byId.has(id));
    if (button.dataset.package) activePackage = {name:button.dataset.package, ids};
    for (const id of ids) selected.add(id);
    if (intent) $('#brief-options').open = true;
    showBrief();
  }
  function showBrief(){
    $('#brief-title').textContent = intent==='quote'?'Request a quotation':intent==='consultation'?'Request a consultation':'Project brief';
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
  $('#pick-more').onclick = event => {
    brief.close();
    if (!catalog.hidden) {
      event.preventDefault();
      term.focus();
      term.scrollIntoView({block:'center'});
    }
  };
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
    const subject=intent==='quote'?'Hydrogen quotation request':intent==='consultation'?'Hydrogen consultation request':'Hydrogen project inquiry';
    const lines=['Hello Hydrogen,','',subject,goal];
    const optional=[['Company','company'],['Industry','industry'],['Preferred service model','model'],
      ['Budget and currency','budget'],['Target timeline','timing'],['Expected outcome','outcome'],
      ['Consultation topic','topic'],['Preferred time and time zone','time']];
    if (activePackage?.ids.every(id=>selected.has(id))) lines.push('', 'Suggested package: '+activePackage.name);
    for (const [label,id] of optional) {
      const value=$('#brief-'+id).value.trim();
      if (value) lines.push(label+': '+value);
    }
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
      link.download=intent==='quote'?'Hydrogen-quotation-request.txt':intent==='consultation'?'Hydrogen-consultation-request.txt':'Hydrogen-project-brief.txt';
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

  // Service directory
  for (const [key,name] of Object.entries(divisions)){
    const label=key==='F'?'Digital Transformation':name;
    const link=node('a',label,'hydrogen-gradient--sonic-spectrum');
    link.href='#services'+(key==='all'?'':'/'+key);
    link.dataset.division=key;
    link.append(node('span',services.filter(s=>key==='all'||s.division===key).length));
    $('#division-links').append(link);
    $('#division').add(new Option(name,key));
  }
  function serviceRow(item){
    const row=node('details');
    const title=node('summary');
    const text=node('span',item.name);
    text.prepend(node('span',item.category,'minor'));
    title.append(text,node('span','','plus'));
    const info=node('div','','info');
    info.append(node('p',item.description),node('h3','Potential benefits'));
    const benefits=node('ul');
    benefits.append(...item.benefits.map(b=>node('li',b)));
    const output=item.output.replace(/; /g,'. ').replace(/\. ([a-z])/g,(_,c)=>'. '+c.toUpperCase());
    info.append(benefits,node('h3','Suggested deliverables'),node('p',output),node('span',item.id+' · Final scope by agreement','reference'));
    const actions=node('div','','service-actions');
    const toggle=node('button','Add to brief','button primary');
    toggle.dataset.toggle=item.id;
    toggle.onclick=()=>{
      if(selected.has(item.id)) selected.delete(item.id);
      else selected.add(item.id);
      updateBrief();
    };
    const view=node('button','Review brief','button dark');
    view.onclick=showBrief;
    actions.append(toggle,view);
    info.append(actions);
    row.append(title,info);
    return row;
  }
  function render(append=false){
    const words=term.value.toLowerCase().split(/\s+/).map(compact).filter(Boolean);
    const unsupported=term.value.trim()!=='' && words.length===0;
    const matches=unsupported?[]:index.filter(({item,terms,words:tokens})=>
      (division==='all'||item.division===division) && (!category.value||category.value===item.category)
      && words.every(word=>['ai','it','pr','hr','ui','ux'].includes(word) ? tokens.has(word) : terms.some(field=>field.includes(word))));
    if(words.length) {
      const query=words.join('');
      const rank=({title})=>title===query?0:title.startsWith(query)?1:title.includes(query)?2:words.every(word=>title.includes(word))?3:4;
      matches.sort((a,b)=>rank(a)-rank(b));
    }
    const start=append?limit:0;
    limit=start+12;
    const count=matches.length;
    const showed=Math.min(limit,count);
    $('#summary').textContent=count===0?'0 services':showed===count?count+(count===1?' service':' services'):showed+' of '+count+' services';
    if(!append) results.replaceChildren();
    results.append(...matches.slice(start,limit).map(({item})=>serviceRow(item)));
    if(!count){
      const empty = node('div','','empty');
      empty.append(node('h2','No matching services'),node('p',unsupported?'Use an English service keyword or a service ID, such as HYD-A01-001.':'Try a different keyword or reset your filters to see every service.'));
      results.append(empty);
    }
    $('#more').hidden=showed===count;
    if(append) results.children[start]?.querySelector('summary').focus({preventScroll:true});
    updateBrief();
  }
  function selectDivision(key,clear=false) {
    division=Object.hasOwn(divisions,key)?key:'all';
    $('#division').value=division;
    for (const link of all('[data-division]')){
      if (link.dataset.division===division) link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
    }
    if(clear)term.value='';
    category.replaceChildren(new Option('All categories',''));
    for(const name of new Set(services.filter(item=>division==='all'||item.division===division).map(item=>item.category))) category.add(new Option(name,name));
    render();
  }
  $('#more').onclick=()=>render(true);
  term.oninput=()=>render();
  category.onchange=()=>render();
  $('#division').onchange=e=>{
    const key=e.target.value;
    history.replaceState(null,'','#services'+(key==='all'?'':'/'+key));
    selectDivision(key);
  };
  $('#reset').onclick=()=>{
    history.replaceState(null,'','#services');
    selectDivision('all',true);
    term.focus();
  };
  function route(initial=false){
    const [target,key]=location.hash.slice(1).split('/');
    const directory=target==='services';
    const wasDirectory=!catalog.hidden;
    for(const dialog of all('dialog[open]')) dialog.close();
    $('#landing').hidden=directory;
    catalog.hidden=!directory;
    document.title=directory?'Services — Hydrogen':'Hydrogen — Business & Digital Solutions';
    if(directory) {
      selectDivision(key,!wasDirectory || !key);
      active('services');
      window.scrollTo({top:0,behavior:'instant'});
      if(!initial) $('#catalog-heading').focus({preventScroll:true});
    } else {
      if(target==='main') $('#main').focus();
      const element=document.getElementById(target || 'home');
      if(element && (wasDirectory||initial||!target)) element.scrollIntoView({behavior:'instant'});
      updateHeader();
    }
  }
  for(const link of all('a[href^="#services"]')){
    if(link.id==='pick-more') continue;
    link.addEventListener('click', e=>{
      if(link.hash===location.hash && !e.ctrlKey && !e.metaKey){
        e.preventDefault();
        selectDivision(link.hash.split('/')[1],true);
        window.scrollTo({top:0,behavior:'instant'});
      }
    });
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
})();
