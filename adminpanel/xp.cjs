module.exports=html=>{
 const start=html.indexOf('async function submit(){const t=await token()');
 const end=html.indexOf('function award(n)',start);
 if(start<0||end<0)throw Error('XP block missing');
 return (html.slice(0,start)+`
const revKey=k=>k+':revision';
let syncing=false;
async function submit(){
 const k=key();if(!k||syncing)return;
 syncing=true;
 try{
  const t=await token();if(!t||k!==key())return;
  const revision=Number(localStorage.getItem(revKey(k)))||0,total=get();
  const r=await post('/rest/v1/rpc/buki_sync_xp',{total,revision},t),j=r.j;
  if(k!==key()||!r.ok||!Number.isInteger(j?.revision)||!Number.isInteger(j.points))return;
  if(j.revision<(Number(localStorage.getItem(revKey(k)))||0))return;
  const before=get(),score=j.revision!==revision?j.points+Math.max(0,before-total):Math.max(before,j.points);
  localStorage.setItem(k,String(score));
  localStorage.setItem(revKey(k),String(j.revision));
  if(before!==score)window.BukiCourses?.updateLevelHUD?.();
  return j;
 }finally{syncing=false}
}
setInterval(()=>{if(!document.hidden&&key()&&navigator.onLine)submit()},45000);
window.addEventListener('online',submit);
window.addEventListener('storage',e=>{if(e.key===key())window.BukiCourses?.updateLevelHUD?.()});
`+html.slice(end)).replace("if(j.me&&Number.isFinite(+j.me.points)&&key()){localStorage.setItem(key(),String(Math.max(get(),+j.me.points)));}","")
};
