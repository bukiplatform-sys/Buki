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
     btn.textContent=active?L('← Buki’ye dön','← Back to Buki'):L('3D dünyayı aç ↗','Explore in 3D ↗');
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
