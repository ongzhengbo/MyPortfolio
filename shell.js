/* Portfolio shell: Windows taskbar on desktop, touch navigation on phones. */
document.addEventListener('DOMContentLoaded', () => {
  const app = window.desktopAppInstance;
  const mobile = () => app.mobileQuery.matches;
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const names = ['About Me', 'My Projects', 'Certificate', 'Demo Reel'];
  let activePanel = null, previousFocus = null, gesture = null, holdTimer = null, ignoreHomeClickUntil = 0;
  let muted = false, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animate = (element, frames, duration=280) => {
    if (element && !reduced) element.animate(frames, {duration, easing:'cubic-bezier(.2,.8,.2,1)'});
  };
  const applyAudio = () => all('video,audio').forEach(media => {media.muted=muted;});
  const syncPins = () => {
    const top=app.getTopWindow();
    all('.taskbar-pin').forEach(pin => {
      const win=app.openWindows.get(pin.dataset.app);
      pin.classList.toggle('is-running',!!win);
      pin.classList.toggle('is-active',!!win && win===top);
      pin.setAttribute('aria-pressed',String(!!win && win===top));
    });
  };
  const originalOpen=app.openWindow.bind(app);
  app.openWindow = name => {
    closePanels(false); showLibrary(false);
    const current=app.openWindows.get(name);
    const wasVisible=current && current.classList.contains('mobile-active');
    originalOpen(name); applyAudio();
    if(mobile() && !wasVisible) animate(app.openWindows.get(name),[{opacity:0,scale:'.92',translate:'0 40px'},{opacity:1,scale:'1',translate:'0 0'}],320);
    syncPins();
  };
  for(const method of ['bringToFront','minimizeWindow','restoreWindow','goHome']) {
    const original=app[method].bind(app);
    app[method]=(...args)=> {const result=original(...args);syncPins();return result;};
  }
  const originalClose=app.closeWindow.bind(app);
  app.closeWindow=name=> {originalClose(name);setTimeout(syncPins,220);};
  all('.taskbar-pin').forEach(pin=>pin.addEventListener('click',event=>{
    if(mobile())return;
    event.stopImmediatePropagation();
    const win=app.openWindows.get(pin.dataset.app);
    if(win && win===app.getTopWindow())app.minimizeWindow(pin.dataset.app);
    else app.openWindow(pin.dataset.app);
    syncPins();
  },true));

  function closePanels(restore=true) {
    all('.system-panel').forEach(panel=>panel.hidden=true);
    activePanel=null; document.body.classList.remove('system-panel-open');
    if(restore && previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
  }
  function openPanel(id) {
    previousFocus=document.activeElement; closePanels(false); app.closeStartMenu();
    activePanel=$(id);activePanel.hidden=false;document.body.classList.add('system-panel-open');
    activePanel.querySelector('input,button')?.focus({preventScroll:true});
  }
  function showLibrary(show) {
    $('#ios-library').hidden=!show;
    document.body.classList.toggle('library-open',show);
    all('.home-page-indicator i').forEach((dot,index)=>dot.classList.toggle('current',index===(show?1:0)));
  }
  function home() {
    closePanels(false);showLibrary(false);
    app.goHome();
    animate($('#home-content'),[{opacity:.4,scale:'.97'},{opacity:1,scale:'1'}],240);
  }
  function search() {openPanel('#portfolio-search');$('#portfolio-search-input').value='';renderSearch('');$('#portfolio-search-input').focus({preventScroll:true});}
  function renderSearch(query) {
    const q=query.toLowerCase().trim();
    const results=$('#portfolio-search-results');results.replaceChildren();
    const group=(label,items)=>{
      if(!items.length)return;
      const heading=document.createElement('h3');heading.textContent=label;results.append(heading);
      items.forEach(item=>{
        const button=document.createElement('button');button.className='search-result';
        const image=document.createElement('img');image.src=item.image;image.alt='';
        const text=document.createElement('span');const title=document.createElement('strong');title.textContent=item.name;const detail=document.createElement('small');detail.textContent=item.detail;text.append(title,detail);button.append(image,text);
        button.addEventListener('click',item.open);results.append(button);
      });
    };
    group('Apps',names.filter(name=>name.toLowerCase().includes(q)).map(name=>({name,image:app.appIcons[name],detail:'Portfolio app',open:()=>app.openWindow(name)})));
    group('Projects',projectsData.filter(project=>(project.title+' '+project.tags.join(' ')).toLowerCase().includes(q)).map(project=>({name:project.title,image:project.images[0],detail:project.tags.slice(0,3).join(' · '),open:()=>{app.openWindow('My Projects');window.PortfolioApps['My Projects'].openSteamDetail(project.id);}})));
    if(!results.childElementCount){const empty=document.createElement('p');empty.className='empty-state';empty.textContent='No results. Try a project name or an engine like Unity.';results.append(empty);}
  }
  $('#taskbar-search').addEventListener('click',search);
  $('#portfolio-search-input').addEventListener('input',event=>renderSearch(event.target.value));
  $('#library-search').addEventListener('click',search);
  $('#library-back').addEventListener('click',()=>showLibrary(false));
  names.forEach(name=>{
    const button=document.createElement('button');button.className='library-app';
    const img=document.createElement('img');img.src=app.appIcons[name];img.alt='';
    const label=document.createElement('span');label.textContent=name;button.append(img,label);button.addEventListener('click',()=>app.openWindow(name));$('.library-grid').append(button);
  });
  function switcher() {
    if(!mobile())return;
    openPanel('#ios-switcher');const cards=$('.switcher-cards');cards.replaceChildren();
    [...app.openWindows.entries()].sort((a,b)=>Number(b[1].style.zIndex)-Number(a[1].style.zIndex)).forEach(([name,win])=>{
      app.pauseMedia(win);
      const card=document.createElement('article');card.className='switcher-card';
      const header=document.createElement('header');const title=document.createElement('span');title.textContent=name;
      const dismiss=document.createElement('button');dismiss.textContent='×';dismiss.setAttribute('aria-label',`Close ${name}`);dismiss.addEventListener('click',()=>dismissCard(card,name));header.append(title,dismiss);
      const preview=document.createElement('button');preview.className='switcher-preview';preview.setAttribute('aria-label',`Return to ${name}`);
      const snapshot=win.querySelector('.window-content').cloneNode(true);snapshot.inert=true;
      [snapshot,...snapshot.querySelectorAll('*')].forEach(node=>{node.removeAttribute('id');[...node.attributes].filter(attribute=>attribute.name.startsWith('on')).forEach(attribute=>node.removeAttribute(attribute.name));});
      snapshot.querySelectorAll('video,audio,iframe').forEach(media=>media.remove());
      preview.append(snapshot);preview.addEventListener('click',()=>app.openWindow(name));card.append(header,preview);
      let startY=0,startX=0;
      card.addEventListener('touchstart',event=>{startY=event.touches[0].clientY;startX=event.touches[0].clientX;},{passive:true});
      card.addEventListener('touchmove',event=>{const dy=event.touches[0].clientY-startY,dx=event.touches[0].clientX-startX;if(dy<-12&&Math.abs(dy)>Math.abs(dx)*1.3){event.preventDefault();card.style.translate=`0 ${dy*.65}px`;}},{passive:false});
      card.addEventListener('touchend',event=>{card.style.translate='';if(startY-event.changedTouches[0].clientY>80)dismissCard(card,name);},{passive:true});
      card.addEventListener('touchcancel',()=>{card.style.translate='';},{passive:true});
      cards.append(card);
    });
    if(!cards.childElementCount){const empty=document.createElement('p');empty.className='empty-state';empty.textContent='No recent apps. Open an app from your Home Screen.';cards.append(empty);}
  }
  function dismissCard(card,name){if(!app.openWindows.has(name))return;app.closeWindow(name);animate(card,[{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -160px'}],180);setTimeout(()=>{card.remove();if(!$('.switcher-card')){closePanels(false);home();}},200);}
  all('[data-close-panel]').forEach(button=>button.addEventListener('click',()=>closePanels()));
  all('.system-panel').forEach(panel=>panel.addEventListener('click',event=>{if(event.target===panel&&performance.now()>=ignoreHomeClickUntil)closePanels();}));
  document.addEventListener('pointerdown',event=>{if(activePanel&&!mobile()&&!activePanel.contains(event.target)&&!event.target.closest('#taskbar-search'))closePanels(false);});
  document.addEventListener('keydown',event=>{
    if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();if($('#desktop').style.display!=='none')search();}
    if(event.key==='Escape'&&(activePanel||!$('#ios-library').hidden)){event.preventDefault();event.stopImmediatePropagation();closePanels();showLibrary(false);}
    if(event.key==='Tab'&&activePanel){const controls=[...activePanel.querySelectorAll('button,input,[tabindex="0"]')].filter(element=>element.getClientRects().length);if(!controls.length)return;const first=controls[0],last=controls.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}
  },true);
  function controls(){openPanel('#ios-controls');}
  $('#ios-sound').addEventListener('click',()=>{muted=!muted;applyAudio();$('#ios-sound').setAttribute('aria-pressed',String(muted));$('#ios-sound span').textContent=muted?'Muted':'On';});
  const setMotion=()=>{$('#ios-motion').setAttribute('aria-pressed',String(reduced));$('#ios-motion span').textContent=reduced?'On':'Off';document.body.classList.toggle('reduce-motion',reduced);};
  $('#ios-motion').addEventListener('click',()=>{reduced=!reduced;setMotion();});setMotion();
  $('#ios-brightness').addEventListener('input',event=>document.documentElement.style.setProperty('--screen-dim',String(1-Number(event.target.value)/100)));
  $('#ios-lock').addEventListener('click',()=>{home();$('#desktop').style.display='none';$('#login-screen').style.display='flex';$('#login-screen').style.opacity='1';document.documentElement.style.setProperty('--screen-dim','0');$('#ios-brightness').value='100';});
  const clock=()=>{const now=new Date();$('#ios-lock-time').textContent=now.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',hour12:false});$('#ios-lock-date').textContent=now.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'});};clock();setInterval(clock,1000);
  $('.ios-lock-head > span').innerHTML='<svg viewBox="0 0 24 28" width="19" height="23" aria-hidden="true"><path d="M6 12V7a6 6 0 0 1 12 0v5M4 12h16v13H4z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const controlTrigger=document.createElement('button');controlTrigger.className='ios-control-trigger';controlTrigger.setAttribute('aria-label','Open Control Center');$('.status-symbols').before(controlTrigger);controlTrigger.append($('.status-symbols'));controlTrigger.addEventListener('click',controls);
  all('.home-page-indicator i').forEach((dot,index)=>{const button=document.createElement('button');button.setAttribute('aria-label',index?'Open App Library':'Go to Home Screen');button.append(dot);button.addEventListener('click',()=>showLibrary(index===1));$('.home-page-indicator').append(button);});
  $('.home-page-indicator').removeAttribute('aria-hidden');
  const homeButton=$('#mobile-home');
  homeButton.addEventListener('click',event=>{event.preventDefault();event.stopImmediatePropagation();if(performance.now()<ignoreHomeClickUntil)return;if(activePanel)closePanels();else if(document.body.classList.contains('mobile-app-open')||!$('#ios-library').hidden)home();else switcher();},true);
  homeButton.addEventListener('pointerdown',()=>{holdTimer=setTimeout(()=>{ignoreHomeClickUntil=performance.now()+800;switcher();holdTimer=null;},550);});
  for(const type of ['pointerup','pointercancel','pointerleave'])homeButton.addEventListener(type,()=>{if(holdTimer)clearTimeout(holdTimer);});
  homeButton.setAttribute('aria-label','Home. Press and hold for recent apps.');
  // Buttons make every gesture destination reachable without swiping.
  const shortcuts=document.createElement('div');shortcuts.className='ios-home-shortcuts';
  for(const [label,action] of [['Search',search],['App Library',()=>showLibrary(true)],['Recent',switcher],['Controls',controls]]){const button=document.createElement('button');button.textContent=label;button.addEventListener('click',action);shortcuts.append(button);}$('#desktop-icons').after(shortcuts);
  document.addEventListener('touchstart',event=>{
    if(!mobile()||event.touches.length!==1)return;
    const touch=event.touches[0];gesture={x:touch.clientX,y:touch.clientY,time:performance.now(),target:event.target,moved:false,win:$('.window.mobile-active'),locked:$('#login-screen').style.display!=='none'};
  },{passive:true});
  document.addEventListener('touchmove',event=>{
    if(!gesture||!mobile()||event.touches.length!==1)return;
    const dx=event.touches[0].clientX-gesture.x,dy=event.touches[0].clientY-gesture.y;
    const bottom=gesture.y>innerHeight-48||gesture.target.closest('#mobile-home');
    const homeScreen=!document.body.classList.contains('mobile-app-open');
    const topPull=!activePanel&&gesture.y<75&&dy>12&&(gesture.x>innerWidth*.67||homeScreen);
    if(topPull||(bottom&&dy<-12)||(gesture.locked&&dy<-20)||(!activePanel&&homeScreen&&Math.abs(dx)>20&&Math.abs(dx)>Math.abs(dy)*1.3)){
      event.preventDefault();gesture.moved=true;if(holdTimer)clearTimeout(holdTimer);
      if(bottom&&gesture.win&&!activePanel){gesture.win.classList.add('gesture-in-progress');gesture.win.style.setProperty('--gesture-y',`${Math.max(-180,dy)*.35}px`);gesture.win.style.setProperty('--gesture-scale',String(1-Math.min(.15,Math.abs(dy)/1500)));}
    }
  },{passive:false});
  document.addEventListener('touchend',event=>{
    if(!gesture||!mobile())return;const g=gesture;gesture=null;if(holdTimer)clearTimeout(holdTimer);
    g.win?.classList.remove('gesture-in-progress');
    const touch=event.changedTouches[0],dx=touch.clientX-g.x,dy=touch.clientY-g.y,elapsed=performance.now()-g.time;
    const bottom=g.y>innerHeight-48||g.target.closest('#mobile-home');
    if(activePanel){if(bottom&&dy<-45){const wasSwitcher=activePanel.id==='ios-switcher';ignoreHomeClickUntil=performance.now()+800;closePanels(false);if(wasSwitcher)home();}return;}
    if(g.locked){if(dy<-65&&Math.abs(dy)>Math.abs(dx))app.enterDesktop();return;}
    if(bottom&&dy<-45){ignoreHomeClickUntil=performance.now()+800;if(elapsed>450||!g.win)switcher();else home();return;}
    if(g.y<75&&dy>55){if(g.x>innerWidth*.67)controls();else if(!g.win)search();return;}
    if(!g.win){
      if(dx<-65&&Math.abs(dx)>Math.abs(dy)*1.3)showLibrary(true);
      else if(dx>65&&Math.abs(dx)>Math.abs(dy)*1.3)showLibrary(false);
      else if(dy>65&&Math.abs(dy)>Math.abs(dx)*1.3&&$('#desktop').scrollTop<5&&!g.target.closest('button,input'))search();
    }else{
      const viewer=g.win.querySelector('.photo-viewer-overlay.active');
      if(viewer&&Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.3)viewer.querySelector(dx<0?'.next':'.prev')?.click();
      else if(g.x<24&&dx>70&&Math.abs(dx)>Math.abs(dy)*1.3){if(viewer)viewer.querySelector('.photo-viewer-close').click();else if(g.win.dataset.app==='My Projects'&&g.win.querySelector('.steam-detail-page.active'))window.PortfolioApps['My Projects'].backToSteamGrid();else home();}
    }
  },{passive:true});
  document.addEventListener('touchcancel',()=>{gesture?.win?.classList.remove('gesture-in-progress');gesture=null;clearTimeout(holdTimer);},{passive:true});
  app.mobileQuery.addEventListener('change',()=>{closePanels(false);showLibrary(false);document.documentElement.style.setProperty('--screen-dim','0');});
  showLibrary(false);syncPins();
});
