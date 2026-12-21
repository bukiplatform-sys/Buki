(()=>{
'use strict';
const plans=window.BukiPlans, names={IELTS:'IELTS Academic',TOEFL:'TOEFL iBT',PAE:'Bilkent PAE',Buki:'buki.AI · Speaking'};
const find=s=>app.querySelector(s), old=window.BukiDesign.afterRender;
const button=(id,text,cls='')=>`<button class="${cls}" data-ex="${id}">${text}</button>`;
const on=(id,fn)=>{const el=find('[data-ex="'+id+'"]');if(el)el.onclick=fn};
const home=()=>inCourse?hub():coursePortal();
window.BukiDesign.afterRender=function(){
 old();
 const hero=find('.studio-welcome,.studio-daily');
 if(!hero||find('.exam-entry'))return;
 hero.insertAdjacentHTML('afterend',button('center','<span>🎓</span><b>'+L('Sınav merkezi','Exam centre')+'<small>IELTS Academic　·　TOEFL iBT　·　Bilkent PAE</small></b><strong>↗</strong>','exam-entry'));
 on('center',center);
};
function page(title,body,back=home){
 plusRender('<section class="exam"><header>'+button('back','← '+L('Geri','Back'))+'<small>buki.AI　/　EXAMS</small></header><h1>'+title+'</h1>'+body+'</section>','exams');
 on('back',back);window.scrollTo(0,0);
 const abort=new AbortController();
 pageCleanup=()=>{abort.abort();window.speechSynthesis?.cancel()};
 return abort.signal;
}
const keys=['IELTS','TOEFL','PAE'];
function center(){
 page(L('Sınav merkezi','Exam centre'),'<p>'+L('Hedefini seç. Hazır dinleme kayıtları ve buki.AI alıştırmaları.','Pick your goal. Recorded listening sets and buki.AI practice.')+'</p><div class="ex-grid">'+keys.map((k,i)=>button(k,'<i>'+['🎓','🌐','🏛️'][i]+'</i><b>'+names[k]+'</b><small>'+['Academic · 4 skills','2026 · 4 skills','Stage II · A + B'][i]+'</small><strong>↗</strong>','ex-tile')).join('')+'</div>');
 keys.forEach(k=>on(k,()=>menu(k)));
}
const logKey=k=>'exams:v1:'+sessionUser()+':'+k;
function menu(k){
 const rows=plans[k],skills=[...new Set(rows.map(r=>r[0]))],past=localJSON(logKey(k),[]);
 const notes={IELTS:'Listening → Reading → Writing → Speaking',TOEFL:'2026 · '+L('Sabit soru sayılı prova; adaptif değildir.','Fixed practice form, not adaptive.'),PAE:'A · Reading, Listening, Grammar, Vocabulary<br>B · Writing, Speaking'};
 page(names[k],'<p>'+notes[k]+'</p>'+button('full',L('Süreli tam deneme','Timed mock exam')+'　·　'+rows.reduce((s,r)=>s+r[5],0)+' min →','primary')+
 (k==='PAE'?'<div class="ex-line">'+button('A','A · '+L('Test','Test'))+button('B','B · Writing & Speaking')+'</div>':'')+
 '<h2>'+L('Beceri çalış','Skill practice')+'</h2><div class="ex-grid">'+skills.map(s=>button(s,s+' ↗')).join('')+'</div><p>'+L('Özgün alıştırmalar ve yaklaşık süreler. Sonuçlar resmî sınav puanı değildir. Her yeni AI seti ve her AI değerlendirmesi 1 token. Hazır Listening setleri ücretsiz.','Original practice, approximate timing and unofficial results. Each AI set or AI review costs 1 token. Recorded listening sets are free.')+'</p>'+
 (past.length?'<h2>'+L('Bu cihazdaki sonuçlar','Results on this device')+'</h2>'+past.map(t=>'<p>'+esc(t)+'</p>').join(''):''),center);
 on('full',()=>start(k));
 for(const s of skills)on(s,()=>s==='Listening'?library(k):start(k,s));
 if(k==='PAE')for(const part of ['A','B'])on(part,()=>start(k,part));
}
const audioKey=(exam,row,group)=>exam[0].toLowerCase()+row+group;
function library(k){
 const tracks=[];
 plans[k].forEach(([skill,n,design,kind,groups],row)=>{
  if(skill!=='Listening')return;
  for(let g=0;g<groups;g++){
   const key=audioKey(k,row,g),d=BukiRecordings[key];
   tracks.push(button(key,'<b>▶ '+esc(d.title)+'</b><br><small>'+Math.floor(d.seconds/60)+':'+String(d.seconds%60).padStart(2,'0')+' · '+n+L(' soru',' questions')+'</small>','ex-tile'));
  }
 });
 page(names[k]+' · Listening','<p>'+L('Bir kayıt seç veya tümünü sırayla çöz.','Pick a recording or practise all sets in order.')+'</p>'+button('all',L('Tümünü çöz','Play all')+' · '+tracks.length,'primary')+'<div class="ex-grid">'+tracks.join('')+'</div>',()=>menu(k));
 on('all',()=>start(k,'Listening'));
 find('.ex-grid').querySelectorAll('button').forEach(b=>b.onclick=()=>start(k,'Listening',null,b.dataset.ex));
}
async function api(params,signal){
 const token=await plusToken();
 if(!token)throw Error(L('Tekrar giriş yap.','Please sign in again.'));
 const res=await fetch(PLUS_SB+'/functions/v1/buki-exams',{method:'POST',headers:{Authorization:'Bearer '+token,apikey:PLUS_PK,'Content-Type':'application/json'},body:JSON.stringify({...params,level:inCourse?cefr:preferredCourse(),lang:bukiLang}),signal});
 if(!res.ok){
  const code=(await res.json().catch(()=>({}))).error;
  const reason={
   no_tokens:L('AI tokenın kalmadı. Yöneticiye başvur.','Out of AI tokens. Contact the administrator.'),
   rate:L('Standart kota doldu (3/dk, 30/gün) veya sistem yoğun. Daha sonra tekrar dene.','Standard quota reached or service busy. Retry later.'),
   provider_rate:L('NVIDIA istek sınırına ulaştı. Biraz sonra yeniden dene.','NVIDIA rate limit. Retry shortly.'),
   provider_config:L('NVIDIA anahtarı veya model erişimi kontrol edilmeli. Yöneticiye bildir.','Ask the administrator to check NVIDIA access.'),
   invalid_output:L('Soruların tamamı doğrulanamadı. Aynı bölüm için yeni bir set oluştur.','Set validation failed. Generate again.'),
   provider_down:L('Sınav servisi şu an yanıt vermiyor. Biraz sonra yeniden dene.','Exam service is temporarily unavailable. Retry shortly.'),
   access:L('Buki erişimini kontrol et.','Check your Buki access.')
  };
  throw Error(res.status===401?L('Tekrar giriş yap.','Sign in again.'):reason[code]||L('buki.AI yanıt vermedi. Yeniden dene.','No response. Please retry.'));
 }
 return res.json();
}
const normalize=s=>s.trim().toLowerCase().replace(/[.!?]+$/,'').replace(/\s+/g,' ');
window.speaking=topic=>start('Buki','Speaking',topic);
function start(exam,mode='',topic,selection){
 const list=[],results=[],quick=!!mode&&!['A','B'].includes(mode),solo=exam==='Buki',exit=()=>solo?home():mode==='Listening'?library(exam):menu(exam);
 plans[exam].forEach(([skill,n,design,kind,groups,min],row)=>{
  if(mode&&mode!==skill&&!(exam==='PAE'&&mode===(row<4?'A':'B')))return;
  const recorded=skill==='Listening'||kind==='repeat';
  for(let group=0;group<(quick&&!recorded?1:groups);group++){
   const key=audioKey(exam,row,group);
   if(selection&&selection!==key)continue;
   list.push({recorded,key,params:{exam,row,group,quick},skill,kind,limit:solo?courseConfig().speak:Math.round(min*60/groups)});}
 });
 let pos=0;
 async function next(){
  if(pos===list.length){
   const summary=Object.entries(results.reduce((a,r)=>{const v=a[r.skill]??=[0,0,0];v[0]+=r.right;v[1]+=r.count;v[2]+=r.done;return a},{})).map(([s,[r,c,d]])=>s+' '+(c?r+'/'+c:'')+(d?' · '+d+' '+L('yanıt','responses'):'')).join(' • ');
   try{const key=logKey(exam);localStorage.setItem(key,JSON.stringify([new Date().toLocaleDateString()+' · '+summary,...localJSON(key,[])].slice(0,8)))}catch{}
   page(names[exam],'<h2>'+L('Çalışma tamamlandı','Practice complete')+'</h2><p>'+esc(summary)+'</p>'+button('done',L('Bitir','Finish'),'primary'),exit);on('done',exit);return;
  }
  const step=list[pos],title=names[exam]+(solo?'':' · '+step.skill);
  if(step.recorded){
   const packet=BukiRecordings[step.key];
   show(step,{...packet,items:packet.items.map(item=>item.options?{...item,options:sh(item.options)}:item)},title);
   return;
  }
  const signal=page(title,'<p role="status" class="ex-wait">✦ buki.AI · '+L('Yeni set hazırlanıyor ve cevaplar kontrol ediliyor…','Preparing your set…')+'</p>',exit);
  try{
   const data=solo&&topic?{title:topic[0],items:[{prompt:topic[1]}]}:await api(step.params,signal);
   if(!signal.aborted)show(step,data,title);
  }catch(e){if(signal.aborted)return;find('.ex-wait').textContent=e.message;find('.exam').insertAdjacentHTML('beforeend',button('retry',L('Yeniden dene','Retry')));on('retry',next)}
 }
 function show({params,skill,kind,limit},data,title){
  const speak=['repeat','talk'].includes(kind),open=speak||kind==='write',listen=skill==='Listening'||kind==='repeat';
  const signal=page(title,`<div class="ex-line"><b>${pos+1} / ${list.length} · ${esc(data.title)}</b><time></time></div><progress max="${list.length}" value="${pos+1}"></progress>
  ${listen?'<audio controls preload="metadata" playsinline src="./'+esc(data.file)+'"></audio><small id="voiceStatus" role="status"></small><details '+(quick?'':'hidden')+'>'+'<summary>'+L('Dinleme metni','Transcript')+'</summary><p lang="en">'+esc(data.text)+'</p></details><textarea aria-label="Notes" placeholder="'+L('Notların','Notes')+'"></textarea>':data.text?'<article lang="en">'+esc(data.text)+'</article>':''}
  ${speak?'<p>'+L('Ses tanıma tarayıcının hizmetini kullanabilir. Kaydı dinleyip metni düzelt veya kendin yaz. buki.AI yalnızca metni değerlendirir.','Dictation may use your browser’s service. Check or type your transcript. buki.AI evaluates text only.')+'</p>'+button('prep',L('Hazırlan','Prepare')+' · '+(exam==='IELTS'&&params.row===5?60:30)+' s'):''}
  ${data.items.map((q,i)=>`<section class="ex-q"><h3 lang="en">${i+1}. ${esc(q.prompt)}</h3>
  ${q.options?q.options.map((o,j)=>`<label><input type="radio" name="ans${i}" value="${j}"> ${esc(o)}</label>`).join(''):(speak?button('mic'+i,'● '+L('Kaydet','Record'))+'<div class="record"></div>':'')+`<textarea lang="en" maxlength="10000" rows="${kind==='write'?10:2}" aria-label="Answer ${i+1}" placeholder="${speak?L('Konuşma metni','Transcript'):L('Yanıtın','Your answer')}"></textarea><small></small>`}
  <div role="status" class="ex-result"></div></section>`).join('')}
  ${button('check',open?L('buki.AI ile değerlendir','Review with buki.AI'):L('Kontrol et','Check answers'),'primary')}<div id="exEnd"></div>`,exit);
  let ticking,locked=false,active=null,started=false,prep;
  const clock=find('.exam time'),qs=[...app.querySelectorAll('.ex-q')];
  const stamp=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  function startClock(){
   if(started||locked)return;started=true;clearInterval(prep);
   const end=Date.now()+limit*1000;
   ticking=setInterval(()=>{let t=Math.max(0,Math.ceil((end-Date.now())/1000));clock.textContent=stamp(t);if(!t)finish()},300);
  }
  clock.textContent=stamp(limit);
  on('prep',()=>{if(started||locked)return;clearInterval(prep);let s=exam==='IELTS'&&params.row===5?60:30;
   clock.textContent=stamp(s);prep=setInterval(()=>{clock.textContent=stamp(--s);if(!s)startClock()},1000)});
  if(!quick&&!listen){if(speak&&exam==='IELTS'&&params.row===5){limit=120;find('[data-ex=prep]').click()}else startClock()}
  if(speak&&!quick)find('[data-ex=prep]').hidden=true;
  const player=find('.exam audio');
  if(player){
   player.onplaying=startClock;
   player.onerror=()=>{
    const status=find('#voiceStatus');
    if(signal.aborted||!status)return;
    status.textContent=L('Kayıt yüklenemedi. ','Recording unavailable. ');
    status.insertAdjacentHTML('beforeend',button('reload',L('Tekrar yükle','Reload')));
    on('reload',()=>{status.textContent='';player.load()});
   };
  }
  signal.addEventListener('abort',()=>{clearInterval(ticking);clearInterval(prep);active?.();player?.pause();qs.forEach(q=>{const url=q.querySelector('audio')?.src;if(url)URL.revokeObjectURL(url)})});
  qs.forEach((box,i)=>{
   const area=box.querySelector('textarea');
   if(!area)return;
   area.oninput=()=>{if(speak)startClock();box.querySelector('small').textContent=(area.value.trim().match(/\S+/g)||[]).length+L(' kelime',' words')};
   if(!speak)return;
   const mic=box.querySelector('button'),out=box.querySelector('.record');
   on('mic'+i,async()=>{
    if(active){active();return}
    if(locked)return;
    let rec,stream,sr,chunks=[],ended=false;
    const stop=()=>{ended=true;active=null;try{sr?.abort()}catch{}if(rec?.state==='recording')rec.stop();stream?.getTracks().forEach(t=>t.stop());mic.textContent='● '+L('Kaydet','Record')};
    active=stop;
    try{
     stream=await navigator.mediaDevices.getUserMedia({audio:true});
     if(ended||signal.aborted){stream.getTracks().forEach(t=>t.stop());return}
     rec=new MediaRecorder(stream);
     rec.ondataavailable=e=>chunks.push(e.data);
     rec.onstop=()=>{
      if(signal.aborted)return;
      const prev=out.querySelector('audio');if(prev)URL.revokeObjectURL(prev.src);
      const url=URL.createObjectURL(new Blob(chunks,{type:rec.mimeType}));
      out.innerHTML='<audio controls src="'+url+'"></audio><a download="buki-speaking" href="'+url+'">'+L('Kaydı indir','Download recording')+'</a>';
      if(solo)eventRecord('activity',{type:'speaking',seconds:Math.round((Date.now()-begin)/1000)});
     };
     const begin=Date.now();rec.start();startClock();mic.textContent='■ '+L('Durdur','Stop');
     const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
     if(SR)try{
      sr=new SR();sr.lang='en-US';sr.continuous=true;sr.interimResults=true;
      const prefix=area.value;
      sr.onresult=e=>{if(!ended){area.value=(prefix+' '+Array.from(e.results,r=>r[0].transcript).join(' ')).trim();area.oninput()}};
      sr.onerror=()=>{if(!ended)out.textContent=L('Metni elle gir.','Type your transcript.')};sr.start();
     }catch{}
    }catch{stop();out.textContent=L('Mikrofon açılamadı. Metni yazabilirsin.','Microphone unavailable. Type your transcript.')}
   });
  });
  async function finish(){
   if(locked)return;
   if(solo&&!qs[0].querySelector('textarea').value.trim()){active?.();qs[0].querySelector('.ex-result').textContent=L('Önce konuşma metnini gir.','Enter your transcript first.');clearInterval(ticking);return}
   if(player){player.pause();find('.exam details').hidden=false}
   locked=true;clearInterval(ticking);clearInterval(prep);active?.();
   const score={skill,right:0,count:open?0:qs.length,done:0};results.push(score);
   find('[data-ex=check]').hidden=true;
   const responses=[];
   qs.forEach((box,i)=>{
    const item=data.items[i],out=box.querySelector('.ex-result');
    const answer=item.options?item.options[box.querySelector(':checked')?.value]||'':box.querySelector('textarea').value.trim();
    box.querySelectorAll('input,textarea,button').forEach(el=>el.disabled=true);
    if(!open){
     const ok=normalize(answer)===normalize(item.answer);if(ok)score.right++;
     out.textContent=(ok?'✓ ':'✗ ')+item.answer+' · '+item.why;out.dataset.ok=ok;return;
    }
    if(!answer){out.textContent=L('Boş bırakıldı','Skipped');return}
    score.done++;
    responses.push({index:i+1,prompt:item.prompt,answer});
    out.textContent='✓';
   });
   const end=find('#exEnd');
   end.innerHTML='<h2>'+(open?L('Yanıtlar','Responses')+' · '+score.done:score.right+' / '+score.count)+'</h2>'+button('next',pos+1===list.length?L('Sonuçlar','Results'):L('Sonraki set','Next set'),'primary');
   on('next',()=>{pos++;next()});
   if(solo&&score.done)window.BukiUnitStepComplete?.('speaking');
   if(!responses.length)return;
   const out=document.createElement('div');out.className='ex-result';out.role='status';end.prepend(out);
   const review=async()=>{
    out.textContent='buki.AI …';
    try{
     const prompt=[data.title,...responses.map(r=>r.index+'. '+r.prompt),kind==='repeat'?data.text:''].join('\n').slice(0,12000);
     const answer=responses.map(r=>r.index+'. '+r.answer).join('\n').slice(0,10000);
     const r=await api({...params,action:'review',answer,prompt},signal);
     out.textContent=r.feedback;
    }catch(e){if(signal.aborted)return;out.textContent=e.message;out.insertAdjacentHTML('beforeend',button('again',L('Tekrar dene','Retry')));on('again',review)}
   };
   await review();
  }
  on('check',finish);
 }
 next();
}
})();
