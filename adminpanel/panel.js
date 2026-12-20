(()=>{
'use strict';
if(self!==top){document.body.replaceChildren();return}
const url='https://aqmhjpcsasshttmkdkks.supabase.co',apikey='sb_publishable_J1dfCQXOgwJ46tp2Eo4GfQ_o74caYuQ';
const $=id=>document.getElementById(id),el=(tag,txt,cls)=>{const x=document.createElement(tag);x.textContent=txt??'';if(cls)x.className=cls;return x};
const date=d=>d?new Date(d).toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'}):'—';
const titles={setup:'Panel etkinleştirildi',unlock:'Yönetici girişi',grant:'Anahtarsız erişim ver',revoke:'Anahtarsız izni kaldır',release:'Anahtarı serbest bırak',nick:'Takma adı düzenle',report:'Bildirim durumu',rotate:'Panel parolası yenilendi'};
const states={open:'Açık',reviewed:'İncelendi',resolved:'Çözüldü'};
const errors={denied:'Yönetici erişimi doğrulanamadı.',expired:'Oturum sona erdi.',locked:'Çok fazla deneme. 15 dakika sonra tekrar dene.',invalid:'Panel parolası yanlış.',taken:'Bu takma ad kullanılıyor.',nick:'Takma ad 2–16 karakter olmalı. Silmek için boş bırak.',changed:'Erişim durumu değişti. Listeyi yenile.',missing:'Kayıt artık mevcut değil.'};
let token='',busy=false,data,tab='users',page=0,rows=[],timer,notice,rotate=false,version=0;
function tell(t){clearTimeout(notice);$('notice').hidden=!t;$('notice').textContent=t;notice=setTimeout(()=>$('notice').hidden=true,6000)}
function stage(id){for(const k of ['setup','auth','unlock'])$(k).hidden=id!==k;$('gate').hidden=id==='desk';$('desk').hidden=id!=='desk';$('out').hidden=id==='auth'}
function end(){
 const t=token;token='';version++;data=null;rows=[];clearTimeout(timer);
 document.querySelector('dialog').close();$('edit').reset();$('edit').querySelector('p').textContent='';
 for(const id of ['list','stats','count','num'])$(id).replaceChildren();
 for(const id of ['auth','unlock','setup'])$(id).reset();
 $('search').value='';rotate=false;stage('auth');
 if(t)fetch(url+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey,Authorization:'Bearer '+t},keepalive:true}).catch(()=>{})
}
window.addEventListener('pagehide',end);$('out').onclick=end;
async function request(path,body){
 const session=version;
 const res=await fetch(url+path,{method:'POST',cache:'no-store',headers:{apikey,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(18000)});
 const r=await res.json();if(session!==version)throw Error('Oturum kapandı.');
 if(!res.ok){if(res.status===401)end();throw Error(res.status===429?'Biraz sonra tekrar dene.':path.includes('/auth/')?'E-posta veya Buki şifresi doğrulanamadı.':'İşlem tamamlanamadı. Listeyi yenile.')}
 if(r.error){if(['denied','expired','locked'].includes(r.error))end();throw Error(errors[r.error]||'İşlem yapılamadı.')}
 return r
}
const call=(op,args={})=>request('/rest/v1/rpc/buki_control_panel',{op,...args});
async function act(fn){
 if(busy)return;busy=true;tell('');document.body.setAttribute('aria-busy','true');
 try{await fn()}catch(e){tell(e instanceof TypeError||e.name==='TimeoutError'?'Bağlantı kesildi. Tekrar dene.':e.message)}
 finally{busy=false;document.body.removeAttribute('aria-busy')}
}
function generate(change){
 rotate=change;$('generated').value=Array.from(crypto.getRandomValues(new Uint8Array(20)),x=>x.toString(16).padStart(2,'0')).join('');
 stage('setup');$('gate').querySelector('h1').textContent=change?'Parolayı yenile':'Panel parolan';
}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('generated').value);tell('Kopyalandı.')}catch{$('generated').select();tell('Seçili parolayı kopyala.')}};
$('auth').onsubmit=e=>{e.preventDefault();act(async()=>{
 const a=new FormData($('auth'));$('auth').reset();
 const r=await request('/auth/v1/token?grant_type=password',{email:a.get('email').trim(),password:a.get('password')});
 token=r.access_token;timer=setTimeout(()=>{end();tell(errors.expired)},25*60*1000);
 const check=await call('check');
 if(check.setup)generate(false);else{stage('unlock');$('gate').querySelector('h1').textContent='Yönetici girişi';$('unlock').elements.pass.focus()}
})};
for(const k of ['setup','unlock'])$(k).onsubmit=e=>{e.preventDefault();act(async()=>{
 const field=k==='setup'?$('generated'):$('unlock').elements.pass;
 const result=await call(rotate?'rotate':k,{secret:field.value.trim()});
 field.value='';rotate=false;data=result;stage('desk');switchTo('users')
})};
$('rotate').onclick=()=>{if(confirm('Yeni parolayı kaydedip etkinleştirdiğinde eski panel parolası geçersiz olacak. Devam edilsin mi?'))generate(true)};
function optionList(input,values){input.replaceChildren(...Object.entries(values).map(([k,t])=>new Option(t,k)))}
function switchTo(k){
 tab=k;page=0;$('search').value='';
 document.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.tab===tab));
 $('search').placeholder=tab==='users'?'E-posta, takma ad veya anahtar ara':'Metin içinde ara';
 $('csv').hidden=tab!=='users';$('filter').hidden=tab==='history';
 optionList($('filter'),tab==='users'?{all:'Tüm hesaplar',direct:'Anahtarsız',key:'Anahtarlı',none:'Erişim yok'}:{all:'Tüm durumlar',...states});draw()
}
for(const x of document.querySelectorAll('[data-tab]'))x.onclick=()=>switchTo(x.dataset.tab);
const kind=u=>u.direct?'direct':u.key?'key':'none';
const kinds={key:'Anahtarlı',direct:'Anahtarsız',none:'Erişim yok'};
function button(t,fn,cls){const x=el('button',t,cls);x.onclick=fn;return x}
function edit(op,u){
 const d=document.querySelector('dialog'),nick=$('newNick');nick.hidden=op!=='nick';nick.value=u.nick||'';
 d.querySelector('h2').textContent=titles[op];
 d.querySelector('p').textContent=u.email+' · '+({grant:'Bu hesap anahtar girmeden Buki’yi kullanabilecek.',revoke:'Bu hesap yeniden anahtar girmek zorunda kalacak. İlerleme korunur.',release:'Bu anahtar başka bir kullanıcıya açılacak. İlerleme korunur.',nick:'Silmek için boş bırak.'})[op];
 $('edit').onsubmit=e=>{e.preventDefault();d.close();mutate(op,u.id,op==='nick'?nick.value:op==='release'?u.key:null)};
 $('cancel').onclick=()=>d.close();d.showModal()
}
function mutate(op,target_id,val){
 act(async()=>{try{data=await call(op,{target_id,val});tell('Kaydedildi.')}finally{if(data)draw()}})
}
const BGc=['#fff2b3','#d9f6f2','#ffe4c0','#ffe0e8','#e0f0ff','#efe3ff','#fff7c2','#e2f8e2','#ffe3d9','#e4e8ff','#f4e7ff','#dcf8ea'];
const CC=['#a8d65c','#5fd0c5','#ffb347','#ff8fa3','#6fb1ff','#b98cf0','#ffd54a','#6fd86f','#ff7a59','#8a98ff','#d58cf0','#4fd69a'];
const HAT=['',
'<rect x="22" y="4" width="20" height="17" rx="2" fill="#222"/><rect x="15" y="19" width="34" height="5" rx="2.5" fill="#222"/><rect x="22" y="14" width="20" height="3.5" fill="#e5484d"/>',
'<path d="M32 1L43 23H21Z" fill="#ff5fa2"/><circle cx="32" cy="3" r="3.2" fill="#ffd54a"/><path d="M26 16h12" stroke="#fff" stroke-width="2.4"/>',
'<path d="M19 25L21 9L28 17L32 6L36 17L43 9L45 25Z" fill="#ffc533" stroke="#c79000" stroke-width="1.6" stroke-linejoin="round"/><circle cx="32" cy="19" r="2.2" fill="#e5484d"/>',
'<path d="M17 25Q17 5 32 5Q47 5 47 25Z" fill="#4c8dff"/><rect x="16" y="21" width="32" height="6" rx="3" fill="#2f63c9"/><circle cx="32" cy="4" r="3.6" fill="#fff"/>',
'<path d="M19 25Q19 7 34 7Q47 7 47 25Z" fill="#e5484d"/><path d="M40 22H59Q59 28 46 27Z" fill="#b8282d"/>',
'<path d="M32-1L45 25H19Z" fill="#6d4cc2"/><rect x="13" y="23" width="38" height="4.5" rx="2.2" fill="#4b3394"/><circle cx="32" cy="14" r="2.2" fill="#ffd54a"/>',
'<circle cx="23" cy="13" r="7" fill="#fff"/><circle cx="32" cy="9" r="8" fill="#fff"/><circle cx="41" cy="13" r="7" fill="#fff"/><rect x="22" y="15" width="20" height="9" fill="#fff" stroke="#ddd"/>',
'<ellipse cx="32" cy="23" rx="29" ry="5" fill="#a56a2a"/><path d="M21 23Q21 7 32 7Q43 7 43 23Z" fill="#b87a35"/><rect x="21" y="18" width="22" height="3.5" fill="#6b3f12"/>',
'<path d="M32 5L58 16L32 27L6 16Z" fill="#222"/><rect x="21" y="21" width="22" height="7" fill="#333"/><path d="M52 17V31" stroke="#ffc533" stroke-width="2"/><circle cx="52" cy="32" r="2.4" fill="#ffc533"/>',
'<path d="M17 26Q32 4 47 26Z" fill="#111"/><circle cx="32" cy="17" r="3.2" fill="#fff"/><path d="M28 22h8" stroke="#fff" stroke-width="1.6"/>',
'<path d="M18 26Q19 6 40 8Q46 10 47 26Z" fill="#e5484d"/><rect x="15" y="23" width="34" height="6.5" rx="3.2" fill="#fff"/><circle cx="43" cy="8" r="4.2" fill="#fff"/>'];
function av(i,sz){i=(((+i||0)%12)+12)%12;sz=sz||48;
 return '<svg viewBox="0 0 64 64" width="'+sz+'" height="'+sz+'" style="display:block;border-radius:50%;flex:none"><circle cx="32" cy="32" r="32" fill="'+BGc[i]+'"/><ellipse class="b" cx="32" cy="40" rx="23" ry="19" fill="'+CC[i]+'"/><circle cx="19" cy="46" r="3.2" fill="#fff" opacity=".3"/><circle cx="27" cy="52" r="2.2" fill="#fff" opacity=".3"/><circle cx="41" cy="31" r="9" fill="#fff"/><circle cx="43.5" cy="31.5" r="4.5" fill="#2b2b2b"/><circle cx="45" cy="29.8" r="1.6" fill="#fff"/><path d="M31 50q9 7 18 -1" stroke="#2b2b2b" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="26" cy="43" r="3.2" fill="#ff8fa3" opacity=".6"/>'+HAT[i]+'</svg>'}

function user(u){
 const box=el('article'),head=el('div','','who'),title=el('div'),meta=el('div','','meta'),actions=el('div','','actions');
 title.append(el('b',u.nick||'Takma ad yok'),el('p',u.email));
 const portrait=el('span','','avatar');portrait.innerHTML=av(Number(u.av)||0,44);head.append(portrait,title,el('span',kinds[kind(u)],'pill '+(u.direct?'direct':u.key?'good':'')));
 meta.append(el('small',u.points+' XP'),el('small',u.verified?'Doğrulandı':'Onay bekliyor'),el('small','Kayıt: '+date(u.created)),el('small','Son giriş: '+date(u.last)));
 if(u.key)meta.append(el('small',u.key));if(u.claimed)meta.append(el('small','Erişim: '+date(u.claimed)));
 const op=u.direct?'revoke':u.key?'release':'grant';
 actions.append(button(titles.nick,()=>edit('nick',u)),button(titles[op],()=>edit(op,u),op==='grant'?'primary':'warn'));
 box.append(head,meta,actions);return box
}
function report(r){
 const box=el('article'),s=el('select'),line=el('div','','line');s.setAttribute('aria-label','Bildirim durumu');optionList(s,states);s.value=r.status;s.onchange=()=>mutate('report',r.id,s.value);
 line.append(el('b',r.cefr+' · '+r.reason),el('small',date(r.created_at)));
 box.append(line,el('small',(r.nick||'İsimsiz')+' · '+r.item),el('p',r.prompt,'report'),el('b','Beklenen: '+r.expected),el('p',r.message,'report'),s);return box
}
function record(r){
 const box=el('article');box.append(el('small',date(r.happened)),el('p',titles[r.action]+(r.email?' · '+r.email:'')+(r.detail?' · '+(states[r.detail]||r.detail):''),'report'));return box
}
function draw(){
 if(!data)return;
 const {users,total,used,reports}=data;
 $('stats').replaceChildren(...[['Kullanıcı',users.length],['Kullanılan anahtar',used+' / '+total],['Anahtarsız erişim',users.filter(u=>u.direct).length],['Açık · son 200',reports.filter(r=>r.status==='open').length]].map(([t,n])=>{const x=el('section');x.append(el('small',t),el('strong',n));return x}));
 const search=$('search').value.toLowerCase().trim(),filter=$('filter').value;
 rows=data[tab].filter(x=>(filter==='all'||(tab==='users'?kind(x):x.status)===filter)&&Object.values(x).join(' ').toLowerCase().includes(search));
 const max=Math.max(1,Math.ceil(rows.length/15));page=Math.min(page,max-1);
 $('count').textContent=rows.length+' kayıt'+(tab==='history'?' · son 100 işlem':tab==='reports'?' · son 200 bildirim':'');
 $('num').textContent=(page+1)+' / '+max;$('prev').disabled=!page;$('next').disabled=page+1>=max;
 $('list').replaceChildren(...rows.slice(page*15,page*15+15).map(({users:user,reports:report,history:record})[tab]));
 if(!rows.length)$('list').append(el('article','Kayıt bulunamadı.'))
}
$('prev').onclick=()=>{page--;draw()};$('next').onclick=()=>{page++;draw()};
$('search').oninput=$('filter').onchange=()=>{page=0;draw()};
$('reload').onclick=()=>act(async()=>{data=await call('list');draw();tell('Güncellendi.')});
$('csv').onclick=()=>{
 if(tab!=='users'||!rows.length)return;
 const clean=v=>{let s=String(v??'');if(/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 const csv=[['E-posta','Anahtar','Kayıt','Son giriş','Takma ad','XP','İzin'],...rows.map(u=>[u.email,u.key,date(u.created),date(u.last),u.nick,u.points,kinds[kind(u)]])].map(row=>row.map(clean).join(',')).join('\r\n');
 const a=el('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='buki-hesaplar.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
};
})();
