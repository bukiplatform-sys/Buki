(()=>{
'use strict';
const names=['Grammar Kingdom','Vocabulary Forest','Speaking City','Listening Ocean','Reading Mountains','Writing Island','Exam Academy','Adventure World','buki.AI Headquarters','Multiplayer Arena','Achievement Museum'];
const colors=[0x69c6ff,0x8cff43,0xff8f82,0x00d9ff,0xc4d9ff,0xba9cff,0xffcc70,0xff9543,0x32fff2,0xa582ff,0xffda63];
const stages=['Baby','Explorer','Cosmic','Master','Legendary','Galactic'],skins=[0x8cff43,0x38dd98,0x4dcfff,0xffbd48,0xd397ff,0x56fff0];
const {npc,arena,panel,api,venues}=UniversePlay;
const settings='/rest/v1/buki_universe_profiles';
let cleanup=()=>{},owner='',prefs={},pending,ac,bg,first=true,invite=new URLSearchParams(location.search).get('arena');
const cache=u=>'universe:v1:'+u;
function save(change){
 Object.assign(prefs,change,{updated:Date.now()});
 try{localStorage.setItem(cache(owner),JSON.stringify(prefs))}catch{}
 clearTimeout(pending);const uid=owner;
 if(owner!=='guest')pending=setTimeout(async()=>{if(uid!==sessionUser()||uid!==owner)return;try{await api(settings,{owner:uid,prefs})}catch{document.querySelector('[data-uv-sync]')?.removeAttribute('hidden')}},750)
}
function loadPrefs(){
 const uid=sessionUser();if(owner===uid)return;
 owner=uid;prefs=localJSON(cache(uid),{});
 if(uid!=='guest')api(settings+'?select=prefs').then(([row])=>{
  if(owner===uid&&row?.prefs?.updated>(prefs.updated||0)){prefs=row.prefs;localStorage.setItem(cache(uid),JSON.stringify(prefs));if(app.querySelector('.uv-mainpage'))mount()}
 }).catch(()=>{})
}
function sound(i){
 if(!window.AudioContext||!prefs.fx&&!prefs.music&&!prefs.amb)return;
 ac??=new AudioContext();ac.resume().catch(()=>{});
 function tone(freq,duration,vol,delay=0){
  const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay;o.frequency.value=freq;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.04);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.connect(g).connect(ac.destination);o.start(t);o.stop(t+duration);
 }
 if(prefs.fx)tone(i<0?520:720,.19,.05);
 if(i<0)return;
 bg?.abort();bg=new AbortController();
 if([2,3,6,8].includes(i))return;
 const chord=()=>{
  if(document.hidden||document.querySelector('dialog[open],#worldChat'))return;
  const f=[146,220,174,84,130,164,196,110,246,123,185][i];
  if(prefs.music)[1,1.5,2,2.5].forEach((n,k)=>tone(f*n,2,.012,k*.56));
  if(prefs.amb){tone(f*.5,3.2,.023);if(i===1){tone(1260,.31,.009);tone(1590,.23,.01,.14)}}
 };
 chord();const t=setInterval(chord,4000);bg.signal.addEventListener('abort',()=>clearInterval(t))
}
function options(){
 const [d,b]=panel(L('Evren ayarları','Universe settings'));
 for(const [k,title,values] of [
 ['quality',L('Grafik','Graphics'),['Auto','Low','Medium','High','Ultra','2D']],
 ['weather',L('Atmosfer','Atmosphere'),['Orbit','Summer','Winter','New Year','Rain','Mist']],
 ['coat',L('Kostüm','Suit'),['Indigo','Lime','Coral','Gold']],
 ['hair',L('Saç','Hair'),['Off','Blue','Pink','Black']],
 ['hat',L('Şapka','Cap')],['fast',L('Hızlı geçiş','Quick navigation')],['music',L('Müzik','Music')],['amb',L('Ortam sesi','Ambience')],['fx',L('Efekt sesi','Effects')]]){
  const label=document.createElement('label');label.textContent=title;
  const el=document.createElement(values?'select':'input');
  if(values){values.forEach(v=>el.add(new Option(v,v)));if(values.includes(prefs[k]))el.value=prefs[k]}
  else{el.type='checkbox';el.checked=!!prefs[k]}
  el.onchange=()=>save({[k]:values?el.value:el.checked});label.append(el);b.append(label)
 }
 d.addEventListener('close',()=>{if(app.querySelector('.uv-mainpage'))mount()})
}
function mount(){
 cleanup();cleanup=()=>{};document.querySelector('.uv-toggle')?.remove();
 if(document.getElementById('gate'))return;
 loadPrefs();
 const parent=app.querySelector('.studio-portal,.studio-home');
 document.body.classList.toggle('uv-theme',!prefs.classic);
 document.body.dataset.climate=prefs.weather||'Orbit';
 document.documentElement.toggleAttribute('data-winter',prefs.weather==='New Year');
 document.querySelector('#uv-chat-key')?.remove();
 if(!parent){
  if(!prefs.classic&&!app.querySelector('.exam')&&!document.querySelector('#worldAssistant')){
   const ai=document.createElement('button');ai.id='uv-chat-key';ai.textContent='buki.AI';ai.onclick=()=>BukiWorlds.chat();document.body.append(ai)
  }
  return
 }
 if(prefs.classic){
  const x=document.createElement('button');x.className='uv-toggle';x.textContent='✦ Buki Universe';parent.prepend(x);x.onclick=()=>{save({classic:false});mount()};return
 }
 const level=inCourse?cefr:preferredCourse(),events=courseEvents(level),state=BukiCore.derive(events),rank=BukiLevels.rank(BK.xp()),stage=Math.min(5,Math.floor((rank.level-1)/2)),now=Date.now();
 let streak=0;for(let i=state.days[BukiCore.day(now)]?0:1;state.days[BukiCore.day(now-i*86400000)];i++)streak++;
 const today=(state.days[BukiCore.day(now)]||[]).filter(e=>e.kind==='answer').length,goal=Number(prefs.goal)||10;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.matches('[data-motion=off]'),fast=reduced||prefs.fast;
 const intro=first&&!fast&&prefs.quality!=='2D'&&!sessionStorage.getItem('uvOpened');
 const oldStage=localStorage.getItem('uv-stage:'+owner),evolved=oldStage!==null&&stage>Number(oldStage);
 const root=document.createElement('section');root.className='uv uv-mainpage';
 const num=n=>String(n+1).padStart(2,'0');
 const actions=[],button=(label,fn,cls='')=>'<button type="button" class="'+cls+'" data-act="'+(actions.push(fn)-1)+'">'+label+'</button>';
 let scene,walking=false,current=Number.isInteger(prefs.last)&&names[prefs.last]?prefs.last:0,items=[],near=-1,over,timeout;
 const q=s=>root.querySelector(s);
 const go=fn=>{if(!inCourse)openCourse(level,false);fn()};
 const classic=()=>{save({classic:true});mount()};
 root.innerHTML='<div class="uv-bar"><b>✦　buki.AI</b><span data-nick></span><div class="uv-row">'+button(L('Sade görünüm','Classic'),classic)+button('⚙ '+L('Ayarlar','Settings'),options)+'</div></div>'+
 '<div class="uv-deck"><div class="uv-orbit"><div class="uv-stage"><div class="uv-tags"></div></div><div class="uv-nav">'+button('−',()=>scene?.zoom(1))+button('+',()=>scene?.zoom(-1))+'</div><div class="uv-controls"><div class="uv-stick"><i></i></div>'+button('↑',()=>scene?.jump())+button('E',()=>{if(near>=0)run(near)},'uv-use')+button('×',exit)+'</div></div>'+
 '<div class="uv-copy"><div class="uv-eyebrow">01　/　11　　•　　'+level+'</div><h1>Buki<br><em>Universe</em></h1><p>A whole universe to learn.</p><div class="uv-row">'+button(L('Derse devam et','Continue')+'　→',()=>parent.querySelector(".studio-welcome button,.studio-daily button").click(),'uv-main')+button('buki.AI',()=>BukiWorlds.chat())+'</div></div></div>'+
 '<div class="uv-stats">'+button(level+' · '+L('Seviye değiştir','Change level'),()=>{const [d,b]=panel('English');BukiLevels.levels.forEach(l=>{let x=document.createElement('button');x.textContent=l;b.append(x);x.onclick=()=>{d.close();openCourse(l)}})})+
 button('Lv. '+rank.level+'　·　'+rank.xp+' XP <progress max="100" value="'+rank.percent+'"></progress>',()=>go(rewardRoom))+
 button(L('Bugün ','Today ')+today+' / '+goal+' · '+streak+L(' gün seri',' day streak'),()=>go(dailyPlan))+
 button(stages[stage]+' Buki　↗',()=>choose(10))+'</div>'+
 '<div class="uv-index" aria-label="Regions">'+names.map((name,i)=>button('<i style="color:#'+colors[i].toString(16).padStart(6,'0')+'">'+num(i)+'</i>'+name,()=>choose(i),'uv-tab')).join('')+'</div>'+
 '<div class="uv-region"><div class="uv-bar"><h2></h2><div class="uv-row">'+button(L('Rehber','Guide'),()=>npc(current,level,'Nova · '+names[current]))+button(L('3D keşfet','Explore 3D')+' ↗',walk,'uv-walk')+'</div></div><div class="uv-list"></div><small data-uv-sync hidden>'+L('Ayarlar yalnızca bu cihazda kaydedildi.','Settings saved locally only.')+'</small></div>';
 parent.prepend(root);
 if(owner!=='guest')BK.refresh?.().then(j=>{if(j?.me?.nick)q('[data-nick]').textContent=j.me.nick}).catch(()=>{});
 root.onclick=e=>{const x=e.target.closest('[data-act]');if(x){sound(-1);actions[x.dataset.act]()}}
 const fixed=actions.length;
 function tasks(i){
  const exams=['IELTS','TOEFL','PAE'],adv=BukiAdventures;
  const visits=Object.keys(prefs.visits?.[level]||{}).length;
  const date=e=>e?new Date(e.at).toLocaleDateString():'';
  const goalDialog=()=>{const [d,b]=panel(L('Günlük soru hedefi','Daily questions'));for(let n of [5,10,15,20,30]){const x=document.createElement('button');x.textContent=n;b.append(x);x.onclick=()=>{save({goal:n});d.close();mount()}}};
  return [
   [['Grammar',gr],...COURSE_BANKS[level].grammar.map((g,j)=>[(state.topics['grammar:'+j]?.some(x=>x.ok)?'✓ ':'')+g.n,()=>gt(j)])],
   [['Vocabulary',home],['Collocations',reviewHome],[L('Koleksiyon','Collection'),savedWords],[L('Tekrar','Review'),retentionHome],['Units',unitHome]],
   [['Speaking · buki.AI',()=>speaking()],...venues.map((name,j)=>[name,()=>npc(j,level)])],
   [...exams.map(k=>[k+' · Audio',()=>BukiExams.library(k)]),[L('Dikte','Dictation'),()=>listening()]],
   [['Reading',rd],['buki.AI · Reading',()=>BukiAILearning.reading()],['Story',()=>storyStart()]],
   [['Writing · buki.AI',()=>writingNotebook()],[L('Günlük hedef','Daily goal'),goalDialog],...state.essaysList.slice(0,8).map(e=>[String(e.topic).slice(0,60),()=>writingNotebook(e.id)])],
   [...exams.map(k=>[k+' Academy',()=>BukiExams.menu(k)]),[level+' Mock',mockHome]],
   [['Detective',adv.detective],['Escape Room',adv.escapeRoom],['Town',adv.town],['Story',()=>storyStart()],['Puzzle',()=>sentenceGame()]],
   [['buki.AI',()=>BukiWorlds.chat()],[L('Hafıza','Memory'),()=>BukiWorlds.memory()]],
   [['Grammar · 60s',()=>arena('grammar')],['Vocabulary · 60s',()=>arena('words')],['Quick Mix · 60s',()=>arena('mix')],[L('Arkadaşına meydan oku','Challenge'),adv.duelHome],['Leaderboard',weeklyLeaderboard],['Arena · '+L('Ödüllerim','Rewards'),async()=>{const [,b]=panel('Arena');try{const rows=await api('/rest/v1/buki_arena_rewards?select=day,problem&order=earned.desc&limit=100');b.textContent=L('Son 100 soruda kazanılan puan: ','Recent points: ')+rows.length;rows.forEach(r=>{const p=document.createElement('p');p.textContent=r.day+' · '+r.problem;b.append(p)})}catch(e){b.textContent=e.message}}]],
   [[Math.round(100*visits/11)+'% · '+L('Keşif','Exploration'),dashboard],[state.known.size+' · Vocabulary',home],[state.essaysList.length+' · Essays',()=>writingNotebook()],['XP · '+stages[stage],rewardRoom],['Buki',bukiGrowth],['Leaderboard',()=>BK.board()],['Weekly',weeklyReport],['Exams',()=>BukiExams.center()],...['grammar','reading','listening','vocab','collocation'].flatMap(k=>{const e=state.answers.find(e=>e.payload.ok&&e.payload.topic.startsWith(k));return e?[[k+' · '+date(e),dashboard]]:[]})]
  ][i]
 }
 function run(j){if(walking)exit();go(items[j][1])}
 function exit(){walking=false;scene?.enter(-1,[]);root.classList.remove('uv-walking');q('.uv-tags').replaceChildren();near=-1}
 function walk(){
  if(!scene)return;walking=true;q(".uv-tags").replaceChildren();root.classList.add('uv-walking');q('.uv-use').disabled=true;q('.uv-use').textContent='E';
  scene.enter(current,items);q('.uv-orbit').scrollIntoView({block:'center'})
 }
 function choose(i,initial=false){
  if(walking)exit();current=i;
  if(!initial){
   save({last:i,visits:{...prefs.visits,[level]:{...prefs.visits?.[level],[i]:now}}});sound(i);
   if(!fast){const gate=document.createElement('div');gate.className='uv-gate';q('.uv-orbit').append(gate);setTimeout(()=>gate.remove(),850)}
  }
  scene?.focus(i);
  q('.uv-eyebrow').textContent=num(i)+'　/　11　　•　　'+level;
  root.style.setProperty('--accent','#'+colors[i].toString(16).padStart(6,'0'));
  root.querySelectorAll('.uv-tab').forEach((x,j)=>x.setAttribute('aria-pressed',i===j));
  q('h2').textContent=names[i];actions.length=fixed;items=tasks(i);
  q('.uv-list').innerHTML=items.map(([n],j)=>button(esc(n)+'　↗',()=>run(j))).join('');
  if(!initial&&matchMedia('(max-width:740px)').matches)q('.uv-region').scrollIntoView({block:'nearest',behavior:fast?'instant':'smooth'})
 }
 choose(current,true);
 q('.uv-walk').hidden=true;q('.uv-nav').hidden=true;
 const host=q('.uv-stage');
 const config={intro,stage,fast,colors,choose,exit,interact:run,quality:prefs.quality||'Auto',skin:skins[stage],coat:({Lime:0x8cff43,Coral:0xff6d79,Gold:0xffcc55})[prefs.coat]||0x635adc,hair:({Blue:0x2979ff,Pink:0xff7dcc,Black:0x111124})[prefs.hair],hat:prefs.hat,
 near(n){near=n;const use=q('.uv-use');use.disabled=n<0;use.textContent=n<0?'E':'E · '+items[n][0]},
 labels(list){
  const tags=q('.uv-tags');while(tags.children.length>list.length)tags.lastChild.remove();
  list.forEach(({x,y,i},j)=>{let el=tags.children[j];if(!el){el=document.createElement('button');tags.append(el)}
   const marker=(walking?'go':'region')+i;
   if(el.dataset.id!==marker){el.dataset.id=marker;el.textContent=walking?items[i][0]:names[i];el.onclick=walking?()=>run(i):()=>choose(i)}
   el.style.left=(50+50*x)+'%';el.style.top=(50-50*y)+'%'
  })
 }};
 const stick=q('.uv-stick');
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stick.onpointermove=e=>{const r=stick.getBoundingClientRect();scene.stick.set((e.clientX-r.left-r.width/2)/34,0,(e.clientY-r.top-r.height/2)/34).clampLength(0,1);stick.firstChild.style.transform='translate('+scene.stick.x*24+'px,'+scene.stick.z*24+'px)'};stick.onpointermove(e)};
 stick.onlostpointercapture=()=>{stick.onpointermove=null;scene?.stick.set(0,0,0);stick.firstChild.style.transform=''};
 const skip=()=>{over?.remove();scene?.skip();root.classList.remove('uv-intro')};
 if(prefs.quality!=='2D')import('./scene.mjs').then(({build})=>{
  if(!root.isConnected)return;
  scene=build(host,config);host.classList.add('ready');scene.focus(current);q('.uv-walk').hidden=false;q('.uv-nav').hidden=false;
  if(intro||evolved&&!fast){
   first=false;sessionStorage.setItem('uvOpened','1');root.classList.add('uv-intro');
   over=document.createElement('div');over.className='uv-logo';over.innerHTML='<strong>buki.AI</strong><span>'+(evolved?stages[stage]+' Buki':'Buki Universe')+'</span><button>'+L('Atla','Skip')+' →</button>';q('.uv-deck').append(over);over.querySelector('button').onclick=skip;timeout=setTimeout(skip,4800)
  }
  if(stage!==prefs.stage)localStorage.setItem('uv-stage:'+owner,String(stage))
 }).catch(()=>{host.querySelector('canvas')?.remove();host.classList.remove('ready')});
 cleanup=()=>{clearTimeout(timeout);bg?.abort();scene?.destroy();root.remove()};
}
let flash;
const previousSay=say;
say=function(m,c){
 previousSay(m,c);
 if(c===BAD||GOOD.includes(c)){
  const bad=c===BAD;
  document.body.dataset.uvAnswer=bad?'wrong':'right';clearTimeout(flash);
  flash=setTimeout(()=>{delete document.body.dataset.uvAnswer;if(bad&&document.documentElement.style.getPropertyValue('--cham')===BAD)previousSay(L('Bir daha deneyelim!','Let’s try again!'))},1700)
 }
};
const before=BukiDesign.afterRender;
BukiDesign.afterRender=function(){cleanup();before();try{mount()}catch(e){cleanup();console.error('Universe',e)}};
function ready(){
 mount();
 if(invite&&/^[0-9a-f-]{36}$/i.test(invite)&&!document.querySelector('#gate')){
  arena('mix',invite);invite=null;const u=new URL(location.href);u.searchParams.delete('arena');history.replaceState(null,'',u)
 }
}
document.addEventListener('buki:ready',ready);
ready();
})();
