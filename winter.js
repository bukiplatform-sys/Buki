/* Buki holiday layer. No changes to lesson data, buttons' children or account state. */
(()=>{
 'use strict';
 const root=document.documentElement;
 if(root.hasAttribute('data-winter'))return;
 root.setAttribute('data-winter','');
 const quiet=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||document.body.matches('[data-motion=off],.focus-mode');
 const decor=(name,parent)=>{
   const el=document.createElement('div');
   el.className=name;el.setAttribute('aria-hidden','true');parent.append(el);return el;
 };
 const sky=decor('winter-sky',document.body);
 for(let i=0;i<34;i++){
   const flake=document.createElement('i');
   flake.style.cssText='left:'+((i*37.3)%100)+'%;width:'+(3+i%5)+'px;animation-duration:'+(10+i%11)+'s;animation-delay:-'+(i*7.4%19)+'s';
   sky.append(flake);
 }
 function dress(el){
   if(el.querySelector(':scope > .winter-strand'))return;
   const strand=decor('winter-strand',el);
   for(let n=0;n<18;n++){
     const bulb=document.createElement('i');
     bulb.style.cssText='--drop:'+(3+Math.round(10*Math.sin(n*Math.PI/5)**2))+'px;animation-delay:-'+n*.43+'s';
     strand.append(bulb);
   }
   if(el.id!=='gate')decor('winter-friends',el);
 }
 const candidates='button:not(.quiet):not([hidden]):not(.world-wave):not(.world-quality):not(.cosmic-switch):not(.world-stop)';
 function scan(node){
   if(node.nodeType!==1)return;
   function mark(b){
     if(b.hasAttribute('data-frost')||b.closest('#worldChat,.activity-finder,.world-wardrobe,[aria-label="Language / Dil"]'))return;
     const cs=getComputedStyle(b);
     if(cs.display==='none'||parseFloat(cs.width)<64||parseFloat(cs.height)<36||!['relative','static'].includes(cs.position))return;
     if(getComputedStyle(b,'::before').content!=='none')return;
     b.dataset.frost=cs.position;
     if(cs.overflowY==='hidden'||cs.overflowY==='clip')b.dataset.shelf='';
   }
   if(node.matches(candidates))mark(node);
   node.querySelectorAll(candidates).forEach(mark);
   const cards='#gate,.studio-welcome,.studio-daily';
   if(node.matches(cards))dress(node);
   node.querySelectorAll(cards).forEach(dress);
 }
 scan(document.body);
 new MutationObserver(records=>{
   for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1&&!n.closest('.winter-strand,.winter-powder,.winter-friends'))scan(n);
 }).observe(document.body,{subtree:true,childList:true});
 const timers=new WeakMap();
 function reset(b){
   clearTimeout(timers.get(b));
   timers.set(b,setTimeout(()=>{b.removeAttribute('data-cleared');timers.delete(b)},700));
 }
 function scatter(b){
   clearTimeout(timers.get(b));
   if(b.hasAttribute('data-cleared'))return;
   const transform=getComputedStyle(b,'::before').transform;
   const depth=transform==='none'?1:new DOMMatrixReadOnly(transform).m22;
   b.dataset.cleared='';
   if(quiet()||depth<.06||!Element.prototype.animate||document.querySelectorAll('.winter-powder').length>=5)return;
   const rect=b.getBoundingClientRect(),layer=decor('winter-powder',document.body);
   const count=Math.min(38,Math.ceil(rect.width/8));
   for(let i=0;i<count;i++){
     const bit=document.createElement('i'),drift=(Math.random()-.5)*96,fall=65+Math.random()*130;
     bit.style.cssText='left:'+(rect.left+9+(rect.width-18)*(i+.5)/count)+'px;top:'+(rect.top-4)+'px;width:'+((4+Math.random()*8)*Math.sqrt(depth))+'px';
     layer.append(bit);
     bit.animate([{transform:'translate(0,0)'},{transform:'translate('+drift*.34+'px,12px)',offset:.32,opacity:1},{transform:'translate('+drift+'px,'+fall+'px) rotate(240deg) scale(.24)',opacity:0}],{duration:450+Math.random()*430,fill:'forwards'});
   }
   setTimeout(()=>layer.remove(),930);
 }
 for(const type of ['pointerover','pointerout','pointerdown','pointercancel']){
   document.addEventListener(type,e=>{
     const b=e.target.closest?.('button[data-frost]');
     if(!b||((type==='pointerover'||type==='pointerout')&&b.contains(e.relatedTarget)))return;
     if(type==='pointerout'||type==='pointercancel'){reset(b);return}
     scatter(b);
     if(e.pointerType==='touch')reset(b);
   },{passive:true,capture:true});
 }
})();
