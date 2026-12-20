// Apply after the single-file learning app has been assembled.
module.exports=html=>{
 const start=html.lastIndexOf('<script>',html.lastIndexOf('let ck=[];'));
 const end=html.indexOf('</script>',start);
 if(start<0||end<0||!html.slice(start,end).includes('rpc/admin_users'))throw Error('Unexpected admin block');
 const link=`<script>
(()=>{
 const mascot=document.getElementById('mas');let taps=[];
 mascot?.addEventListener('click',()=>{
  const now=Date.now();taps=taps.filter(t=>now-t<30000);taps.push(now);
  if(taps.length===11){taps=[];location.assign('./adminpanel/')}
 });
})();
`;
 return (html.slice(0,start)+link+html.slice(end))
 .replace(/^window\.BukiReportsAdmin=.*$/m,'')
 .replace('function done(offline=false){if(!offline){',`function done(offline=false,direct=false){
 if(direct){try{const u=JSON.parse(atob(sess().a.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).sub;localStorage.removeItem('bukiOfflineAccess:'+u)}catch{}}
 if(!offline&&!direct){`)
 .replace("const r=await rpc('has_access');if(!r)return login(0);","const r=await rpc('buki_access_kind');if(!r)return login(0);")
 .replace('if(r.ok&&r.j===true)return done();',`if(r.ok&&['key','direct'].includes(r.j))return done(false,r.j==='direct');`)
 .replace('sess()?check():login(0);',`let checking=false,lastCheck=0;
 async function validate(){
  if(checking||document.hidden||gate.isConnected||!navigator.onLine||Date.now()-lastCheck<12000)return;
  checking=true;lastCheck=Date.now();
  try{
   const r=await rpc('buki_access_kind');
   if(!r||r.ok&&r.j==='none')location.reload();
  }finally{checking=false}
 }
 setInterval(validate,60000);
 document.addEventListener('visibilitychange',validate);
 window.addEventListener('online',validate);
 sess()?check():login(0);`);
};
