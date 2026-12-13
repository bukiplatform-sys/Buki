/* Buki Worlds. Decorative 3D never owns learning state or scoring. */
(function(){
 const worlds={A1:{tr:'Buki’nin bahçesi',en:'Buki’s garden',tag:'Her şey küçük bir filizle başlar.',color:'#9bbd81'},A2:{tr:'Keşif adası',en:'Discovery island',tag:'Yeni yollar, yeni cümleler.',color:'#8ccbc1'},B1:{tr:'Buki kasabası',en:'Buki town',tag:'Her sokakta başka bir hikâye.',color:'#e6bb93'},B2:{tr:'Gökyüzü akademisi',en:'Sky academy',tag:'Düşüncelerine yeni bir ufuk aç.',color:'#b9a5d6'}};
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.dataset.motion==='off'||document.body.classList.contains('focus-mode');
 const rank=()=>BukiLevels.rank(window.BK?BK.xp():0).level;
 const selected=()=>{const n=localJSON('bukiWorldAccessory:'+sessionUser(),'none');return ({none:1,scarf:2,hat:4,crown:7}[n]||99)<=rank()?n:'none';};
 function face(){return '<span class="clay-face" aria-hidden="true"><i class="clay-eye left"><b></b></i><i class="clay-eye right"><b></b></i><i class="clay-smile"></i></span>';}
 function mini(level){return `<span class="world-mini mini-${level}" aria-hidden="true"><i class="mini-sun"></i><i class="mini-cloud"></i><i class="mini-ground"></i><i class="mini-house"></i><i class="mini-tree one"></i><i class="mini-tree two"></i><i class="mini-path"></i><i class="mini-star">✦</i></span>`;}
 function stage(level){return `<div class="world-stage world-${level}" data-world="${level}" data-accessory="${selected()}"><div class="world-fallback">${mini(level)}${face()}</div><span class="world-orbit orbit-one"></span><span class="world-orbit orbit-two"></span><div class="world-label"><span class="live-dot"></span>${L(worlds[level].tr,worlds[level].en)}</div><button class="world-wave" type="button" aria-label="${L('Buki’ye selam ver','Wave to Buki')}">${L('Buki’ye selam ver','Say hi to Buki')} ↗</button><button class="world-quality" type="button">${L('Sade görünüm','Simple view')}</button></div>`;}
 let dispose=null,loadPromise=null,sceneAPI=null,generation=0,cheerTimer,closeChat=null;
 function stop(){generation++;if(dispose)dispose();dispose=null;sceneAPI=null;}
 const oldSay=say;say=function(message,color){oldSay(message,color);if(!document.body)return;const bad=color===BAD,good=GOOD.includes(color);if(bad||good){document.body.dataset.bukiMood=bad?'wrong':'correct';sceneAPI?.mood(bad?'#ef6c75':'#72d69a');clearTimeout(cheerTimer);cheerTimer=setTimeout(()=>{delete document.body.dataset.bukiMood;sceneAPI?.mood('#91bd68');},1800);}};
 function path(){const p=todayProgress(),done=[p.review>=5||!pState.due.length,p.coll>=5,!!p.reading],current=done.findIndex(x=>!x),labels=[L('Tekrar bahçesi','Review garden'),'Collocations',L('Okuma köşesi','Reading nook')];return `<section class="world-journey"><div class="world-journey-heading"><span class="studio-kicker">${L('BUGÜNÜN KÜÇÜK YOLCULUĞU','TODAY’S LITTLE JOURNEY')}</span><b>${done.filter(Boolean).length}/3</b></div><div class="world-trail">${labels.map((label,i)=>`<button data-trail="${i}" class="world-stop ${done[i]?'done':''} ${i===current?'current':''}"><span class="trail-island">${i===current?face():done[i]?'✓':i+1}</span><strong>${label}</strong><small>${done[i]?L('Tamamlandı','Complete'):i===0?Math.min(5,p.review)+'/5':i===1?Math.min(5,p.coll)+'/5':L('Bir kısa metin','One short text')}</small></button>`).join('')}</div>${done.every(Boolean)?`<p class="trail-finish">✦ ${L('Bugünkü yolculuğunu tamamladın. Yarın görüşürüz!','Today’s journey is complete. See you tomorrow!')}</p>`:''}</section>`;}
 function bindPath(){document.querySelectorAll('[data-trail]').forEach(b=>b.onclick=()=>{const i=+b.dataset.trail;if(i===0){if(pState.due.length)startDue();else dailyPlan();}if(i===1)quiz(()=>sh(COL).slice(0,5).map(collQuestion),0,'collocation');if(i===2)rd();});}
 const previousDaily=dailyPlan;dailyPlan=function(){previousDaily();const bar=app.querySelector('.bar');if(bar)bar.insertAdjacentHTML('afterend',path());bindPath();};
 const previousGrowth=bukiGrowth;bukiGrowth=function(){previousGrowth();const card=document.createElement('section');card.className='world-wardrobe card';card.innerHTML=`<span class="studio-kicker">${L('BUKI’NİN GARDIROBU','BUKI’S WARDROBE')}</span><h2>${L('Birlikte büyüyorsunuz.','Growing together.')}</h2>${stage(cefr)}<div class="world-accessories">${[['none',1,'🌿','Doğal','Natural'],['scarf',2,'🧣','Atkı','Scarf'],['hat',4,'🎓','Şapka','Hat'],['crown',7,'👑','Taç','Crown']].map(([id,l,icon,tr,en])=>`<button data-accessory="${id}" ${rank()<l?'disabled':''} aria-pressed="${selected()===id}"><span>${icon}</span><strong>${L(tr,en)}</strong><small>Level ${l}${rank()<l?' · 🔒':''}</small></button>`).join('')}</div>`;app.querySelector('.bar')?.after(card);mount(card.querySelector('.world-stage'));card.querySelectorAll('[data-accessory]').forEach(b=>b.onclick=()=>{localStorage.setItem('bukiWorldAccessory:'+sessionUser(),JSON.stringify(b.dataset.accessory));bukiGrowth();});};
 const previousHUD=updateLevelHUD;let lastRank=null,lastUser=null;updateLevelHUD=function(){previousHUD();const user=sessionUser(),n=rank();if(user===lastUser&&lastRank!==null&&n>lastRank){document.getElementById('worldLevelToast')?.remove();const toast=document.createElement('div');toast.id='worldLevelToast';toast.className='world-level-toast';toast.setAttribute('role','status');toast.innerHTML=face()+`<div><small>${L('BİRLİKTE BÜYÜYORUZ','GROWING TOGETHER')}</small><strong>Level ${n} ✦</strong><span>${[2,4,7].some(x=>x>lastRank&&x<=n)?L('Yeni aksesuar açıldı!','New accessory unlocked!'):L('Bir adım daha ileri.','Another step forward.')}</span></div><button aria-label="${L('Kapat','Close')}">×</button>`;document.body.append(toast);toast.querySelector('button').onclick=()=>toast.remove();setTimeout(()=>toast.remove(),6500);}lastUser=user;lastRank=n;};
 const oldAfter=window.BukiDesign.afterRender;
 window.BukiDesign.afterRender=function(){oldAfter();if(!document.body||!document.querySelector)return;stop();const home=document.querySelector('.studio-home'),portal=document.querySelector('.studio-portal'),level=home?cefr:preferredCourse();document.body.dataset.world=level;
  document.querySelectorAll('.studio-course').forEach((card,i)=>{const l=BukiLevels.levels[i];card.querySelector('.course-level').insertAdjacentHTML('beforebegin',mini(l));card.querySelector('strong').textContent=L(worlds[l].tr,worlds[l].en);});
  const art=document.querySelector('.welcome-art,.daily-visual');if(art){art.innerHTML=stage(level);mount(art.querySelector('.world-stage'));}
  if(home){document.querySelector('.studio-stats')?.insertAdjacentHTML('afterend',path());bindPath();}
  document.querySelectorAll('.studio-skills .studio-tile,.studio-extras .studio-tile').forEach((b,i)=>{const icons=['book','puzzle','library','headphones','pen','chat','puzzle','chat','book'];b.querySelector('.tile-icon').innerHTML=`<span class="world-object object-${icons[i]||'book'}" aria-hidden="true"><i></i><b></b><em></em></span>`;});
  document.querySelectorAll('.studio-course,.studio-tile,.discover-card').forEach(b=>{b.addEventListener('pointermove',e=>{if(reduced()||e.pointerType!=='mouse')return;const r=b.getBoundingClientRect();b.style.setProperty('--tilt-x',((e.clientY-r.top)/r.height-.5)*-5+'deg');b.style.setProperty('--tilt-y',((e.clientX-r.left)/r.width-.5)*5+'deg');});b.addEventListener('pointerleave',()=>{b.style.setProperty('--tilt-x','0deg');b.style.setProperty('--tilt-y','0deg');});});
  closeChat?.(true);document.getElementById('worldChat')?.remove();document.getElementById('worldAssistant')?.remove();if(home||portal){const b=document.createElement('button');b.id='worldAssistant';b.className='world-assistant';b.innerHTML=face()+`<span>${L('buki.AI','buki.AI')}</span>`;b.setAttribute('aria-label',L('buki.AI sohbetini aç','Open buki.AI chat'));b.setAttribute('aria-controls','worldChat');b.setAttribute('aria-expanded','false');b.onclick=openChat;document.body.append(b);}
 };
 function openChat(){if(document.getElementById('worldChat')){closeChat?.();return;}const box=document.createElement('section');box.id='worldChat';box.className='world-chat';box.setAttribute('role','dialog');box.setAttribute('aria-label','buki.AI');box.innerHTML=`<header>${face()}<div><strong>buki.AI</strong><small>${cefr} · ${L('İngilizce yol arkadaşın','Your English companion')}</small></div><button class="quiet" aria-label="${L('Kapat','Close')}">×</button></header><div class="world-chat-log" role="log"><p>${L('Merhaba! Bir kelime, cümle ya da İngilizce sorusu yaz.','Hello! Ask about a word, sentence or English question.')}</p></div><form><label for="worldChatInput">${L('Mesajın','Your message')}</label><div><input id="worldChatInput" maxlength="1500" required autocomplete="off" placeholder="${L('Buki’ye bir şey sor…','buki.AI something…')}"><button type="submit" aria-label="${L('Gönder','Send')}">↑</button></div></form><p class="world-chat-status" role="status"></p>`;document.body.append(box);const launcher=document.getElementById('worldAssistant');launcher?.setAttribute('aria-expanded','true');launcher?.classList.add('portal-active');
 const fx=document.createElement('div');fx.className='buki-portal-fx';fx.setAttribute('aria-hidden','true');fx.innerHTML='<i class="portal-aura"></i><i class="portal-ring ring-a"></i><i class="portal-ring ring-b"></i><i class="portal-ring ring-c"></i>'+Array.from({length:14},(_,i)=>`<i class="portal-spark" style="--angle:${i*137.5}deg;--radius:${65+i%5*24}px;--delay:${i%4*35}ms"></i>`).join('');document.body.append(fx);
 let closing=false,closeTimer,focusTimer;const gentle=reduced();if(!gentle){box.classList.add('portal-enter');fx.classList.add('portal-enter');}else fx.hidden=true;
 const input=box.querySelector('input'),log=box.querySelector('[role=log]'),status=box.querySelector('[role=status]');let controller=null;const account=sessionUser(),level=inCourse?cefr:preferredCourse(),key='buki:threads:v1:'+account+':'+level;
 const state=localJSON(key,null)||{items:[],memory:true};
 const essays=(inCourse?pState:BukiCore.derive(courseEvents(level))).essaysList||[];
 const fresh=()=>({id:crypto.randomUUID(),turns:[],updated:Date.now()});
 let thread=state.items.find(t=>t.id===state.active)||fresh(),attachment=null,busy=false;
 const form=box.querySelector('form'),submit=form.querySelector('button');
 box.querySelector('header small').textContent=level+' · '+L('İngilizce asistanın','English companion');
 const tools=document.createElement('div');tools.className='chat-tools';log.before(tools);
 const button=(parent,name,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=fn;parent.append(b);return b};
 const note=()=>state.memory?L('Hafıza açık · Bu cihazda','Memory on · This device'):L('Yalnız bu sohbet','This chat only');
 function save(){
   state.active=thread.id;
   try{if(account==='guest'||sessionUser()!==account)throw Error();localStorage.setItem(key,JSON.stringify(state));return true}
   catch{status.textContent=L('Bu cihazda kaydedilemedi.','Could not save on this device.');return false}
 }
 function line(text,mine=false){
   const p=document.createElement('p');p.textContent=text;if(mine)p.className='mine';log.append(p);return p;
 }
 function main(){
   tools.replaceChildren();log.replaceChildren();form.hidden=false;
   button(tools,L('Geçmiş','History'),()=>library(false));
   button(tools,L('＋ Yeni','＋ New'),()=>choose(fresh()));
   button(tools,L('Yazılarım','Essays'),()=>library(true));
   if(!thread.turns.length)line(L('Merhaba! Bugün neyi merak ediyorsun?','Hi! What are you curious about today?'));
   for(const turn of thread.turns){line((turn.essay?'📎 '+turn.essay.title+'\n':'')+turn.q,true);line(turn.a)}
   if(attachment)button(log,'📎 '+attachment.title+' ×',()=>{attachment=null;main()});
   status.textContent=note();log.scrollTop=log.scrollHeight;
 }
 function choose(t){thread=t;attachment=null;input.value='';main();save();input.focus()}
 function library(writing){
   if(busy)return;
   tools.replaceChildren();log.replaceChildren();form.hidden=true;
   button(tools,L('← Sohbet','← Chat'),main);
   if(!writing){
     const memory=button(tools,L('Hafıza: ','Memory: ')+(state.memory?L('Açık','On'):L('Kapalı','Off')),()=>{state.memory=!state.memory;library(false);save()});
     memory.setAttribute('aria-pressed',String(state.memory));
   }
   status.textContent=writing?L('Seçtiğin metin sonraki mesajına eklenir.','Your next message will include the selected essay.'):L('Hafıza açıkken ilgili eski mesajlar yanıta yardımcı olur. Geçmiş bu cihazda saklanır.','Memory uses relevant past messages. History stays on this device.');
   const search=document.createElement('input');search.type='search';search.placeholder=L('Ara…','Search…');search.setAttribute('aria-label',search.placeholder);log.append(search);
   const results=document.createElement('div');results.className='chat-results';log.append(results);
   function list(){
     results.replaceChildren();
     const query=search.value.toLocaleLowerCase('tr');
     for(const item of writing?essays:state.items){
       const title=writing?(item.topic||item.first):item.turns[0].q;
       const all=writing?[title,item.first,item.revised]:item.turns.flatMap(t=>[t.q,t.a]);
       if(!all.join(' ').toLocaleLowerCase('tr').includes(query))continue;
       const row=document.createElement('div');results.append(row);
       button(row,title.slice(0,70),()=>{
         if(!writing)return choose(item);
         attachment={title:title.slice(0,75),text:(item.revised.trim()||item.first).slice(0,6000)};main();input.focus();
       });
       if(!writing){
        const del=button(row,'×',()=>{
          if(!confirm(L('Bu sohbet silinsin mi?','Delete this chat?')))return;
          state.items=state.items.filter(t=>t!==item);
          if(thread===item){thread=fresh();input.value='';attachment=null}
          list();save();
        });del.setAttribute('aria-label',L('Sohbeti sil','Delete chat'));
       }
     }
     if(!results.childElementCount)results.textContent=L('Kayıt bulunamadı.','No results.');
   }
   search.oninput=list;list();search.focus();
 }
 main();
 const finish=()=>{clearTimeout(closeTimer);clearTimeout(focusTimer);box.remove();fx.remove();launcher?.classList.remove('portal-active');launcher?.setAttribute('aria-expanded','false');if(closeChat===dismiss)closeChat=null;};
 const dismiss=(immediate=false)=>{controller?.abort();clearTimeout(focusTimer);if(immediate||gentle){finish();return;}if(closing)return;closing=true;box.inert=true;box.classList.remove('portal-enter');fx.classList.remove('portal-enter');void box.offsetWidth;box.classList.add('portal-exit');fx.classList.add('portal-exit');launcher?.focus({preventScroll:true});closeTimer=setTimeout(finish,540);};closeChat=dismiss;
 box.addEventListener('animationend',e=>{if(e.target!==box)return;if(e.animationName==='buki-chat-out')finish();else if(e.animationName==='buki-chat-in')box.classList.remove('portal-enter');});box.querySelector('header button').onclick=()=>{closeChat?.();document.getElementById('worldAssistant')?.focus();};box.onkeydown=e=>{if(e.key==='Escape')box.querySelector('header button').click();};form.onsubmit=async e=>{
   e.preventDefault();
   const message=input.value.trim();
   if(busy||!message||sessionUser()!==account)return;
   const history=thread.turns.slice(-8).flatMap(t=>[{role:'user',content:t.q},{role:'assistant',content:t.a.slice(0,1800)}]);
   const selected=attachment||[...thread.turns].reverse().find(t=>t.essay)?.essay;
   const terms=message.toLocaleLowerCase('tr').match(/[\p{L}\d]{4,}/gu)||[];
   const older=thread.turns.slice(0,-8).reverse().concat(state.memory?state.items.filter(t=>t!==thread).flatMap(t=>t.turns.slice().reverse()):[]);
   const matches=older.map(t=>({t,score:terms.filter(w=>t.q.toLocaleLowerCase('tr').includes(w)).length})).filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,3).map(({t})=>t.q.slice(0,360)+' → '+t.a.slice(0,300));
   if(state.memory&&!matches.length&&older.length&&/önceki|son sohbet|hatırla|last chat|remember/i.test(message))matches.push(older[0].q.slice(0,700));
   const context=[selected?'Essay: '+selected.title+'\n'+selected.text:'',...matches].join('\n').trim();
   busy=true;input.disabled=submit.disabled=true;tools.inert=log.inert=true;
   line(message,true);log.scrollTop=log.scrollHeight;controller=new AbortController();
   status.textContent=L('Buki düşünüyor…','Thinking…');
   const timer=setTimeout(()=>controller?.abort(),115000);
   try{
     const token=await plusToken();if(!token||sessionUser()!==account)throw Error('auth');
     const r=await fetch(PLUS_SB+'/functions/v1/buki-ai-chat',{method:'POST',headers:{apikey:PLUS_PK,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({message,level,language:bukiLang,history,context}),signal:controller.signal});
     const data=await r.json();if(!r.ok||!data.answer)throw Error(data.error||'unavailable');
     if(sessionUser()!==account||!box.isConnected)return;
     thread.turns.push({q:message,a:data.answer,essay:attachment});thread.updated=Date.now();
     state.items=[thread,...state.items.filter(t=>t.id!==thread.id)];
     input.value='';attachment=null;main();save();
   }catch(error){
     main();status.textContent=error.message==='auth'?L('Önce giriş yap.','Please sign in.'):error.message==='rate'?L('İstek sınırına ulaşıldı. Biraz sonra tekrar dene.','Rate limit reached. Try again later.'):L('Yanıt gelmedi. Tekrar gönderebilirsin.','No reply. You can retry.');
   }finally{clearTimeout(timer);controller=null;busy=false;input.disabled=submit.disabled=false;tools.inert=log.inert=false;if(!closing&&box.isConnected)input.focus({preventScroll:true})}
 };focusTimer=setTimeout(()=>{if(!closing&&box.isConnected&&matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true});},gentle?0:850);}
 async function mount(host){stop();const version=generation;host.querySelector('.world-wave').onclick=()=>{sceneAPI?.wave();host.classList.remove('waving');void host.offsetWidth;host.classList.add('waving');say(L('Merhaba! Bugün birlikte ne öğrenelim? 🦎','Hello! What shall we learn today? 🦎'));};let simple=localJSON('bukiWorldSimple',false)||navigator.connection?.saveData;host.querySelector('.world-quality').onclick=()=>{localStorage.setItem('bukiWorldSimple',JSON.stringify(!simple));if(host.closest('.world-wardrobe'))bukiGrowth();else if(inCourse)hub();else coursePortal();};host.querySelector('.world-quality').textContent=simple?L('3D görünüm','3D view'):L('Sade görünüm','Simple view');if(simple)return;
  try{loadPromise ||= import('https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.min.js');const T=await loadPromise;if(version!==generation||!host.isConnected)return;createScene(T,host);}catch{host.dataset.renderer='fallback';}
 }
 function createScene(T,host){
  const level=host.dataset.world,low=matchMedia('(max-width: 600px)').matches,renderer=new T.WebGLRenderer({alpha:true,antialias:!low,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,low?1.25:1.75));renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=!low;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.domElement.setAttribute('aria-hidden','true');host.prepend(renderer.domElement);host.dataset.renderer='webgl';
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,100);camera.position.set(6.8,5.1,8.5);camera.lookAt(0,.7,0);scene.add(new T.HemisphereLight(0xfff9e9,0xa7bdaf,2.7));const sun=new T.DirectionalLight(0xfff3dc,3.7);sun.position.set(-4,8,5);sun.castShadow=!low;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
  const root=new T.Group();scene.add(root);const mats=new Map();function material(c){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.82}));return mats.get(c);}
  function mesh(geo,c,x,y,z,sx=1,sy=1,sz=1,parent=root){const m=new T.Mesh(geo,typeof c==='string'?material(c):c);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  const sphere=new T.SphereGeometry(1,low?16:24,16),box=new T.BoxGeometry(1,1,1);
  const ball=(c,x,y,z,sx,sy,sz,p)=>mesh(sphere,c,x,y,z,sx,sy,sz,p);
  const cube=(c,x,y,z,sx,sy,sz,p)=>mesh(box,c,x,y,z,sx,sy,sz,p);
  mesh(new T.CylinderGeometry(2.65,2.35,.5,48),level==='B2'?'#c5b2dd':'#d7c2a0',0,-.35,0);mesh(new T.CylinderGeometry(2.65,2.65,.16,48),worlds[level].color,0,-.02,0);
  // Curved stepping stones and stylized plants make a distinct miniature place.
  for(let i=0;i<7;i++){const a=i*.33;ball('#f6ead3',Math.sin(a)*1.9-1.1,.12,Math.cos(a)*1.75,.26,.07,.18);}
  function tree(x,z,h=1){cube('#9c785b',x,h*.45,z,.12,h,.12);for(let k=0;k<3;k++)ball(level==='B2'?'#b4a1d0':'#7d9e6e',x+(k-1)*.19,h+k*.12,z,.46,.54,.43);}
  tree(-1.7,-.8,1.05);tree(1.7,-.9,.75);
  function house(x,z,c){cube(c,x,.45,z,.85,.8,.75);const roof=mesh(new T.ConeGeometry(.73,.48,4),level==='B1'?'#ba8275':'#dcae8b',x,1.08,z);roof.rotation.y=Math.PI/4;cube('#496b61',x,.33,z+.383,.22,.46,.025);cube('#ffeac0',x+.25,.65,z+.39,.17,.2,.03);}
  if(level==='A1')house(-.9,-1.05,'#f6e7c7');
  if(level==='A2'){ball('#9adbd5',.6,.09,-.5,.9,.035,1.65);for(let i=0;i<6;i++)cube('#c29d72',-.1+i*.23,.2,-.65,.18,.12,.7);house(-1.15,-1.2,'#e7e3c1');}
  if(level==='B1'){house(-1.25,-1,'#f1d5bc');house(.1,-1.6,'#efe6d6');cube('#9abb9f',.1,.66,-1.18,.9,.16,.25);for(let i=0;i<3;i++)cube('#f7f0dd',-.2+i*.3,.67,-1.18,.13,.17,.27);}
  if(level==='B2'){mesh(new T.CylinderGeometry(.5,.55,1.2,24),'#f3e8df',-.9,.6,-1.1);ball('#849eae',-.9,1.25,-1.1,.59,.45,.59);const telescope=mesh(new T.CylinderGeometry(.12,.15,.7,12),'#e7bd77',-.8,1.48,-.75);telescope.rotation.x=1;for(let i=0;i<5;i++)ball('#fff8f0',-2.4+i*.45,-.4,1.5,.5,.3,.35);}
  const buki=new T.Group();buki.position.set(.35,.25,.35);buki.rotation.y=-.2;root.add(buki);const skin=new T.MeshStandardMaterial({color:'#91bd68',roughness:.72});
  ball(skin,-.15,.73,0,.72,.56,.43,buki);ball('#cee4a3',.11,.53,.25,.4,.3,.22,buki);ball(skin,.48,1.08,.08,.5,.48,.43,buki);ball(skin,.63,.9,.32,.4,.23,.28,buki);
  const pupils=[];for(const z of [-.2,.42]){ball(skin,.57,1.32,z,.23,.24,.22,buki);ball('#fffbea',.65,1.35,z+.08,.15,.17,.15,buki);pupils.push(ball('#263e35',.7,1.35,z+.19,.067,.095,.05,buki));ball('#ffffff',.72,1.4,z+.23,.025,.03,.02,buki);}
  for(let i=0;i<5;i++){const spike=mesh(new T.ConeGeometry(.13,.22,4),'#658b52',-.65+i*.25,1.16+Math.sin(i*.5)*.13,-.06,1,1,1,buki);spike.rotation.z=-.3;}
  const spiral=[];for(let i=0;i<45;i++){const a=i/44*Math.PI*3,r=.5*(1-i/55);spiral.push(new T.Vector3(-.72-Math.sin(a)*r,.65+Math.cos(a)*r,-.05));}mesh(new T.TubeGeometry(new T.CatmullRomCurve3(spiral),48,.1,8,false),skin,0,0,0,1,1,1,buki);
  const arm=new T.Group();arm.position.set(.3,.7,.4);buki.add(arm);ball(skin,0,-.23,0,.13,.3,.13,arm);ball(skin,.04,-.46,.04,.2,.1,.16,arm);ball(skin,-.5,.23,.33,.15,.32,.13,buki);ball(skin,-.43,.02,.43,.26,.1,.18,buki);
  const smile=new T.TorusGeometry(.19,.016,6,20,Math.PI);const mouth=mesh(smile,'#496c3e',.69,.91,.55,1,.5,1,buki);mouth.rotation.z=Math.PI;
  const accessory=selected();if(accessory==='scarf'){mesh(new T.TorusGeometry(.32,.095,8,24),'#da9d87',.4,.83,.08,1,1,1,buki).rotation.x=Math.PI/2;cube('#da9d87',.19,.63,.43,.14,.38,.07,buki);}if(accessory==='hat'){cube('#475b60',.45,1.77,.08,.8,.08,.72,buki);cube('#475b60',.45,1.63,.08,.4,.22,.38,buki);}if(accessory==='crown'){mesh(new T.CylinderGeometry(.3,.26,.18,12),'#e9c46d',.46,1.62,.08,1,1,1,buki);for(let i=0;i<5;i++)mesh(new T.ConeGeometry(.09,.22,5),'#e9c46d',.46+Math.cos(i*1.257)*.25,1.8,.08+Math.sin(i*1.257)*.25,1,1,1,buki);}
  const branch=mesh(new T.CylinderGeometry(.13,.18,2.6,12),'#9a785c',0,.22,.38);branch.rotation.z=Math.PI/2;ball('#a8c782',-1.02,.35,.45,.32,.08,.18).rotation.z=.4;
  let frame=0,waveUntil=0,visible=true,lastFrame=0,slowFrames=0,paused=false;const pointer={x:0,y:0};const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)draw(performance.now());});observer.observe(host);
  function size(){const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera);}const resize=new ResizeObserver(size);resize.observe(host);size();
  function move(e){if(reduced())return;const r=host.getBoundingClientRect();pointer.x=(e.clientX-r.left)/r.width-.5;pointer.y=(e.clientY-r.top)/r.height-.5;if(paused)draw(performance.now());}host.addEventListener('pointermove',move);host.addEventListener('pointerleave',()=>{pointer.x=0;pointer.y=0;});
  function draw(t){cancelAnimationFrame(frame);if(!visible||document.hidden)return;if(lastFrame&&t-lastFrame>65)slowFrames++;lastFrame=t;if(slowFrames>60){paused=true;renderer.setPixelRatio(1);}
   const motion=!reduced()&&!paused;root.rotation.y=motion?Math.sin(t*.00015)*.055+pointer.x*.12:0;buki.position.y=.25+(motion?Math.sin(t*.0018)*.025:0);arm.rotation.z=motion&&t<waveUntil?-.9+Math.sin(t*.017)*.35:0;pupils.forEach(p=>{p.position.x=.7+pointer.x*.065;p.position.y=1.35-pointer.y*.05;});renderer.render(scene,camera);if(motion)frame=requestAnimationFrame(draw);
  }
  const visibility=()=>{if(!document.hidden)draw(performance.now());else cancelAnimationFrame(frame);};document.addEventListener('visibilitychange',visibility);
  sceneAPI={wave(){waveUntil=performance.now()+1700;draw(performance.now());},mood(c){skin.color.set(c);draw(performance.now());}};draw(performance.now());
  dispose=()=>{cancelAnimationFrame(frame);observer.disconnect();resize.disconnect();document.removeEventListener('visibilitychange',visibility);host.removeEventListener('pointermove',move);const geometries=new Set(),materials=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();};
 }
 window.BukiWorlds={worlds,selected,rank};
})();
