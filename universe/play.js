(()=>{
'use strict';
const api=async (path,data,signal)=>{
 const t=await plusToken();if(!t)throw Error(L('Oturum açmalısın.','Sign in first.'));
 const r=await fetch(PLUS_SB+path,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+t,apikey:PLUS_PK,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates'},...(data?{body:JSON.stringify(data)}:{}),signal});
 if(!r.ok){const b=await r.json().catch(()=>({}));throw Error(r.status===429||b.message==='limit'?L('İstek sınırına ulaştın. Biraz sonra dene.','Rate limit reached. Try later.'):b.message==='closed'||b.message==='room'?L('Oda bulunamadı veya dolu.','Room unavailable.'):L('Bağlantı kurulamadı. Tekrar dene.','Could not connect. Retry.'))}
 const s=await r.text();return s?JSON.parse(s):null
};
function panel(title){
 const d=document.createElement('dialog');d.className='uv uv-dialog';d.innerHTML='<button class="uv-close" aria-label="Close">×</button><h2>'+esc(title)+'</h2><div class="uv-inner"></div>';
 document.body.append(d);d.querySelector('button').onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal();return [d,d.lastChild]
}
const venues=['Mia · Café','Theo · Restaurant','Ada · Hotel','Rio · Airport','Kai · Train Station','June · Mall','Ari · Hospital','Emi · University','Jay · Market','Ben · Park','Eva · Cinema','Leo · Music Shop'];
const goals=['Order a drink','Ask about ingredients','Book a room','Find your gate','Change your ticket','Return a shirt','Ask for directions to reception, no medical advice','Join a club','Compare prices','Plan a picnic','Pick a movie','Find a vinyl record'];
function npc(id,level,place){
 const name=place||venues[id],goal=place?'Guide the student through '+place:goals[id],key='buki:npc:'+sessionUser()+':'+level+':'+name;
 const [d,b]=panel(name),ctrl=new AbortController();
 b.innerHTML='<p>'+level+' · '+esc(goal)+'</p><label><input type="checkbox"> '+L('Bu cihazda sohbeti hatırla','Remember on this device')+'</label><div class="uv-chat" aria-live="polite"></div><form><textarea maxlength="850" required placeholder="Hello…"></textarea><div class="uv-row"><button class="uv-main">'+L('Gönder','Send')+'</button><button type="button" data-talk>Mic</button><button type="button" data-read>▶ '+L('Dinle','Play')+'</button><button type="button" data-end>Feedback</button></div></form>';
 const q=s=>b.querySelector(s),log=q('.uv-chat'),input=q('textarea'),remember=q('input'),form=q('form'),mic=q('[data-talk]'),SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 let history=localJSON(key,[]),rec;remember.checked=!!localStorage.getItem(key);
 const save=()=>remember.checked?localStorage.setItem(key,JSON.stringify(history)):localStorage.removeItem(key);
 const show=(status='')=>{log.innerHTML=history.map(x=>'<p class="'+(x.role==='user'?'mine':'theirs')+'">'+esc(x.content)+'</p>').join('')+esc(status);log.scrollTop=log.scrollHeight};
 show();remember.onchange=save;
 mic.hidden=!SR;
 mic.onclick=()=>{if(rec)return;rec=new SR();rec.lang='en-US';rec.onresult=e=>input.value=e.results[0][0].transcript.slice(0,850);rec.onend=()=>{rec=null;mic.textContent='Mic'};rec.onerror=()=>show(L('Mikrofon kullanılamıyor.','Microphone unavailable.'));mic.textContent='●';rec.start()};
 q('[data-read]').hidden=!window.speechSynthesis;
 q('[data-read]').onclick=()=>{const s=history.filter(x=>x.role==='assistant').at(-1)?.content;if(!s)return show('…');speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.lang='en-US';speechSynthesis.speak(u)};
 d.addEventListener('close',()=>{ctrl.abort();rec?.abort();window.speechSynthesis?.cancel()});
 async function send(end){
  const line=input.value.trim();if(!end&&!line||form.ariaBusy==='true')return;
  if(end&&!history.length)return show(L('Önce bir mesaj gönder.','Send a message first.'));
  form.ariaBusy='true';show('buki.AI …');
  const message=end?'Review my English turns briefly: grammar, vocabulary, textual flow only, corrections and a more natural example. Never judge pronunciation.':'English practice. Roleplay as '+name+', a '+['patient','witty','curious','formal'][id%4]+' local. Help me: '+goal+'. Stay in character. One short reply at '+level+' level. My line: '+line;
  try{
   const {answer}=await api('/functions/v1/buki-ai-chat',{message,history,language:'en',level},ctrl.signal);
   if(!end){history.push({role:'user',content:line});if(input.value.trim()===line)input.value=''}
   history.push({role:'assistant',content:answer});history=history.slice(-30);save();show()
  }catch(e){show(e.message)}finally{form.ariaBusy='false'}
 }
 form.onsubmit=e=>{e.preventDefault();send(false)};q('[data-end]').onclick=()=>send(true)
}
function arena(mode,invite){
 const [d,b]=panel('Multiplayer Arena'),ctrl=new AbortController();
 let id=invite,ws,beat,timer,poll,phase='',busy=false,picks=Array(5).fill(null),sent=false,latest,stamp;
 const msg=document.createElement('p');msg.role='status';d.append(msg);
 const stop=()=>{clearInterval(timer);clearInterval(beat);clearTimeout(poll);ws?.close()};
 d.addEventListener('close',()=>{ctrl.abort();stop()});
 const btn=(t,f,p=b)=>{let x=document.createElement('button');x.textContent=t;x.onclick=f;p.append(x);return x};
 async function live(){
  try{
   const token=await plusToken();if(!d.open)return;
   ws=new WebSocket(PLUS_SB.replace('https:','wss:')+'/realtime/v1/websocket?apikey='+encodeURIComponent(PLUS_PK)+'&vsn=1.0.0');
   const emit=(topic,event,payload)=>ws.send(JSON.stringify({topic,event,payload,ref:String(Date.now())}));
   ws.onopen=()=>{emit('realtime:arena-'+id,'phx_join',{access_token:token,config:{postgres_changes:[{event:'UPDATE',schema:'public',table:'buki_arena_signal',filter:'id=eq.'+id}]}});beat=setInterval(()=>{if(ws.readyState===1)emit('phoenix','heartbeat',{})},24000)};
   ws.onmessage=e=>{if(JSON.parse(e.data).event==='postgres_changes')sync('state')};
  }catch{}
 }
 async function sync(cmd){
  if(busy||!d.open)return;busy=true;clearTimeout(poll);
  try{
   const r=await api('/rest/v1/rpc/buki_race',{cmd,room:id||null,mode_name:mode,picks:cmd==='submit'?picks:null},ctrl.signal);
   if(!d.open)return;msg.textContent='';id=r.id;mode=r.mode;latest=r;stamp=performance.now();if(!timer){live();timer=setInterval(draw,180)}
   draw();if(phase!=='end')poll=setTimeout(()=>sync('state'),phase==='play'?4700:1900)
  }catch(e){msg.textContent=e.message+' ';sent=false;btn(L('Tekrar dene','Retry'),()=>sync(cmd),msg)}finally{busy=false}
 }
 function draw(){
  const r=latest,elapsed=r.elapsed===null?null:r.elapsed+(performance.now()-stamp)/1000;
  const p=r.expired||r.elapsed>=60||r.mine!==null&&r.other!==null?'end':elapsed===null?'wait':r.mine!==null?'submitted':!r.questions?'count':'play';
  if(p!==phase){
   phase=p;b.innerHTML='<strong class="uv-clock"></strong>';
   if(p==='wait'){
    const url=new URL(location.pathname,location.origin);url.searchParams.set('arena',id);
    const field=document.createElement('input');field.readOnly=true;field.value=url.href;b.append(field);
    btn(L('Daveti kopyala','Copy invite'),async()=>{field.select();try{await navigator.clipboard.writeText(url.href);msg.textContent='✓'}catch{field.focus();field.select()}});
   }
   if(p==='play'){
    r.questions.forEach((q,i)=>{
     const item=document.createElement('div');item.className='uv-question';item.textContent=(i+1)+'. '+q.text;b.append(item);
     const row=document.createElement('div');row.className='uv-row';item.append(row);
     q.options.forEach(a=>{const x=btn(a,()=>{if(sent)return;picks[i]=a;[...row.children].forEach(y=>y.classList.toggle('uv-main',y===x))},row)})
    });
    btn(L('Bitir','Finish'),()=>{if(!busy){sent=true;sync('submit')}}).className='uv-main'
   }
   if(p==='end'){
    stop();const win=(r.mine||0)>(r.other||0);
    b.innerHTML='<h2 class="'+(win?'uv-win':'')+'">'+(r.expired?L('Davet süresi bitti','Expired'):win?L('Kazandın!','You won!'):(r.mine||0)===(r.other||0)?L('Berabere','Tie'):L('Rakibin kazandı','Opponent wins'))+'</h2>';
    if(!r.expired)b.append(L('Sen','You')+' '+(r.mine??'—')+' / 5　·　'+L('Rakip','Rival')+' '+(r.other??'—')+' / 5');
    btn(L('Yeni rövanş daveti','Invite for rematch'),()=>{d.close();arena(mode)});return
   }
  }
  const clock=b.querySelector('strong');if(!clock)return;
  clock.textContent=p==='wait'?L('Rakip bekleniyor · 10 dk','Waiting · 10 min'):p==='count'?Math.max(0,Math.ceil(-elapsed)):p==='submitted'?L('Cevapların alındı','Submitted')+' · '+r.mine+'/5':Math.max(0,Math.ceil(60-elapsed))+' s';
  if(!busy&&p==='count'&&elapsed>=0)sync('state');
  if(!busy&&p==='play'&&elapsed>57&&!sent){sent=true;sync('submit')}
 }
 if(invite){btn(L('Düelloya katıl · 60 sn','Join race · 60 s'),()=>sync('join'))}
 else{b.textContent=L('Oda açılıyor…','Creating room…');sync('create')}
}
window.UniversePlay={npc,api,panel,arena,venues};
})();
