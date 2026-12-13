/* Starlight: keep the interactive course world mounted between views. */
;(()=>{
 const gate=document.getElementById('gate');
 gate?.insertAdjacentHTML('afterbegin','<div class="cosmic-login"><strong>buki<span>.</span></strong><img src="./buki-orbit.webp" alt=""><small>İngilizceye kendi dünyandan başla.</small></div>');
 const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches && !document.body.matches('.focus-mode,[data-motion=off]');
 function burst(x,y,count=22){
   if(!motion()||!Element.prototype.animate||document.querySelectorAll('.cosmic-burst').length>=3)return;
   const layer=document.createElement('div');
   layer.className='cosmic-burst';layer.setAttribute('aria-hidden','true');
   document.body.append(layer);
   for(let j=0;j<count;j++){
     const p=document.createElement('i'),angle=j/count*Math.PI*2,r=(60+Math.random()*110)*(count>30?1.65:1);
     p.style.cssText='left:'+x+'px;top:'+y+'px;background:'+['#c5ff82','#ffb849','#aa8fff','#43e6fa','#ff83ae'][j%5];
     layer.append(p);
     const pos=t=>'translate3d('+Math.cos(angle)*r*t+'px,'+(Math.sin(angle)*r*t+135*t*t-75*t)+'px,'+r*t+'px) rotateX('+t*450+'deg) rotateZ('+angle*t*100+'deg)';
     p.animate([{transform:pos(0)},{transform:pos(.63),opacity:1},{transform:pos(1),opacity:0}],{duration:740+Math.random()*450,easing:'ease-out',fill:'forwards'});
   }
   setTimeout(()=>layer.remove(),1300);
 }
 const speak=say;
 say=function(m,c){speak(m,c);if(GOOD.includes(c))burst(innerWidth/2,innerHeight*.46)};
 new MutationObserver(records=>{
   if(records.some(r=>Array.from(r.addedNodes).some(n=>n.id==='worldLevelToast')))burst(innerWidth/2,innerHeight*.36,52);
 }).observe(document.body,{childList:true});
 const render=window.BukiDesign.afterRender;
 window.BukiDesign.afterRender=function(){
   render();
   const art=app.querySelector('.welcome-art,.daily-visual');
   if(!art||art.querySelector('.cosmic-cover'))return;
   const line=app.querySelector('.welcome-copy h1 br,.daily-copy h2 br')?.nextSibling;
   if(line?.nodeType===3){const em=document.createElement('em');line.replaceWith(em);em.append(line)}
   art.classList.add('cosmic-art');
   art.removeAttribute('aria-hidden');
   art.insertAdjacentHTML('beforeend','<div class="cosmic-cover" aria-hidden="true"><img src="./buki-orbit.webp" alt=""><i></i><i></i><span class="cosmic-planet"></span></div><button type="button" class="cosmic-switch"></button>');
   const btn=art.querySelector('.cosmic-switch');
   function display(active){
     art.classList.toggle('show-world',active);
     btn.setAttribute('aria-pressed',String(active));
     btn.textContent=active?L('← Buki’ye dön','← Back to Buki'):L('3D dünyayı aç','Explore in 3D');
   }
   display(false);
   btn.onclick=e=>{
     e.stopPropagation();display(!art.classList.contains('show-world'));
     const b=art.getBoundingClientRect();burst(b.left+b.width/2,b.top+b.height/2);
   };
   art.onpointermove=e=>{
     if(e.pointerType!=='mouse'||!motion()||art.classList.contains('show-world'))return;
     const b=art.getBoundingClientRect();
     art.style.setProperty('--cx',(0.5-(e.clientY-b.top)/b.height)*10+'deg');
     art.style.setProperty('--cy',((e.clientX-b.left)/b.width-.5)*12+'deg');
   };
   art.onpointerleave=()=>{art.style.removeProperty('--cx');art.style.removeProperty('--cy')};
 };
})();

// Compact navigation and a course-aware activity finder
;(()=>{
 const prev=window.BukiDesign.afterRender;
 function launch(fn){
   if(!inCourse)openCourse(preferredCourse());
   fn();
   window.scrollTo(0,0);
 }
 function findActivity(){
   const d=document.createElement('dialog');
   d.className='activity-finder';
   const level=inCourse?cefr:preferredCourse();
   d.innerHTML='<div><strong>'+level+' · '+L('Etkinlik bul','Find an activity')+'</strong><button aria-label="'+L('Kapat','Close')+'">×</button></div><input type="search" aria-label="'+L('Ara','Search')+'" placeholder="'+L('Kelime, writing, sınav…','Vocabulary, writing, exam…')+'"><section></section>';
   const input=d.querySelector('input'),list=d.querySelector('section');
   const actions=[
     ['calendar','Günlük plan','Daily plan',dailyPlan],['book','Kelime bahçesi','Vocabulary',home],
     ['puzzle','Gramer','Grammar',gr],['pen','Yazma defteri','Writing',writingNotebook],
     ['leaf','Okuma','Reading',rd],['headphones','Dinleme ve dikte','Listening',listening],
     ['chat','Konuşma','Speaking',speaking],['spark','Yanlışlarım','Error clinic',errorClinic],
     ['chart','Eksiklerim','Progress',dashboard],['book','Kelimelerim','Saved words',savedWords],
     ['puzzle','Kelime birliktelikleri','Collocations',reviewHome],['pen','Deneme sınavı','Mock exam',mockHome],
     ['path','Üniteler','Units',unitHome],['chat','Diyaloglar','Dialogues',dialogueHome],
     ['book','Hikâye','Story',storyStart],['calendar','Haftalık rapor','Weekly report',weeklyReport],
     ['clock','Kalıcılık kontrolü','Recall',retentionHome],['leaf','Buki ve temalar','Themes',rewardRoom]
   ];
   const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i');
   function show(){
     list.replaceChildren();
     for(const [icon,tr,en,fn] of actions){
       if(!clean(tr+' '+en).includes(clean(input.value.trim())))continue;
       const b=document.createElement('button');b.innerHTML=studioIcon(icon)+L(tr,en)+'<span>↗</span>';
       b.onclick=()=>{d.close();launch(fn)};list.append(b);
     }
     if(!list.childElementCount)list.textContent=L('Başka bir sözcük dene.','Try another keyword.');
   }
   input.oninput=show;input.onkeydown=e=>{if(e.key==='Enter')list.querySelector('button')?.click()};
   d.querySelector('button').onclick=()=>d.close();d.onclose=()=>d.remove();
   document.body.append(d);show();d.showModal();input.focus();
 }
 window.BukiDesign.afterRender=function(){
   prev();const nav=document.querySelector('.studio-nav');
   if(!nav)return;
   nav.children[1].querySelector('span').textContent=L('Çalış','Study');
   const btn=document.createElement('button');
   btn.innerHTML='<svg class="studio-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><span>'+L('Ara','Search')+'</span>';
   btn.onclick=findActivity;nav.children[1].after(btn);
   const portal=app.querySelector('.studio-portal'),hubPage=app.querySelector('.studio-home');
   if(!portal&&!hubPage)return;
   const level=portal?preferredCourse():cefr,events=courseEvents(level),course=COURSE_BANKS[level];
   const state=portal?BukiCore.derive(events):pState,units=BukiLearning.units(events,course),passed=units.filter(u=>u.passed).length;
   const resume=BukiJourney.lastResume(PE,level),next=(resume?.route==='unit'?course.units[resume.unit]:null)||units.find(u=>!u.passed)||units[0];
   const hero=app.querySelector('.studio-welcome,.studio-daily'),copy=hero.firstElementChild;
   const title=hubPage?hubPage.querySelector('.studio-resume h2').textContent:window.BukiWorlds.worlds[level][bukiLang];
   copy.innerHTML='<span class="studio-kicker">'+studioIcon('book')+level+' · '+(portal?L('SEÇİLİ BÖLÜM','YOUR COURSE'):L('SIRADAKİ ADIM','NEXT STEP'))+'</span><'+(portal?'h1':'h2')+'>'+esc(title)+'</'+(portal?'h1':'h2')+'><p>'+esc(portal?L(next.tr,next.en):hubPage.querySelector('.studio-resume p').textContent)+'</p><div class="unit-meter"><span style="width:'+passed/units.length*100+'%"></span></div><small>'+passed+' / '+units.length+' '+L('ünite tamamlandı','units complete')+'</small><button class="studio-primary light">'+(events.some(e=>e.kind==='answer')||resume?L('Devam et','Continue'):L('Derse başla','Start lesson'))+studioIcon('arrow')+'</button>';
   copy.querySelector('button').onclick=()=>launch(resumeTask);
   if(hubPage){
     const sync=document.createElement('small');sync.className='daily-sync';sync.dataset.sync='';sync.textContent=syncMessage();hubPage.querySelector('.studio-page-title>div').append(sync);
     hubPage.querySelector('.studio-resume').remove();
   }
   const links=document.createElement('div');links.className='step-links';
   for(const [icon,name,hint,fn] of [
     ['calendar',L('Bugünkü plan','Daily plan'),L('15 dakika','15 minutes'),dailyPlan],
     ['clock',L('Tekrar','Review'),state.due.length?state.due.length+L(' bekliyor',' due'):L('Hata kliniği','Error clinic'),state.due.length?startDue:errorClinic],
     ['chart',L('İlerlemem','Progress'),L('Konu analizi','By topic'),dashboard],
     ['spark',L('Macera','Adventures'),L('Oyunlar','Games'),()=>app.querySelector('.expeditions-entry button')?.click()]
   ]){
     const b=document.createElement('button');b.innerHTML='<span>'+studioIcon(icon)+'</span><div><strong>'+name+'</strong><small>'+hint+'</small></div>';
     b.onclick=()=>launch(fn);links.append(b);
   }
   hero.after(links);
   if(portal){
     portal.querySelector('.studio-section-heading h2').textContent=L('Bölümler','Courses');
     portal.querySelector('.course-current')?.closest('button').classList.add('picked');
   }else{
     const heading=hubPage.querySelector('.studio-section-heading');
     links.after(heading,hubPage.querySelector('.studio-skills'));
   }
 };
})();
