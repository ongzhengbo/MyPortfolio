/* App-specific phone interfaces, sharing the existing portfolio content. */
document.addEventListener('DOMContentLoaded',()=>{
  const app=window.desktopAppInstance;
  const paths={home:'M3 11 12 3l9 8v10h-6v-7H9v7H3z',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',person:'M20 21v-2a7 7 0 0 0-14 0v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',play:'m8 4 12 8-12 8z',next:'m4 4 11 8L4 20zM20 4v16',list:'M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1',check:'m5 12 4 4 10-10',link:'M14 3h7v7M21 3 9 15M10 3H3v18h18v-7',star:'m12 3 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'};
  const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  const titles={'About Me':'About','My Projects':'Projects','Certificate':'Photos','Demo Reel':'Reel'};
  const search=()=>document.getElementById('taskbar-search').click();
  function enhance(win){
    const name=win.dataset.app;
    win.querySelectorAll('video').forEach(video=>{video.controls=app.mobileQuery.matches;});
    if(win.querySelector('.ios-app-header'))return;
    const header=document.createElement('header');header.className='ios-app-header';
    const brand=document.createElement('div');brand.className='ios-app-brand';
    const img=document.createElement('img');img.src=app.appIcons[name];img.alt='';const title=document.createElement('h1');title.textContent=titles[name];brand.append(img,title);
    const find=document.createElement('button');find.className='ios-app-search';find.innerHTML=icon('search');find.setAttribute('aria-label','Search portfolio');find.addEventListener('click',search);
    header.append(brand,find);win.querySelector('.window-content').prepend(header);
    const tabs=document.createElement('nav');tabs.className='ios-app-tabs';tabs.setAttribute('aria-label',`${titles[name]} navigation`);
    const scrollTop=()=>win.querySelector('.window-content').scrollTo({top:0,behavior:'smooth'});
    const scrollTo=node=>node?.scrollIntoView({behavior:'smooth',block:'start'});
    let actions;
    if(name==='My Projects')actions=[['Discover','home',()=>{window.PortfolioApps[name].backToSteamGrid();scrollTop();}],['All projects','grid',()=>{window.PortfolioApps[name].backToSteamGrid();scrollTo(win.querySelector('.steam-games-section'));}],['Search','search',search]];
    if(name==='About Me')actions=[['Profile','person',scrollTop],['Skills','star',()=>{const heading=[...win.querySelectorAll('.linkedin-section-title')].find(h=>h.textContent.includes('Skills'));scrollTo(heading?.closest('.linkedin-section'));}],['Connect','link',()=>win.querySelector('.linkedin-btn-primary').click()]];
    if(name==='Certificate')actions=[['Photos','grid',scrollTop],['View size','list',()=>{const grid=win.querySelector('.gallery-grid');win.querySelector(`.view-toggle-btn[data-view="${grid.classList.contains('large')?'grid':'large'}"]`)?.click();}],['Select','check',()=>win.querySelector('#gallerySelectAll')?.click()]];
    if(name==='Demo Reel')actions=[['Watch','play',scrollTop],['Playlist','list',()=>{const panel=win.querySelector('.demo-playlist');if(panel.style.display==='none')win.querySelector('#demoTogglePlaylist').click();scrollTo(panel);}],['Next','next',()=>win.querySelector('#demoNextBtn')?.click()]];
    actions.forEach(([label,glyph,action],index)=>{const button=document.createElement('button');button.innerHTML=icon(glyph)+`<span>${label}</span>`;button.setAttribute('aria-label',label);button.setAttribute('aria-current',index===0?'page':'false');button.addEventListener('click',()=>{tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-current','false'));button.setAttribute('aria-current','page');action();});tabs.append(button);});
    win.append(tabs);
    if(name==='Demo Reel'){
      const ids=['wahhotsia','intothecanvas','vestige'];
      win.querySelectorAll('.demo-playlist-item').forEach((item,index)=>{const project=projectsData.find(project=>project.id===ids[index]);const thumbnail=document.createElement('img');thumbnail.src=project.images[0];thumbnail.alt='';thumbnail.loading='lazy';item.prepend(thumbnail);item.setAttribute('role','button');item.tabIndex=0;item.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();item.click();}});});
    }
    if(name==='My Projects'){
      const filters=document.createElement('nav');filters.className='ios-project-filters';filters.setAttribute('aria-label','Filter projects');
      for(const [label,tag]of [['All',''],['Roblox','Roblox Studio'],['Unity','Unity'],['Unreal','Unreal Engine']]){
        const button=document.createElement('button');button.textContent=label;button.setAttribute('aria-pressed',String(!tag));button.addEventListener('click',()=>{
          window.PortfolioApps[name].backToSteamGrid();filters.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
          win.querySelectorAll('.steam-game-card').forEach(card=>{const project=projectsData.find(p=>p.id===card.dataset.projectId);card.hidden=!!tag&&!project.tags.includes(tag);});
          win.querySelector('.steam-store-header').classList.toggle('ios-filtered',!!tag);
          win.querySelector('.steam-games-section .steam-section-title').textContent=`${label==='All'?'All projects':label+' projects'} (${projectsData.filter(p=>!tag||p.tags.includes(tag)).length})`;
          if(tag)scrollTo(win.querySelector('.steam-games-section'));else scrollTop();
        });filters.append(button);
      }header.after(filters);
    }
  }
  const open=app.openWindow.bind(app);app.openWindow=name=>{open(name);enhance(app.openWindows.get(name));};
  app.mobileQuery.addEventListener('change',()=>app.openWindows.forEach(win=>{enhance(win);if(!app.mobileQuery.matches){win.querySelectorAll('.steam-game-card').forEach(card=>card.hidden=false);win.querySelector('.steam-store-header')?.classList.remove('ios-filtered');win.querySelectorAll('.ios-project-filters button').forEach((button,index)=>button.setAttribute('aria-pressed',String(index===0)));const title=win.querySelector('.steam-games-section .steam-section-title');if(title)title.textContent=`All Projects (${projectsData.length})`;}}));
  app.openWindows.forEach(enhance);
});
