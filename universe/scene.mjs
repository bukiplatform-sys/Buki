import * as T from './three.mjs';
const tau=Math.PI*2,V=(...v)=>new T.Vector3(...v),up=V(0,1,0),mix=T.MathUtils.lerp;
const palettes={Low:[.85,24,28],Medium:[1.15,35,44],High:[1.65,55,64],Ultra:[2,60,96]};
export function build(host,opt){
 const low=matchMedia('(max-width:760px)').matches||navigator.hardwareConcurrency<5;
 let [dpi,fps,seg]=palettes[opt.quality]||palettes[low?'Low':'High'];
 const test=document.createElement('canvas');
 const context=test.getContext('webgl2',{alpha:true,antialias:seg>28,powerPreference:low?'low-power':'default'});
 if(!context)throw Error('WebGL2 unavailable');
 const renderer=new T.WebGLRenderer({canvas:test,context,alpha:true,antialias:seg>28,powerPreference:low?'low-power':'default'});
 const canvas=renderer.domElement, scene=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.05,130);
 canvas.setAttribute('aria-label','Buki Universe');host.prepend(canvas);
 renderer.setPixelRatio(Math.min(devicePixelRatio,dpi));renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.21;
 const add=(parent,m,x=0,y=0,z=0)=>{parent.add(m);m.position.set(x,y,z);return m};
 const group=(p,...args)=>add(p,new T.Group(),...args);
 const geo={},mats={},lit=[],leaves=[],flags=[],fish=[],spins=[],towns=[];
 const rand=(()=>{let s=71;return ()=>((s=s*16807%2147483647)/2147483647)})();
 function mesh(p,k,col,x,y,z,a,b=a,c=a,glow=false){
  let g=geo[k]??=({orb:()=>new T.SphereGeometry(1,20,14),block:()=>new T.BoxGeometry(1,1,1),cone:()=>new T.ConeGeometry(1,1,7),stone:()=>new T.IcosahedronGeometry(1,0),drum:()=>new T.CylinderGeometry(1,1,1,20),hoop:()=>new T.TorusGeometry(1,.035,6,64),gem:()=>new T.OctahedronGeometry(1)})[k]();
  const key=col+':'+glow,mat=mats[key]??=glow?new T.MeshBasicMaterial({color:col,toneMapped:false}):new T.MeshStandardMaterial({color:col,roughness:.63,metalness:.08});
  const o=add(p,new T.Mesh(g,mat),x,y,z);o.scale.set(a,b,c);return o;
 }
 const orb=(p,...a)=>mesh(p,'orb',...a),box=(p,...a)=>mesh(p,'block',...a),ring=(p,col,y,r)=>{const m=mesh(p,'hoop',col,0,y,0,r,r,r,true);m.rotation.x=Math.PI/2;return m};
 const light=add(scene,new T.DirectionalLight(0xfff1d6,3.2),4,6,5),rim=add(scene,new T.DirectionalLight(0x679dff,3.5),-3,1,-4);
 const sun=add(scene,new T.HemisphereLight(0xc7eeff,0x7064bb,1.6));
 const hour=new Date().getHours(),night=hour<6||hour>=20;
 if(night){light.intensity=1.85;light.color.set(0xb9d5ff)}
 else if(hour<8||hour>=17)light.color.set(0xffb884);
 const root=group(scene),planet=group(root),orbit=group(root),sky=group(scene),walk=group(scene);walk.visible=false;
 const water=new T.MeshStandardMaterial({color:0x0876be,roughness:.32,metalness:.42});
 const ball=add(planet,new T.Mesh(new T.SphereGeometry(2.99,seg,seg),water));
 const air=add(planet,new T.Mesh(new T.SphereGeometry(3.08,seg,seg),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying vec3 n;varying vec3 v;void main(){float edge=pow(1.-max(dot(normalize(n),normalize(v)),0.),2.3);gl_FragColor=vec4(.08,.78,1.,edge*.95);}'
 })));
 for(let i=0;i<3;i++){const m=ring(orbit,[0x56e7ff,0x7095ff,0x9973ff][i],0,4.05+i*.18);m.material.transparent=true;m.material.opacity=.36;m.scale.z=.06;m.geometry=geo.fine??=new T.TorusGeometry(1,.0018,4,140)}
 orbit.rotation.set(.32,0,.27);
 const moon=orb(orbit,0x97eeff,4.24,0,0,.085);
 const positions=[[0,0],[1.18,.14],[2.38,0],[3.6,.17],[4.83,0],[.55,.94],[2.64,1.05],[4.52,.98],[.53,-.92],[2.65,-.97],[4.6,-.88]];
 const colors=opt.colors;
 function model(p,id,j,hue){
  const cream=0xe0efff,dark=0x16305f,gold=0xffb334;
  if(id===1){mesh(p,'drum',0x86533b,0,.23,0,.09,.46,.09);for(let i=0;i<3;i++)mesh(p,'cone',[0x116946,0x2aa567,0x88db50][i],0,.43+i*.2,0,.42-i*.075,.61,.42-i*.075);return}
  if(id===3){for(let i=-1;i<=1;i++){const m=mesh(p,'drum',i?0xf27789:0xff9754,i*.15,.25,0,.055,.5,.055);m.rotation.z=-i*.38}
   const sub=group(p,0,.72,0);orb(sub,gold,0,0,0,.39,.18,.18);orb(sub,dark,0,.14,0,.11);for(let i=-1;i<=1;i++)orb(sub,0x70faff,i*.16,0,.16,.052);fish.push(sub);return}
  if(id===4&&j!==0){mesh(p,'cone',0x686e9d,0,.48,0,.58,1.25,.58);mesh(p,'cone',cream,0,.94,0,.2,.42,.2);return}
  if(id===8||id===9){for(let i=0;i<3;i++)ring(p,i===1?0x40f2ff:hue,.1+i*.19,.57-i*.06);const gem=mesh(p,'gem',hue,0,.75,0,.27,.42,.27,true);spins.push(gem);return}
  if(id===10){mesh(p,'drum',dark,0,.12,0,.35,.24,.35);const cup=group(p,0,.25,0);mesh(cup,'drum',gold,0,.2,0,.06,.4,.06);orb(cup,gold,0,.5,0,.3,.32,.3);for(let i of [-1,1])mesh(cup,'hoop',gold,i*.27,.5,0,.17);spins.push(cup);return}
  if(id===0||id===7){
   box(p,cream,0,.3,0,.82,.6,.5);box(p,dark,0,.21,.27,.2,.43,.06);
   for(let i=-1;i<=1;i++){let h=i?.55:.93;mesh(p,'drum',cream,i*.38,h/2,0,.18,h,.18);mesh(p,'cone',hue,i*.38,h+.22,0,.25,.51,.25);orb(p,0xffcf55,i*.38,h+.5,0,.048)}
   box(p,gold,0,1.58,0,.03,.45,.03);flags.push(box(p,hue,.16,1.72,0,.32,.18,.035));return
  }
  if(id===6||id===4){
   if(j%3===1){orb(p,hue,0,.64,0,.46);ring(p,0xffffff,.58,.47)}
   else if(j%3===2){for(let i=0;i<4;i++)box(p,i%2?hue:cream,0,.5+i*.16,0,1-i*.17,.17,.8-i*.12)}
   else mesh(p,'cone',hue,0,.83,0,.75,.39,.75).rotation.y=.35;
   box(p,dark,0,.3,0,.86,.58,.64);for(let i=-2;i<=2;i++)mesh(p,'drum',cream,i*.2,.34,.34,.055,.67,.055);return
  }
  for(let i=-1;i<=1;i++){let h=.72+.26*Math.cos(i+j);box(p,i?dark:hue,i*.32,h/2,0,.29,h,.4);for(let n=.15;n<h;n+=.18)box(p,0x82eaff,i*.32,n,.205,.2,.055,.015,true)}
  if(id===5){box(p,cream,0,.19,.41,.98,.07,.36);box(p,0x41eeff,0,.52,.5,.71,.39,.04,true)}
 }
 const clouds=group(root),stars=new T.InstancedMesh(new T.OctahedronGeometry(.045),new T.MeshBasicMaterial({color:0xd9fbff}),low?220:640);
 scene.add(stars);
 for(let i=0;i<stars.count;i++)stars.setMatrixAt(i,new T.Matrix4().makeTranslation(rand()*62-31,rand()*45-22,-rand()*29-9));
 const unit=(a,b)=>V(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b));
 const peg=(p,v,d)=>{const g=group(p,...v.clone().multiplyScalar(d).toArray());g.quaternion.setFromUnitVectors(up,v);return g};
 for(const [i,[a,b]] of positions.entries()){
  const g=peg(planet,unit(a,b),2.94),h=colors[i],land=[0x50c995,0x329a68,0x47798e,0x24c1ce,0xacbfdd,0x827ace,0x75aba5,0xb77451,0x4957b8,0x504b91,0xdd9050][i];
  orb(g,land,0,0,0,1.05,.25,.87);
  for(let j=0;j<9;j++){let t=j*2.4,r=.72+rand()*.35;
   mesh(g,'stone',land,Math.sin(t)*r,-.11,Math.cos(t)*r,.46,.28,.36);
   if(j%2||night)orb(g,0xffda8c,.78*Math.sin(t),.178,.61*Math.cos(t),.032,.032,.032,true)
  }
  const skyline=group(g,0,.21,0);towns.push({g,skyline});
  for(let j=0;j<(i===1?7:3);j++){const tower=group(skyline,j?Math.cos(j*2.7)*.64:0,j?-.08:0,j?Math.sin(j*2.7)*.48:0);
   tower.scale.setScalar(j?.42:.71);model(tower,i,j,h);if(i===1)leaves.push(tower)}
  for(let j=1;j<6;j++)box(g,0xffdc9a,0,.25-j*j*.004,j*.14,.14,.024,.11);
 }
 for(let j=0;j<13;j++){let g=peg(clouds,unit(j*2.4,rand()*2.9-1.45),3.6);for(let i=-1;i<=1;i++)orb(g,0xc4ebff,i*.25,0,0,.23,i?.09:.15,.15)}
 function creature(parent){
  const body=group(parent),skin=opt.skin,head=group(body,0,1.04,.03),eyes=[],feet=[],arms=[];
  orb(body,opt.coat,0,.46,0,.33,.39,.32);
  orb(body,0xd9ffbc,0,.45,.19,.23,.29,.16);
  const face=orb(head,skin,0,0,0,.56,.46,.44);
  face.material=face.material.clone();
  const jaw=orb(head,0xc3fa82,0,-.16,.22,.47,.23,.28);
  const smile=add(head,new T.Mesh(new T.TorusGeometry(.17,.016,6,24,2.05),new T.MeshBasicMaterial({color:0x14462c})),0,-.06,.49);smile.rotation.z=-2.6;
  for(let d of [-1,1]){
   const eye=group(head,d*.295,.10,.27);eyes.push(eye);
   orb(eye,skin,0,0,0,.265);orb(eye,0xffffee,0,.01,.063,.224);
   const iris=group(eye,0,.014,.215);eye.userData.iris=iris;
   orb(iris,0x053034,0,0,0,.133);orb(iris,0xffffff,-.045,.053,.113,.046);
   orb(head,0xff9480,d*.34,-.135,.408,.065,.032,.025);
   feet.push(orb(body,skin,d*.17,.104,.06,.15,.11,.22));arms.push(orb(body,skin,d*.36,.5,.12,.1,.23,.1));
  }
  for(let i=0;i<26;i++){let t=i*.25,r=.27-i*.009;orb(body,skin,.36+Math.cos(t-3.25)*r,.34+Math.sin(t-3.25)*r,-.36,.077-i*.002)}
  if(opt.hair)for(let i=-1;i<=1;i++)mesh(head,'cone',opt.hair,.15*i,.45,0,.12,.28,.13);
  if(opt.hat||opt.stage>0){mesh(head,'drum',opt.coat,0,.47,0,.32,.16,.32);box(head,opt.coat,0,.405,.28,.61,.045,.43)}
  if(opt.stage>=2)ring(body,0x61faff,.81,.36);
  if(opt.stage>=3)mesh(body,'gem',0xffbf33,0,.5,.35,.093);
  if(opt.stage>=4)for(let i=-1;i<=1;i++)mesh(head,'cone',0xffc943,.19*i,.61,0,.095,.33,.1);
  if(opt.stage>=5)ring(head,0x96ffff,.9,.45);
  return {body,head,eyes,feet,arms,face,jaw}
 }
 const guide=creature(scene),player=creature(walk);
 const pads=[],keys=new Set(),points=new Map(),pointer=V(),stick=V();
 let yaw=0,tilt=0,aim=0,pitch=0,zoom=12,distance=opt.intro?55:12,drag=false,idle=0,walking=false,near=-1,vy=0,angle=0,look=.35,visible=true,frame,last=0,start=0,slow=0,freeze=false;
 const clamp=T.MathUtils.clamp,off=[],on=(obj,e,fn,options)=>{obj.addEventListener(e,fn,options);off.push(()=>obj.removeEventListener(e,fn,options))};
 const release=p=>{const all=new Set();p.traverse(o=>{if(o.geometry)all.add(o.geometry);if(o.material)all.add(o.material)});all.forEach(x=>{if(!Object.values(geo).includes(x)&&!Object.values(mats).includes(x))x.dispose()})};
 const initial=[spins,flags,fish].map(a=>a.length);
 let plaza,radius;
 function enter(id,list){
  walking=id>=0;root.visible=guide.body.visible=!walking;walk.visible=walking;near=-1;keys.clear();stick.set(0,0,0);
  if(plaza){[spins,flags,fish].forEach((a,n)=>a.length=initial[n]);release(plaza);walk.remove(plaza);plaza=null;pads.length=0}
  if(!walking)return;
  radius=Math.max(6,list.length*2.9/tau);angle=vy=0;player.body.position.set(0,0,0);
  plaza=group(walk);
  mesh(plaza,'drum',id===1?0x206250:id===3?0x09679e:0x253565,0,-.25,0,radius+2,.5,radius+2);
  ring(plaza,colors[id],.02,radius+1.8);
  list.forEach((_,j)=>{
   const t=j*tau/list.length,g=group(plaza,Math.sin(t)*radius,0,-Math.cos(t)*radius);pads.push(g);g.rotation.y=-t;
   const b=group(g);b.scale.setScalar(1.8);model(b,id,j,colors[id]);
   ring(g,colors[id],.035,1.05);
   for(let k=0;k<radius-2;k++)box(g,colors[id],0,.006,1.25+k,.08,.01,.52,true);
   const door=mesh(g,'hoop',colors[id],0,1,1,.71,.98,.71,true);g.userData.door=door;
   if(id===2||j===0){const npc=creature(g);npc.body.position.set(.86,0,1);npc.body.scale.setScalar(.72);g.userData.npc=npc}
  })
 }
 const gap=()=>{let [a,b]=points.values();return b?Math.hypot(a.x-b.x,a.y-b.y):0};
 on(canvas,'pointerdown',e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY});drag=false});
 on(canvas,'pointermove',e=>{
  const p=points.get(e.pointerId);if(!p)return;
  const d=gap(),x=e.clientX-p.x,y=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(Math.abs(x)+Math.abs(y)>1)drag=true;
  idle=performance.now()+12000;
  if(points.size>1)zoom=clamp(zoom+(d-gap())*.03,8,17);
  else if(walking){angle-=x*.008;look=clamp(look+y*.006,.08,1.15)}
  else{aim+=x*.009;pitch=clamp(pitch-y*.009,-1.45,1.45)}
 });
 on(canvas,'lostpointercapture',e=>points.delete(e.pointerId));
 on(canvas,'pointerup',e=>{
  points.delete(e.pointerId);if(drag||walking)return;
  const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-(e.clientY-rect.top)*2/rect.height},cam);
  const hit=ray.intersectObjects([ball,...towns.map(x=>x.g)])[0];if(!hit)return;
  let o=hit.object;while(o&&o.parent!==planet)o=o.parent;
  const i=towns.findIndex(x=>x.g===o);if(i>=0)opt.choose(i)
 });
 on(window,'pointermove',e=>pointer.set(e.clientX/innerWidth-.5,.5-e.clientY/innerHeight,0));
 on(canvas,'wheel',e=>{if(!walking){e.preventDefault();zoom=clamp(zoom+Math.sign(e.deltaY)*.65,8,17)}},{passive:false});
 const jump=()=>{if(player.body.position.y<=0)vy=6};
 on(window,'keydown',e=>{if(!walking||e.target.closest('dialog,input,select,textarea')||document.querySelector('dialog[open]'))return;
  if(!/^(Key[WASDE]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Space|Escape)$/.test(e.code))return;
  e.preventDefault();keys.add(e.code);if(e.repeat)return;
  if(e.code==='Space')jump();if(e.code==='Escape')opt.exit();if(e.code==='KeyE'&&near>=0)opt.interact(near)
 });
 on(window,'keyup',e=>keys.delete(e.code));on(window,'blur',()=>{keys.clear();stick.set(0,0,0)});
 const size=()=>{let w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};
 const ro=new ResizeObserver(size);ro.observe(host);size();
 const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting});io.observe(host);
 function pose(c,t,speed=0){
  c.head.position.y=1.04+.023*Math.sin(t*3);c.head.rotation.y=pointer.x*.44;
  c.eyes.forEach(e=>{e.scale.y=t%4<.11?.14:1;e.userData.iris.position.x=pointer.x*.13;e.userData.iris.position.y=.015+pointer.y*.12});
  c.feet.forEach((e,j)=>{e.position.z=.05+speed*.16*Math.cos(t*11+j*Math.PI);c.arms[j].rotation.x=-speed*.56*Math.cos(t*11+j*Math.PI)});
  c.arms[1].rotation.z=speed?0:t%9<2?2+.4*Math.sin(t*12):.2;
  c.jaw.position.y=-.16+(window.speechSynthesis?.speaking?.04*Math.sin(t*21):0)
 }
 const down=(a,b)=>Number(keys.has(a)||keys.has(b));
 function move(t,dt){
  const m=player.body,v=m.position,dir=V(down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+stick.x,0,down('KeyS','ArrowDown')-down('KeyW','ArrowUp')+stick.z).applyAxisAngle(up,angle).clampLength(0,1),speed=dir.length();
  if(speed)m.rotation.y=Math.atan2(dir.x,dir.z);
  v.addScaledVector(dir,dt*(down('ShiftLeft','ShiftRight')?7:3.8));vy-=16*dt;v.y=Math.max(0,v.y+vy*dt);if(!v.y)vy=0;
  let n=-1,d=2.8;
  pads.forEach((g,j)=>{
   let delta=v.clone().sub(g.position);delta.y=0;let r=delta.length();
   if(r<1.15)v.addScaledVector(delta.normalize(),1.15-r);
   if(r<d){d=r;n=j}
   g.userData.door.scale.x=.72+.08*Math.sin(t*3);
   if(g.userData.npc)pose(g.userData.npc,t+j)
  });
  if(n!==near){near=n;opt.near(n)}
  let h=Math.hypot(v.x,v.z);if(h>radius+1.5){v.x*=(radius+1.5)/h;v.z*=(radius+1.5)/h}
  if(!Number.isFinite(h)||v.y<0)v.set(0,0,0);
  pose(player,t,speed);cam.position.copy(v).add(unit(angle,look).multiplyScalar(5.2));cam.position.y+=1.2;cam.lookAt(v.x,v.y+1,v.z);
  cam.updateMatrixWorld();const shown=[];
  pads.forEach((g,i)=>{const q=g.position.clone();q.y=2.56;if(q.distanceTo(cam.position)>radius+8)return;q.project(cam);
   if(q.z<1&&q.z>0&&Math.abs(q.x)<.88&&Math.abs(q.y)<.88&&!shown.some(p=>Math.abs(q.x-p.x)*host.clientWidth<245&&Math.abs(q.y-p.y)*host.clientHeight<80))shown.push({x:q.x,y:q.y,i})});
  opt.labels(shown)
 }
 function tick(now){
  frame=requestAnimationFrame(tick);if(document.hidden||!visible||freeze||now-last<1000/fps-1)return;
  const delta=now-last,dt=Math.min(.06,delta/1000);last=now;if(!start)start=now;
  let t=(now-start)/1000,f=1-Math.exp(-7*dt);
  if(delta>58&&++slow===28&&opt.quality==='Auto'){renderer.setPixelRatio(.78);fps=24;clouds.visible=false}
  if(opt.fast)t=2.4;
  stars.rotation.z=t*.009;
  if(walking)move(t,dt);
  else{
   if(!points.size&&now>idle&&!opt.fast)aim-=dt*.041;
   yaw=mix(yaw,aim,f);tilt=mix(tilt,pitch,f);planet.rotation.y=yaw;root.rotation.x=tilt;
   clouds.rotation.y=yaw+.056*t;orbit.rotation.y=t*.16;
   distance=mix(distance,zoom,opt.intro&&t<3?dt*1.17:f);
   cam.position.set(0,0,distance/Math.min(cam.aspect,1));cam.lookAt(0,0,0);
   towns.forEach(({g,skyline})=>{skyline.visible=g.getWorldPosition(V()).z>-.95});
   pose(guide,t);
   const chat=document.querySelector('#worldChat');
   guide.head.rotation.z=chat?.classList.contains('ai-thinking')?.2*Math.sin(t*5):chat?.querySelector('textarea:focus,input:focus')?-.18:0;
   guide.body.position.set(-2.56,-2.56+.11*Math.sin(t*2)-(opt.intro?Math.max(0,3-t)*3:0),1.55);guide.body.scale.setScalar(.97);guide.body.rotation.y=.42;
   guide.body.rotation.z=.05*Math.cos(t*2);
   water.color.setHSL(.565+.012*Math.sin(t),.89,night?.23:.38);
  }
  for(const m of spins)if(m.parent)m.rotation.y=t;
  flags.forEach(m=>m.rotation.y=Math.sin(t*5)*.41);leaves.forEach(m=>m.rotation.z=Math.sin(t*2)*.074);fish.forEach(m=>m.position.x=Math.sin(t)*.29);
  if(!walking){
   cam.updateMatrixWorld();
   const labels=[];
   for(const [i,town] of towns.entries()){
    const pos=town.g.getWorldPosition(V());
    if(pos.z<1.7)continue;
    pos.multiplyScalar(1.23).project(cam);
    const x=pos.x,y=pos.y-.35;
    if(Math.abs(x)<.74&&Math.abs(y)<.82&&!labels.some(p=>Math.abs(x-p.x)*host.clientWidth<275&&Math.abs(y-p.y)*host.clientHeight<85))labels.push({x,y,i})
   }
   opt.labels(labels)
  }
  renderer.render(scene,cam)
 }
 frame=requestAnimationFrame(tick);
 return {enter,jump,stick,skip(){distance=zoom;opt.intro=false},zoom:n=>zoom=clamp(zoom+n,8,17),
 focus(i){const [a,b]=positions[i];aim=yaw+Math.atan2(Math.sin(-a-yaw),Math.cos(-a-yaw));pitch=b;zoom=12.65;idle=performance.now()+18000;if(opt.fast){yaw=aim;tilt=b;distance=zoom}},
 destroy(){cancelAnimationFrame(frame);off.forEach(f=>f());ro.disconnect();io.disconnect();release(scene);stars.dispose();[...Object.values(geo),...Object.values(mats)].forEach(o=>o.dispose());renderer.dispose();renderer.forceContextLoss();canvas.remove()}}
}
