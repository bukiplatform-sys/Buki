(()=>{
'use strict';
if(self!==top){document.body.replaceChildren();return}
const url='https://aqmhjpcsasshttmkdkks.supabase.co',apikey='sb_publishable_J1dfCQXOgwJ46tp2Eo4GfQ_o74caYuQ';
const $=id=>document.getElementById(id),el=(tag,txt,cls)=>{const x=document.createElement(tag);x.textContent=txt??'';if(cls)x.className=cls;return x};
const date=d=>d?new Date(d).toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'}):'—';
const titles={plan_settings:'Paket ayarları',membership:'Üyelik değişikliği',tokens:'AI token değişikliği',xp:'XP değişikliği',undo:'XP geri alındı',note:'Yönetici notu güncellendi',avatar:'Avatar değişti',prepare:'Yeni ön izin',cancel:'Ön izin iptali',activated:'Ön izin kullanıldı',mint:'Anahtar üretildi',retire:'Anahtar iptali',setup:'Panel etkinleştirildi',unlock:'Yönetici girişi',grant:'Anahtarsız erişim ver',revoke:'Anahtarsız izni kaldır',release:'Anahtarı serbest bırak',nick:'Takma adı düzenle',report:'Bildirim durumu',rotate:'Panel parolası yenilendi'};
const states={open:'Açık',reviewed:'İncelendi',resolved:'Çözüldü'};
const errors={running:'AI isteği sürüyor. Bittiğinde listeyi yenile.',existing:'Kullanıcı zaten kayıtlı. Hesaplar bölümünden erişim verebilirsin.',pending:'Bu adres ön izin listesinde.',invalid_value:'Girilen değeri kontrol et.',denied:'Yönetici erişimi doğrulanamadı.',expired:'Oturum sona erdi.',locked:'Çok fazla deneme. 15 dakika sonra tekrar dene.',invalid:'Panel parolası yanlış.',taken:'Bu takma ad kullanılıyor.',nick:'Takma ad 2–16 karakter olmalı. Silmek için boş bırak.',changed:'Kayıt değişti veya işlem artık geri alınamıyor. Listeyi yenile.',missing:'Kayıt artık mevcut değil.'};
let token='',busy=false,data,tab='users',page=0,rows=[],timer,notice,rotate=false,version=0;
function tell(t){clearTimeout(notice);$('notice').hidden=!t;$('notice').textContent=t;notice=setTimeout(()=>$('notice').hidden=true,6000)}
function stage(id){for(const k of ['setup','auth','unlock'])$(k).hidden=id!==k;$('gate').hidden=id==='desk';$('desk').hidden=id!=='desk';$('out').hidden=id==='auth'}
function end(){
 const t=token;token='';version++;data=null;rows=[];clearTimeout(timer);
 $('command').close();$('inputs').replaceChildren();$('command').querySelector('p').textContent='';document.querySelector('dialog').close();$('edit').reset();$('edit').querySelector('p').textContent='';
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
 $('csv').hidden=tab!=='users';$('filter').hidden=!['users','reports'].includes(tab);$('order').hidden=tab!=='users';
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

const level=x=>Math.floor((1+Math.sqrt(1+x/12.5))/2);
const score=x=>x.toLocaleString('tr-TR')+' XP · Lv. '+level(x);
function field(parent,name,input){
 const label=el('label',name);label.append(input);parent.append(label);return input
}
function command(title,description,save){
 const d=$('command'),form=d.querySelector('form'),body=$('inputs');
 body.replaceChildren();d.querySelector('h2').textContent=title;d.querySelector('p').textContent=description;
 $('cmdCancel').onclick=()=>d.close();
 form.onsubmit=e=>{e.preventDefault();if(!busy&&save()!==false)d.close()};
 d.showModal();return body
}
const quota=n=>n==null?'Standart':n===-1?'Limitsiz':n.toLocaleString('tr-TR')+' token';
function tokens(u){
 const box=command('buki.AI · Token yönetimi',u.email,()=>{
  if(!render()||!confirm(u.email+'\n'+preview.textContent+'\nKaydedilsin mi?'))return false;
  mutate('tokens',u.id,JSON.stringify({mode:mode.value,amount:n.disabled?null:n.valueAsNumber,before:u.tokens}))
 });
 const mode=field(box,'İşlem',el('select'));
 optionList(mode,{...(u.tokens!==-1?{add:'Token ekle'}:{}),set:'Bakiyeyi belirle',unlimited:'Limitsiz yap',default:'Standart kotaya dön'});
 const n=field(box,'Token miktarı',el('input'));n.type='number';n.inputMode='numeric';n.required=true;n.value=100;
 const preview=el('p','','projection');preview.role='status';
 box.append(preview,el('small','1 başarılı AI isteği = 1 token. Özel bakiye günlük yenilenmez. 0 ile AI erişimini durdurabilirsin. Standart kota: Free 3/gün, Plus 20/gün, Premium limitsiz. Limitsiz hesaplarda da sağlayıcı sınırları geçerli.'));
 function render(){
  n.disabled=['default','unlimited'].includes(mode.value);n.parentElement.hidden=n.disabled;n.min=mode.value==='add'?1:0;
  const next=({add:(u.tokens??0)+n.valueAsNumber,set:n.valueAsNumber,default:null,unlimited:-1})[mode.value];
  const valid=n.disabled||Number.isSafeInteger(next)&&n.validity.valid;
  preview.textContent=quota(u.tokens)+' → '+(valid?quota(next):'Geçerli bir tam sayı gir');return valid&&next!==u.tokens
 }
 mode.onchange=n.oninput=render;render();n.focus()
}
$('planSettings').onclick=()=>{
 const rows=data?.plans;if(!rows){tell('Paket bilgileri yüklenemedi.');return}
 const get=id=>rows.find(x=>x.id===id);
 const box=command('Paket ayarları','Fiyatlar Buki kataloğunu değiştirir. iyzico etkinleştirildiğinde ödeme planları ayrıca eşleştirilmelidir.',()=>{
  const payload={free_limit:free.valueAsNumber,plus_limit:limit.valueAsNumber,plus_price:plus.valueAsNumber,premium_price:premium.valueAsNumber};
  if(!confirm('Yeni paket fiyatları ve limitleri kaydedilsin mi?'))return false;
  mutate('plan_settings',null,JSON.stringify(payload))
 });
 function num(title,value,min,max){const x=field(box,title,el('input'));x.type='number';x.min=min;x.max=max;x.required=true;x.value=value;return x}
 const free=num('Free günlük AI',get('free').daily_limit,0,99998),limit=num('Plus günlük AI',get('plus').daily_limit,1,99999);
 const plus=num('Plus aylık TL',get('plus').monthly_try,1,999998),premium=num('Premium aylık TL',get('premium').monthly_try,2,999999);
 box.append(el('small','Premium AI limiti sınırsız kalır.'))
};
function membership(u){
 const box=command('Buki üyelik yönetimi',u.email,()=>{
  if(!confirm(u.email+' · '+plan.value+' → '+(plan.value==='free'?'Free':days.value+' gün')+' olarak kaydedilsin mi?'))return false;
  mutate('membership',u.id,JSON.stringify({plan:plan.value,days:days.valueAsNumber}))
 });
 const plan=field(box,'Paket',el('select'));optionList(plan,Object.fromEntries((data?.plans||[{id:'free',monthly_try:0,daily_limit:3},{id:'plus',monthly_try:120,daily_limit:20},{id:'premium',monthly_try:350,daily_limit:null}]).map(p=>[p.id,p.id.toUpperCase()+' · '+p.monthly_try+' TL/ay · '+(p.daily_limit===null?'Sınırsız':p.daily_limit+' AI/gün')])));plan.value=u.plan||'free';
 const days=field(box,'Bugünden itibaren geçerlilik süresi (gün)',el('input'));days.type='number';days.min=1;days.max=3650;days.required=true;days.value=30;
 const refresh=()=>{days.disabled=plan.value==='free';days.parentElement.hidden=days.disabled};plan.onchange=refresh;refresh();
 box.append(el('small','Bu işlem ödeme almaz; yönetici tarafından süreli üyelik tanımlar. Mevcut özel AI kotası, varsa, üyelik kotasının yerine geçer.'));
}
function xp(u){
 const box=command('XP düzenle',u.email,()=>{
  const points=value();
  if(!Number.isSafeInteger(points)||points===u.points||points<0||points>9999999||reason.value.trim().length<2){preview.textContent='Farklı bir tam sayı ve en az iki harflik bir neden gir.';return false}
  if(!confirm(u.email+'\n'+score(u.points)+' → '+score(points)+'\nDeğişiklik kaydedilsin mi?'))return false;
  mutate('xp',u.id,JSON.stringify({before:u.points,rev:u.rev,points,reason:reason.value.trim()}))
 });
 const mode=field(box,'İşlem',el('select'));optionList(mode,{add:'XP ekle',sub:'XP düşür',set:'Toplam XP belirle',level:'Seviye başlangıcına getir'});
 const n=field(box,'Miktar',el('input'));n.type='number';n.min=0;n.max=9999999;n.required=true;n.value=50;n.inputMode='numeric';
 const shortcuts=el('div','','actions'),preview=el('p','','projection');preview.role='status';box.append(shortcuts,preview);
 const reason=field(box,'İşlem nedeni',el('input'));reason.required=true;reason.maxLength=140;reason.placeholder='Örn. Yarışma ödülü';
 function value(){const a=n.valueAsNumber;return ({add:u.points+a,sub:u.points-a,set:a,level:50*a*(a-1)})[mode.value]}
 function render(){
  const v=value();preview.textContent=score(u.points)+' → '+(Number.isInteger(v)&&v>=0&&v<=9999999?score(v):'Geçersiz miktar')
 }
 for(const [title,action,num] of [['+100','add',100],['+500','add',500],['−100','sub',100],['Sıfırla','set',0]]){
  const x=button(title,()=>{mode.value=action;n.min=0;n.value=num;render()});x.type='button';shortcuts.append(x)
 }
 n.oninput=render;mode.onchange=()=>{n.min=mode.value==='level'?1:0;n.value=mode.value==='level'?level(u.points):mode.value==='set'?u.points:50;render()};render();n.focus()
}
function note(u){
 const b=command('Yönetici notu',u.email,()=>mutate('note',u.id,v.value));
 const v=field(b,'Yalnızca yöneticiye görünür. Silmek için boş bırak.',el('textarea'));v.maxLength=500;v.value=u.note||'';v.focus()
}
function avatar(u){
 const b=command('Avatar değiştir',u.email,()=>mutate('avatar',u.id,String(selected)));
 let selected=u.av||0;
 const buttons=Array.from({length:12},(_,i)=>{
  const x=button('',()=>{selected=i;buttons.forEach((a,j)=>a.setAttribute('aria-pressed',j===i))});
  x.type='button';x.setAttribute('aria-label','Avatar '+(i+1));x.innerHTML=av(i,42);x.setAttribute('aria-pressed',i===selected);return x
 });
 const grid=el('div','','portraits');grid.append(...buttons);b.append(grid)
}
function pending(r){
 const box=el('article'),end=new Date(new Date(r.created).getTime()+14*86400000);
 box.append(el('b',r.email),el('p',end<Date.now()?'Süresi doldu':'Son tarih: '+date(end)),button('Ön izni kaldır',()=>{if(confirm(r.email+' için ön izin kaldırılsın mı?'))mutate('cancel',r.id,null)},'warn'));return box
}
function stock(r){
 const box=el('article','','line');
 box.append(el('code',r.code),button('Kopyala',async()=>{try{await navigator.clipboard.writeText(r.code);tell('Kopyalandı.')}catch{tell('Kodu seçerek kopyalayabilirsin.')}}),
 button('İptal et',()=>{if(confirm(r.code+' kullanıma kapatılsın mı?'))mutate('retire',null,r.code)},'warn'));return box
}
$('prepare').onclick=()=>{
 const b=command('Yeni kullanıcı · Ön izin','Bu e-postayla 14 gün içinde Buki’ye kaydolan kullanıcı, hesabı doğrulandığında anahtarsız girer. Kullanıcı şifresini kendi belirler. E-posta gönderilmez.',()=>{switchTo('pending');mutate('prepare',null,email.value.trim())});
 const email=field(b,'E-posta',el('input'));email.type='email';email.required=true;email.maxLength=254;email.focus()
};
$('mint').onclick=()=>{
 const b=command('Anahtar üret','Yeni kodlar boş anahtar listene eklenir.',()=>{switchTo('keys');mutate('mint',null,count.value)});
 const count=field(b,'Adet',el('select'));optionList(count,{1:'1 adet',5:'5 adet',10:'10 adet',25:'25 adet'})
};
$('order').onchange=()=>{page=0;draw()};
function user(u){
 const box=el('article'),head=el('div','','who'),title=el('div'),meta=el('div','','meta'),actions=el('div','','actions');
 title.append(el('b',u.nick||'Takma ad yok'),el('p',u.email));
 const portrait=el('span','','avatar');portrait.innerHTML=av(Number(u.av)||0,44);head.append(portrait,title,el('span',kinds[kind(u)],'pill '+(u.direct?'direct':u.key?'good':'')));
 meta.append(el('small','Paket · '+(u.plan||'free').toUpperCase()+(u.plan_expires?' · '+date(u.plan_expires):'')),el('small',score(u.points)),el('small','AI · '+quota(u.tokens)),el('small',u.verified?'Doğrulandı':'Onay bekliyor'),el('small','Kayıt: '+date(u.created)),el('small','Son giriş: '+date(u.last)));
 if(u.key)meta.append(el('small',u.key));if(u.claimed)meta.append(el('small','Erişim: '+date(u.claimed)));
 const op=u.direct?'revoke':u.key?'release':'grant';
 actions.append(button('Üyelik',()=>membership(u),'primary'),button('AI token',()=>tokens(u),'primary'),button('XP düzenle',()=>xp(u),'xp'),button('Avatar',()=>avatar(u)),button(u.note?'Notu düzenle':'Not ekle',()=>note(u)),button(titles.nick,()=>edit('nick',u)),button(titles[op],()=>edit(op,u),op==='grant'?'primary':'warn'));
 box.append(head,meta);if(u.note)box.append(el('p',u.note,'memo'));box.append(actions);return box
}
function report(r){
 const box=el('article'),s=el('select'),line=el('div','','line');s.setAttribute('aria-label','Bildirim durumu');optionList(s,states);s.value=r.status;s.onchange=()=>mutate('report',r.id,s.value);
 line.append(el('b',r.cefr+' · '+r.reason),el('small',date(r.created_at)));
 box.append(line,el('small',(r.nick||'İsimsiz')+' · '+r.item),el('p',r.prompt,'report'),el('b','Beklenen: '+r.expected),el('p',r.message,'report'),s);return box
}
function record(r){
 const box=el('article');box.append(el('small',date(r.happened)),el('p',titles[r.action]+(r.email?' · '+r.email:'')+(r.detail?' · '+(states[r.detail]||r.detail):''),'report'));if(r.action==='xp')box.append(button('XP değişikliğini geri al',()=>{if(confirm(r.email+' · '+r.detail+'\nPuanı eski değerine döndürmek istiyor musun?'))mutate('undo',r.target,String(r.event_id))}));return box
}
function draw(){
 if(!data)return;
 const {users,total,used,reports}=data;
 $('stats').replaceChildren(...[['Kullanıcı',users.length],['Plus',users.filter(u=>u.plan==='plus').length],['Premium',users.filter(u=>u.plan==='premium').length],['Kullanılan anahtar',used+' / '+total],['Anahtarsız erişim',users.filter(u=>u.direct).length],['Boş anahtar',data.keys.length],['Ön izin',data.pending.length],['Açık · son 200',reports.filter(r=>r.status==='open').length]].map(([t,n])=>{const x=el('section');x.append(el('small',t),el('strong',n));return x}));
 const search=$('search').value.toLowerCase().trim(),filter=$('filter').value;
 rows=data[tab].filter(x=>(filter==='all'||(tab==='users'?kind(x):x.status)===filter)&&Object.values(x).join(' ').toLowerCase().includes(search));
 if(tab==='users'){
 const sort={xp:(a,b)=>b.points-a.points,low:(a,b)=>a.points-b.points,last:(a,b)=>new Date(b.last||0)-new Date(a.last||0),old:(a,b)=>new Date(a.created)-new Date(b.created)}[$('order').value];
 if(sort)rows.sort(sort)
 }
 const max=Math.max(1,Math.ceil(rows.length/15));page=Math.min(page,max-1);
 $('count').textContent=rows.length+' kayıt'+(tab==='history'?' · son 100 işlem':tab==='reports'?' · son 200 bildirim':'');
 $('num').textContent=(page+1)+' / '+max;$('prev').disabled=!page;$('next').disabled=page+1>=max;
 $('list').replaceChildren(...rows.slice(page*15,page*15+15).map(({users:user,reports:report,history:record,pending,keys:stock})[tab]));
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

