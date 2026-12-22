/* Buki plan catalogue. The server is the sole entitlement authority. */
(()=>{
'use strict';
const tr=()=>typeof bukiLang==='undefined'||bukiLang!=='en';
const t=(a,b)=>tr()?a:b;
const make=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e};
const names={free:'Buki Free',plus:'Buki Plus',premium:'Buki Premium'};
const price=n=>new Intl.NumberFormat(tr()?'tr-TR':'en-US',{style:'currency',currency:'TRY',maximumFractionDigits:0}).format(n);
let status=null,user=null,loading=false,ready=false;
const fallback=[{id:'free',monthly_try:0,daily_limit:3},{id:'plus',monthly_try:120,daily_limit:20},{id:'premium',monthly_try:350,daily_limit:null}];
const trigger=make('button',t('Üyelik','Plans'),'buki-plan-trigger');
trigger.type='button';trigger.hidden=true;trigger.setAttribute('aria-haspopup','dialog');
const dialog=make('dialog');dialog.id='buki-plan-dialog';dialog.setAttribute('aria-label',t('Buki üyelikleri','Buki memberships'));
const head=make('header',undefined,'buki-plan-head'),title=make('h2'),close=make('button','×','buki-plan-close');
close.type='button';close.setAttribute('aria-label',t('Kapat','Close'));close.addEventListener('click',()=>dialog.close());
head.append(title,close);const content=make('div');dialog.append(head,content);
document.querySelector('.brand-actions')?.prepend(trigger);document.body.append(dialog);
function render(){
 title.textContent=t('Buki üyelikleri','Buki memberships');
 trigger.textContent=status?names[status.plan]+' · '+(status.remaining===null?'∞':status.remaining)+' AI':t('Üyelik','Plans');
 if(!dialog.open)return;
 const info=make('p',status?t('Mevcut paket: ','Current plan: ')+names[status.plan]+(status.remaining===null?t(' · Sınırsız AI',' · Unlimited AI'):' · '+status.remaining+t(' AI hakkı kaldı',' AI requests left')):loading?t('Üyeliğin kontrol ediliyor…','Checking your membership…'):t('Üyeliğin doğrulanamadı. Tekrar dene.','Unable to verify your membership. Try again.'));
 info.className='buki-plan-info';
 const grid=make('div',undefined,'buki-plan-grid');
 for(const plan of status?.plans||fallback){
  const card=make('section',undefined,'buki-plan-card '+plan.id);
  card.append(make('h3',names[plan.id]),make('strong',price(plan.monthly_try)+t(' / ay',' / month'),'buki-plan-price'),
  make('p',plan.daily_limit===null?t('Sınırsız AI isteği','Unlimited AI requests'):t('Günlük ','Daily ')+plan.daily_limit+t(' AI isteği',' AI requests')),
  make('p',plan.id==='free'?t('Reklam destekli plan','Ad-supported plan'):t('Reklamsız kullanım','Ad-free learning')));
  if(status?.plan===plan.id){
   const current=make('span',t('Mevcut paketin','Your current plan'),'buki-plan-current');card.append(current);
  }else if(plan.id!=='free'){
   card.append(make('p',t('iyzico ödeme bağlantısı hazırlanıyor.','iyzico checkout is not yet available.'),'buki-plan-pending'));
  }else card.append(make('p',t('Ücretli üyelik bitince otomatik geçilir.','Automatically reverts when membership ends.'),'buki-plan-pending'));
  grid.append(card);
 }
 content.replaceChildren(info,grid);
 if(status?.expires)content.append(make('p',t('Üyelik bitişi: ','Membership ends: ')+new Date(status.expires).toLocaleString(tr()?'tr-TR':'en-US')));
 content.append(make('p',t('1 başarılı AI isteği = 1 token. Günlük haklar Türkiye saatiyle 00.00’da yenilenir. Sınırsız kullanımda teknik güvenlik ve sağlayıcı sınırları geçerlidir.','1 successful AI request = 1 token. Daily quota resets at midnight in Türkiye. Technical safety and provider limits apply to unlimited use.'),'buki-plan-note'));
 if(status?.wallet_override)content.append(make('p',t('Yönetici tarafından tanımlanmış özel AI kotan geçerlidir.','Your administrator-assigned AI quota is active.'),'buki-plan-note'));
}
async function refresh(){
 if(loading||!ready)return;loading=true;render();
 let account=typeof sessionUser==='function'?sessionUser():null;
 try{
  if(account!==user){status=null;user=account;}
  const token=await plusToken();if(!token)throw Error('auth');
  const response=await fetch(PLUS_SB+'/rest/v1/rpc/buki_membership_status',{method:'POST',headers:{apikey:PLUS_PK,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:'{}',cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error('status');
  const next=await response.json();
  if(sessionUser()!==account)throw Error('account');
  if(!names[next.plan]||!Array.isArray(next.plans))throw Error('invalid');
  status=next;
 }catch{status=null;}finally{loading=false;render()}
}
trigger.onclick=()=>{dialog.showModal();render();refresh()};
function placeLanguages(){
 const control=document.querySelector('body>[aria-label="Language / Dil"]');
 const actions=document.querySelector('.brand-actions');
 if(ready&&control&&actions)actions.before(control);
}
document.addEventListener('DOMContentLoaded',placeLanguages);
function start(){ready=true;placeLanguages();trigger.hidden=false;refresh()}
document.addEventListener('buki:ready',start);
if(!document.getElementById('gate'))start();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
window.addEventListener('focus',refresh);
setInterval(()=>{if(!document.hidden)refresh()},45000);
})();
