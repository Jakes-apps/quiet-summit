{
const $=id=>document.getElementById(id),LS=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},PUT=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
let T=null,M=null,top0=null,main=null,mainStart=null,R=null,tool=null,layer='ter',flat=false,job=0;
let S={kind:'quiet',start:null,via:[],avoid:[],fixed:null,camps:[]},SP=null,TR=null,undo=[],redo=[],cache={};
const ex=1.25,PWA=document.documentElement.dataset.pwa==='1';let me=null;

// ---------- 3D scene ----------
const cv=$('gl'),view=$('view');let gl=null;
try{gl=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:false})}catch{}
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,60,90000);
let ctl=gl?new THREE.OrbitControls(cam,cv):null,mesh,skirt,tex,line,ghost,lineD,ghostD,dots=new THREE.Group(),probe,dirty=true;
scene.add(dots);
if(ctl){ctl.enableDamping=!matchMedia('(prefers-reduced-motion:reduce)').matches;ctl.dampingFactor=.12;ctl.minDistance=1200;ctl.maxDistance=34000;ctl.maxPolarAngle=1.5;ctl.screenSpacePanning=false;ctl.addEventListener('change',()=>dirty=true);let q;ctl.addEventListener('end',()=>{clearTimeout(q);q=setTimeout(drawRoute,120)})}
const P3=(p,up=0)=>new THREE.Vector3((p.x-MID)*CELL,(T.at(p.x,p.y)-T.min)*ex+up,(p.y-MID)*CELL);

const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],ss=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const winter=()=>{const m=(+$('date').value.slice(5,7)-1+(M&&M.lat<0?6:0))%12;return m>=10||m<=3};
const snowy=()=>winter()&&T.at(top0.x,top0.y)>clamp(4000-Math.abs(T.lat)*45,300,3900)-350; // summit above the usual winter snow line
function paint(size){ // terrain picture: colour, relief shading, 100 m contours
  const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),im=g.createImageData(size,size),d=im.data,k=(N-1)/size;
  const tl=clamp(4000-Math.abs(T.lat)*45,300,3900),sn=winter()?tl-350:tl+1100;
  const F=[70,102,66],V=[158,177,112],A=[186,184,124],K=[158,150,140],W=[247,249,251],L=[86,158,190];
  for(let py=0;py<size;py++)for(let px=0;px<size;px++){
    const x=px*k,y=py*k,h=T.at(x,y),hx=(T.at(x+.9,y)-T.at(x-.9,y))/(1.8*CELL),hy=(T.at(x,y+.9)-T.at(x,y-.9))/(1.8*CELL),gr=Math.hypot(hx,hy),sl=Math.atan(gr)/RAD,i=(py*size+px)*4;
    const X0=Math.min(x|0,N-2),Y0=Math.min(y|0,N-2),fu=x-X0,fv=y-Y0,li=Y0*N+X0,lk=(T.lake[li]*(1-fu)+T.lake[li+1]*fu)*(1-fv)+(T.lake[li+N]*(1-fu)+T.lake[li+N+1]*fu)*fv>.5;let q;
    if(layer==='slo'){q=[238,240,232];q=mix(q,[250,221,96],ss(24,29,sl));q=mix(q,[240,140,40],ss(29,34,sl));q=mix(q,[205,40,50],ss(34,40,sl));q=mix(q,[92,30,90],ss(42,50,sl))}
    else{const n=(Math.sin(x*.31+Math.sin(y*.23)*2)+Math.cos(y*.37+Math.sin(x*.19)*2))*28;
      {const li=Math.round(y)*N+Math.round(x),ld=T.land?T.land[li]:0;if(T.field&&T.land){q=ld===2?F:T.field[li]||(ld===0&&h<T.line)?[206,204,142]:mix(V,A,.6)}else q=mix(V,F,ss(7,15,sl))}q=mix(q,A,ss(tl-120,tl+60,h+n));q=mix(q,K,Math.max(ss(34,43,sl),ss(tl+350,tl+800,h+n)));q=mix(q,W,ss(sn-150,sn+250,h+n)*(1-.75*ss(38,50,sl)))}
    if(lk)q=L;
    let sh=lk?1:clamp(.8+(hx*.62+hy*.62+.0)*.62/Math.sqrt(1+gr*gr)+.17/Math.sqrt(1+gr*gr),.42,1.18);if(layer==='slo')sh=.55+sh*.45;
    if(!lk&&gr>.03){const w=gr*k*CELL,m=((h%100)+100)%100,e=Math.min(m,100-m)/w,maj=Math.round(h/100)%5===0,a=clamp((maj?1.05:.7)-e,0,1)*(maj?.55:.3);q=mix(q,[110,62,30],a)}
    d[i]=clamp(q[0]*sh,0,255);d[i+1]=clamp(q[1]*sh,0,255);d[i+2]=clamp(q[2]*sh,0,255);d[i+3]=255}
  g.putImageData(im,0,0);
  if(T.streams){const z=size/(N-1);g.strokeStyle='#4f93b8';g.lineWidth=size/800;g.beginPath();for(const w of T.streams)w.forEach((p,i)=>g[i?'lineTo':'moveTo'](p.x*z,p.y*z));g.stroke()}
  if(T.osm){const z=size/(N-1);if(T.osm.lanes){g.strokeStyle='#fffdf2';g.lineWidth=size/520;g.beginPath();for(const l of T.osm.lanes)l.forEach((p,i)=>g[i?'lineTo':'moveTo'](p.x*z,p.y*z));g.stroke()}g.lineWidth=size/900;for(const w of T.osm.ways){g.strokeStyle=w.lift?'#111':'#7a2a10';g.setLineDash(w.lift?[]:[size/200,size/300]);g.beginPath();w.pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](p.x*z,p.y*z));g.stroke()}g.setLineDash([]);g.fillStyle='#111';for(const p of T.osm.huts)g.fillRect(p.x*z-4,p.y*z-4,8,8)}
  return c;
}
function repaint(){if(!gl||!T)return;if(tex)tex.dispose();tex=new THREE.CanvasTexture(paint(1200));tex.anisotropy=4;if(mesh){mesh.material.map=tex;mesh.material.needsUpdate=true}dirty=true}
function buildMesh(){
  if(!gl)return;for(const o of[mesh,skirt])if(o){scene.remove(o);o.geometry.dispose()}
  const pos=new Float32Array(N*N*3),uv=new Float32Array(N*N*2),ix=[];
  for(let r=0;r<N;r++)for(let c=0;c<N;c++){const i=r*N+c;pos.set([(c-MID)*CELL,(T.h[i]-T.min)*ex,(r-MID)*CELL],i*3);uv.set([c/(N-1),1-r/(N-1)],i*2);if(r<N-1&&c<N-1)ix.push(i,i+N,i+1,i+1,i+N,i+N+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(ix);
  mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial());scene.add(mesh);
  const sp=[],si=[],ring=[];for(let c=0;c<N;c++)ring.push([c,0]);for(let r=1;r<N;r++)ring.push([N-1,r]);for(let c=N-2;c>=0;c--)ring.push([c,N-1]);for(let r=N-2;r>=0;r--)ring.push([0,r]);
  ring.forEach(([c,r],i)=>{const x=(c-MID)*CELL,z=(r-MID)*CELL;sp.push(x,(T.h[r*N+c]-T.min)*ex,z,x,-450,z);if(i<ring.length-1){const a=i*2;si.push(a,a+1,a+2,a+2,a+1,a+3)}});
  const s=new THREE.BufferGeometry();s.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));s.setIndex(si);skirt=new THREE.Mesh(s,new THREE.MeshBasicMaterial({color:0x6d6257,side:THREE.DoubleSide}));scene.add(skirt);
  repaint();home();
}
function home(){
  if(!ctl)return;const t=P3(top0),a=S.start?Math.atan2(S.start.x-top0.x,S.start.y-top0.y):.6,d=(innerWidth<820?1.25:1)*(view.clientWidth<view.clientHeight?17500:13500);
  if(flat){ctl.target.set(0,0,0);cam.position.set(0,view.clientWidth<view.clientHeight?26000:20500,1);ctl.enableRotate=false}
  else{ctl.enableRotate=true;ctl.target.set(t.x+Math.sin(a)*1500,t.y*.55,t.z+Math.cos(a)*1500);cam.position.set(t.x+Math.sin(a+.35)*d*.86,t.y*.5+d*.5,t.z+Math.cos(a+.35)*d*.86)}
  ctl.mouseButtons.LEFT=flat?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE;ctl.touches.ONE=flat?THREE.TOUCH.PAN:THREE.TOUCH.ROTATE;ctl.update();dirty=true;drawRoute();
}
class Curve extends THREE.Curve{constructor(v){super();this.v=v}getPoint(t){const f=t*(this.v.length-1),i=Math.min(f|0,this.v.length-2);return this.v[i].clone().lerp(this.v[i+1],f-i)}}
function drawRoute(){
  if(!gl)return;for(const o of[line,ghost,lineD,ghostD])if(o){scene.remove(o);o.geometry.dispose()}line=ghost=lineD=ghostD=null;
  while(dots.children.length)dots.remove(dots.children[0]);
  if(!R)return dirty=true;
  const rad=clamp(cam.position.distanceTo(ctl.target)*.0026,6,60);
  const tube=(pts,col)=>{const v=pts.map(p=>P3(p,rad*1.2)),g=new THREE.TubeGeometry(new Curve(v),Math.min(v.length*2,500),rad,5,false);
    const a=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:col})),b=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:col,depthTest:false,transparent:true,opacity:.28}));b.renderOrder=2;scene.add(a,b);return[a,b]};
  [line,ghost]=tube(R.up.pts,0xd4002a);if(R.other)[lineD,ghostD]=tube(R.down.pts,0x0b3f8f);
  const dot=(p,col,s)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(rad*s,14,10),new THREE.MeshBasicMaterial({color:col,depthTest:false}));m.position.copy(P3(p,rad));m.renderOrder=3;dots.add(m);return m};
  dot(S.start,0xffffff,2.6);dot(top0,0xffd21f,2.6);for(const p of S.via)dot(p,0xd4002a,2.6);for(const p of S.avoid)dot(p,0x17211d,3);for(const p of S.camps)dot(p,0xffd21f,3);
  if(me&&T.inside(me))dot(me,0x1a73e8,3);probe=dot(top0,0xffffff,2.2);probe.visible=false;dirty=true;
}
function resize(){if(!gl)return;const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return;gl.setPixelRatio(Math.min(devicePixelRatio,2));gl.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();dirty=true}
const roView=new ResizeObserver(resize);roView.observe(view);
const v=new THREE.Vector3();
function place(el,p){v.copy(P3(p,60)).project(cam);const on=v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1;el.style.visibility=on?'visible':'hidden';if(on)el.style.transform=`translate(${(v.x+1)/2*view.clientWidth}px,${(1-v.y)/2*view.clientHeight-12}px) translate(-50%,-100%)`}
const spin=on=>{if(!ctl)return;ctl.autoRotate=on;ctl.autoRotateSpeed=ctl.enableDamping?.3:2.2;if(!on){const d=ctl.enableDamping;ctl.enableDamping=false;ctl.update();ctl.enableDamping=d}$('v360').setAttribute('aria-pressed',on);if(on){if(flat){flat=false;press('v3','v2');home()}$('hint').textContent='Turning all the way round. Touch the mountain to stop.'}};
$('v360').onclick=()=>spin(!ctl||!ctl.autoRotate);cv.addEventListener('pointerdown',()=>{if(ctl&&ctl.autoRotate){spin(false);setTool(tool)}},true);
function frame(){requestAnimationFrame(frame);if(!gl)return;ctl.update();if(!dirty||!T||!mesh)return;dirty=false;gl.render(scene,cam);place($('fTop'),top0);if(S.start)place($('fStart'),S.start);for(const f of flags)place(f.el,f.p)}

// ---------- pointer: tap to place, drag points ----------
const ray=new THREE.Raycaster();
function pick(e){const b=cv.getBoundingClientRect();ray.setFromCamera({x:(e.clientX-b.left)/b.width*2-1,y:1-(e.clientY-b.top)/b.height*2},cam);
  const o=ray.ray.origin,d=ray.ray.direction,f=t=>{const p={x:(o.x+d.x*t)/CELL+MID,y:(o.z+d.z*t)/CELL+MID};return{p,in:p.x>=1&&p.y>=1&&p.x<=N-2&&p.y<=N-2,y:o.y+d.y*t}};
  let a=0;for(let t=0;t<70000;t+=30){const q=f(t);if(q.in&&q.y<=(T.at(q.p.x,q.p.y)-T.min)*ex){let lo=a,hi=t;for(let i=0;i<10;i++){const m=(lo+hi)/2,z=f(m);if(z.in&&z.y<=(T.at(z.p.x,z.p.y)-T.min)*ex)hi=m;else lo=m}return f(hi).p}a=t}return null}
function handle(e){const b=cv.getBoundingClientRect(),L=[['start',0,S.start],...S.via.map((p,i)=>['via',i,p]),...S.avoid.map((p,i)=>['avoid',i,p]),...S.camps.map((p,i)=>['camps',i,p])];let best=null,bd=e.pointerType==='touch'?26:16;
  for(const h of L){if(!h[2])continue;v.copy(P3(h[2],20)).project(cam);const d=Math.hypot((v.x+1)/2*b.width-(e.clientX-b.left),(1-v.y)/2*b.height-(e.clientY-b.top));if(d<bd){bd=d;best=h}}return best}
let drag=null,down=null;
cv.addEventListener('pointerdown',e=>{if(!T||!R)return;down={x:e.clientX,y:e.clientY,n:(down&&down.live?2:1),live:true};const h=handle(e);if(h){drag={h,moved:false};ctl.enabled=false;cv.setPointerCapture(e.pointerId)}},true);
cv.addEventListener('pointermove',e=>{if(!drag)return;if(Math.hypot(e.clientX-down.x,e.clientY-down.y)<6&&!drag.moved)return;const p=pick(e);if(!p)return;if(!drag.moved){drag.moved=true;push()}
  const[k,i]=drag.h;if(k==='start'){S.start=p}else if(k==='camps'){const o=S.camps[i];S.camps=S.camps.map(c=>near2(c,o)?{...c,...p,hut:undefined}:c)}else S[k][i]=p;if(k==='start')S.fixed=null;else if(k!=='camps'){S.kind='own';S.fixed=null}const c=dots.children[k==='start'?0:k==='via'?2+i:2+S.via.length+(k==='camps'?S.avoid.length:0)+i];if(c)c.position.copy(P3(p,30));dirty=true});
addEventListener('pointerup',e=>{const d=down;if(d)d.live=false;if(drag){const g=drag;drag=null;ctl.enabled=true;if(g.moved){if(g.h[0]==='start')moveStart(S.start);solve()}else if(g.h[0]==='camps'){let q=0;for(let z=0;z<g.h[1];z++)q+=S.camps[z].n;const el=$('day'+q);if(el)el.scrollIntoView({block:'center'})}else if(g.h[0]!=='start'){push();S[g.h[0]].splice(g.h[1],1);S.fixed=null;say('Point removed.');solve()}return}
  if(!d||e.target!==cv||d.n>1||Math.hypot(e.clientX-d.x,e.clientY-d.y)>7||!T||!R)return;
  const p=pick(e);if(!p)return;
  if(!tool){$('hint').textContent=`${Math.round(T.at(p.x,p.y))} m, slope ${Math.round(T.slopeAt(p.x,p.y))}°`;return}
  if(T.lake[Math.round(p.y)*N+Math.round(p.x)]&&tool!=='avoid'){$('hint').textContent="That's water. Tap dry ground.";return}
  if(tool==='camp'){const sl=Math.round(T.slopeAt(p.x,p.y));campAt(p);$('hint').textContent=sl>10?`That ground slopes about ${sl}°. Look for somewhere flatter.`:'Camp added. Drag it to move it.';return}push();S.fixed=null;if(tool==='start')moveStart(p);else if(tool==='avoid')S.avoid.push(p);
  else{S.kind='own';let bi=0,bd=1e9;R.up.pts.forEach((q,i)=>{const z=Math.hypot(q.x-p.x,q.y-p.y);if(z<bd){bd=z;bi=i}});
    const pos=S.via.map(w=>{let b=0,m=1e9;R.up.pts.forEach((q,i)=>{const z=Math.hypot(q.x-w.x,q.y-w.y);if(z<m){m=z;b=i}});return b});let k=pos.findIndex(x=>x>bi);if(k<0)k=S.via.length;S.via.splice(k,0,p)}
  solve()});
function moveStart(p){const q=nearPark(p);S.fixed=null;if(q){S.park=q;S.start={x:q.x,y:q.y};$('hint').textContent='Start moved to '+parkName(q)+'.'}else{S.start=p;S.kind='own'}}
addEventListener('pointercancel',()=>{if(down)down.live=false;drag=null;if(ctl)ctl.enabled=true});
const snap=()=>JSON.stringify(S);
function push(){undo.push(snap());if(undo.length>60)undo.shift();redo=[];btns()}
function btns(){$('undo').disabled=!undo.length;$('redo').disabled=!redo.length}
$('undo').onclick=()=>{redo.push(snap());S=JSON.parse(undo.pop());solve()};$('redo').onclick=()=>{undo.push(snap());S=JSON.parse(redo.pop());solve()};
$('clear').onclick=()=>{push();S={kind:'quiet',start:null,via:[],avoid:[],fixed:null,camps:[]};solve()};
const HINT={start:'Tap near where you want to park. The start jumps to the closest parking.',via:'Tap a spot the route should pass. Tap a point to remove it.',avoid:'Tap a busy place to keep away from.',camp:'Tap flat ground where you want to sleep.'};
function setTool(t){tool=t;if(t!=='camp')pickNight=null;for(const[k,b]of[['start','mStart'],['via','mVia'],['avoid','mBusy'],['camp','mCamp']])$(b).setAttribute('aria-pressed',t===k);$('hint').textContent=HINT[t]||'Drag to turn, pinch or scroll to zoom. Tap for height and slope.'}
$('mStart').onclick=()=>setTool(tool==='start'?null:'start');$('mVia').onclick=()=>setTool(tool==='via'?null:'via');$('mBusy').onclick=()=>setTool(tool==='avoid'?null:'avoid');$('mCamp').onclick=()=>setTool(tool==='camp'?null:'camp');
const press=(a,b)=>{$(a).setAttribute('aria-pressed',true);$(b).setAttribute('aria-pressed',false)};
$('v3').onclick=()=>{flat=false;press('v3','v2');home()};$('v2').onclick=()=>{spin(false);flat=true;press('v2','v3');home()};
$('lTer').onclick=()=>{layer='ter';press('lTer','lSlo');repaint()};$('lSlo').onclick=()=>{layer='slo';press('lSlo','lTer');repaint();$('hint').textContent='Yellow from 27°, orange from 32°, red from 37°, purple from 45°.'};

// ---------- routing ----------
const opt=()=>({pace:$('pace').value,ground:$('ground').value,breaks:!!$('breaks').value,date:$('date').value||today(),start:$('start').value||'07:30',pop:M.lift?.95:M.known?.8:.5,limit:+$('limit').value,load:!S.camps.length?1:S.camps.some(c=>!c.hut)?1.15:1.05});
const NAMES={quiet:['Quiet line','Keeps away from the obvious way up'],far:['Far side','A third side of the mountain'],obvious:['Obvious line','The easiest ground, so where most people go'],own:['Your line','Through the points you placed']};
function field(kind,avoidLines){let m=ones();if(T.hub.length)shy(m,T.hub,15,kind==='obvious'?0:4,[top0],8);for(const l of avoidLines)shy(m,l,17,3.2,[top0],10);if(S.avoid.length)shy(m,S.avoid,14,9);return m}
function variant(kind){ // -> up path, start to summit
  const lim=opt().limit,at=S.park,go=(res,away)=>at?{x:Math.round(at.x),y:Math.round(at.y)}:findStart(T,top0,res,away),key=[kind,lim,JSON.stringify(S.avoid),at?at.x+','+at.y:''].join('|');if(cache[key])return cache[key];
  if(kind==='obvious'){const res=search(T,top0,{rev:true,limit:lim,mult:S.avoid.length?field(kind,[]):null}),s=go(res);return cache[key]=smooth(trace(res,s))}
  const o=main,q=kind==='far'?variant('quiet'):null,res=search(T,top0,{rev:true,limit:lim,mult:field(kind,q?[o,q]:[o])});
  return cache[key]=smooth(trace(res,go(res,q?[o[0],q[0]]:[o[0]])));
}
function solve(){
  if(!T)return;const o=opt();
  const pk=S.park?S.park.x+','+S.park.y:'';
  if(S.kind==='own'&&!S.fixed&&S.start&&T.starts&&T.starts.length){S.park=S.park||nearPark(S.start);S.start={x:S.park.x,y:S.park.y}}
  if(!main||main.lim!==o.limit||main.pk!==pk){const a=S.avoid;S.avoid=[];main=variant('obvious');main.lim=o.limit;main.pk=pk;S.avoid=a}
  let up;
  if(S.fixed)up=S.fixed;
  else if(S.kind==='own'&&S.start)up=thru(thread([S.start,...campsOn('up'),top0],S.via),S.avoid.length?field('own',[]):null,o);
  else{if(S.kind==='own')S.kind='quiet';up=variant(S.kind);if(S.auto){delete S.auto;if(S.kind==='quiet'){const u=measure(T,up),e=estimate(T,u,measure(T,[...up].reverse()),o);if(e.tech>=4||e.max>=45||e.total>14||crossing(u.pts)>250&&crossing(measure(T,variant('obvious')).pts)<crossing(u.pts)-150){S.kind='obvious';up=variant('obvious')}}}S.start=up[0];if(campsOn('up').length)up=thru([up[0],...campsOn('up'),top0],S.kind==='obvious'?null:field(S.kind,[main]),o)}
  if(up.length<2)up=[S.start,{x:S.start.x+.5,y:S.start.y},top0];
  let dn=[...up].reverse(),other=false;
  const dc=S.fixed?[]:campsOn('down');
  if($('loop').checked||dc.length){dn=thru([top0,...dc,S.start],$('loop').checked?field('quiet',[up]):S.avoid.length?field('own',[]):null,o);other=true}
  R={up:measure(T,up),down:measure(T,dn),other};update();drawRoute();btns();stash();campFlags();
}
const nearPark=p=>{let b=null,d=1e9;for(const q of T.starts||[]){const e=Math.hypot(q.x-p.x,q.y-p.y);if(e<d){d=e;b=q}}return b};
const here=()=>{const p=T&&S.start&&nearPark(S.start);return p&&Math.hypot(p.x-S.start.x,p.y-S.start.y)<2?p:null}; // the car park in use
const campsOn=k=>S.camps.filter(c=>c.side===k).map(c=>({x:c.x,y:c.y}));
function thread(line,extra){ // slot each stop into the line where it adds the least distance
  const l=[...line],d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);for(const p of extra){let k=1,b=1e9;for(let i=1;i<l.length;i++){const v=d(l[i-1],p)+d(p,l[i])-d(l[i-1],l[i]);if(v<b){b=v;k=i}}l.splice(k,0,p)}return l}
function thru(pts,mult,o){const out=[];for(let i=1;i<pts.length;i++){const g=trace(search(T,pts[i],{rev:true,limit:o.limit,mult,dst:pts[i-1]}),pts[i-1]);out.push(...(i>1?g.slice(1):g))}return smooth(out)}
// ---------- numbers and panel ----------
const fmtKm=m=>(m/1000).toFixed(1)+' km';let E=null,Q=null,D=null;
const G={earth:(la,lo,z,d=6000,h=0,t=65)=>`https://earth.google.com/web/@${la.toFixed(6)},${lo.toFixed(6)},${Math.round(z)}a,${d}d,35y,${Math.round((h%360+360)%360)}h,${t}t,0r`,
  // camp view: close in, looking towards the summit
  camp:p=>G.earth(...T.toLL(p),T.at(p.x,p.y),900,Math.atan2(top0.x-p.x,p.y-top0.y)/RAD,75),dir:p=>{const h=nearPark(p),[a,b]=h&&h.lat&&Math.hypot(h.x-p.x,h.y-p.y)<2?[h.lat,h.lon]:T.toLL(p);return`https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${a.toFixed(5)},${b.toFixed(5)}`},at:(a,b)=>`https://www.google.com/maps/@?api=1&map_action=map&center=${a.toFixed(5)},${b.toFixed(5)}&zoom=14&basemap=satellite`,find:n=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(n)};
function update(){
  const o=opt();E=estimate(T,R.up,R.down,o);Q=quiet(T,R.up,main,o);TR=S.camps.length?trip(o):null;if(TR){const st=(v,a)=>1+a.filter(x=>v>=x).length;E.effort=Math.max(...TR.map(d=>Math.max(st(d.up,[400,800,1300,1900]),st(d.walk,[3,5.5,8,11]))));E.grade=clamp(Math.max(E.tech+(o.ground==='snow'?1:0),E.effort),1,5)}const longest=TR?Math.max(...TR.map(d=>d.walk)):E.total;
  $('tUp').textContent=dur(E.tUp);$('tDn').textContent=dur(E.tDn);
  $('facts').innerHTML=[[fmtKm(E.dist),TR?'in total':'there and back'],[Math.round(E.asc)+' m','climbing'],TR?[TR.length+' days',(TR.length-1)+(TR.length>2?' nights':' night')+' out']:[dur(E.total),'with 30 min on top']].map(a=>`<div><b>${a[0]}</b><span class="small">${a[1]}</span></div>`).join('');
  const[la,lo]=T.toLL(top0);
  $('links').innerHTML=`<a class="btn" target="_blank" rel="noopener" href="${G.earth(la,lo,T.at(top0.x,top0.y),6000,Math.atan2(top0.x-S.start.x,S.start.y-top0.y)/RAD)}">Google Earth 360°</a><a class="btn" target="_blank" rel="noopener" href="${G.at(la,lo)}">Google Maps</a><a class="btn" target="_blank" rel="noopener" href="${G.dir(S.start)}">${here()&&here().kind==='park'?'Drive to parking':'Drive to start'}</a>`;parkUI();
  $('opts').innerHTML=[...(S.kind==='own'?['own']:[]),'quiet','far','obvious'].map(k=>{let e,q,x;if(k===S.kind){e=E;q=Q;x=crossing(R.up.pts)}else{const p=variant(k),u=measure(T,p);x=crossing(u.pts);e=estimate(T,u,measure(T,[...p].reverse()),o);q=quiet(T,u,main,o)}
    return`<button data-k="${k}" aria-pressed="${k===S.kind}"><b>${NAMES[k][0]}</b><b>${dur(e.tUp)}</b><span>${x>=150?`May cross ${Math.round(x/50)*50} m of farmland`:NAMES[k][1]}</span><span>quiet ${q.score}/10</span></button>`}).join('');
  const hard=E.tech>=4||E.max>=45||longest>14;$('stop').hidden=!hard;if(hard)$('stop').textContent=E.tech>=4||E.max>=45?'Do not follow this line as drawn. The ground is too steep for a route worked out from terrain alone. Use an established climbing route, or a guide.':TR?'One of these days is over 14 hours of walking. Add a camp or pick a shorter route.':'This is too long for one day. Camp on the way, pick a shorter route or start higher.';
  $('lvl').textContent=LEVELS[E.grade-1][0].toLowerCase();$('meter').innerHTML=[1,2,3,4,5].map(i=>`<i class="${i<=E.grade?'on':''}"></i>`).join('');$('meter').setAttribute('aria-label',`Level ${E.grade} of 5`);
  $('who').textContent=`Level ${E.grade} of 5. ${LEVELS[E.grade-1][1]}`;
  $('why').textContent=`Steepest ground is about ${Math.round(E.max)}°, and the hard parts sit around ${Math.round(E.p95)}°. You climb ${Math.round(E.asc)} m over ${dur(TR?TR.reduce((a,d)=>a+d.walk,0):E.tUp+E.tDn)} of walking${TR?` in ${TR.length} days, rated on the hardest day`:''}${o.ground==='snow'?', and snow adds a level':''}.`;
  $('qs').textContent=Q.score+' out of 10';
  const bits=[Q.share>.6?'This follows the obvious way up.':Q.share>.25?`About ${Math.round(Q.share*100)}% of the climb is close to the obvious way up.`:'Almost none of the climb is near the obvious way up.'];
  if(M.lift)bits.push('A lift runs up this mountain, so expect company near the top.');
  bits.push(Q.wk===1?'Weekends are busier; a weekday helps.':'Weekdays are quieter.');if(Q.hr===1)bits.push('Starting before 7:00 would help most.');if(S.kind!=='obvious'&&!T.osm)bits.push('Expect rough ground with no marked trail in places.');
  $('qwhy').textContent=bits.join(' ');
  if(TR)tripDay(o);else{$('day').hidden=false;day(o)}
  prof();campUI();gearUI();landUI();
}
// ---------- days: a trip is a list of nights plus the day you go over the top ----------
const HM=s=>{const m=/^(\d\d):(\d\d)$/.exec(s||'');return m?+m[1]+m[2]/60:7},near2=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<1.5;
const dayOf=i=>({w:'07:00',b:0,p:20,t:30,...((S.days||[])[i]||{})});
function setDay(i,v){S.days=S.days||[];for(let k=0;k<=i;k++)S.days[k]=S.days[k]||null;S.days[i]={...(S.days[i]||{}),...v}}
const nights=()=>S.camps.flatMap(c=>Array.from({length:c.n},()=>({x:c.x,y:c.y,hut:c.hut,side:c.side})));
const sumDay=()=>nights().filter(c=>c.side==='up').length; // index of the summit day
function setNights(l,k){k=clamp(k,0,l.length);S.camps=[];l.forEach((c,i)=>{const side=i<k?'up':'down',q=S.camps[S.camps.length-1];if(q&&q.side===side&&near2(q,c))q.n++;else S.camps.push({x:c.x,y:c.y,hut:c.hut,n:1,side})})}
function places(){const l=[];for(const c of S.camps){const q=l.find(p=>near2(p,c));if(q)q.n+=c.n;else l.push({...c})}let i=0;for(const p of l)p.name=p.hut||'Camp '+(++i);return l}
const nameOf=c=>(places().find(p=>near2(p,c))||{name:'Camp'}).name;
function trip(o){
  const near=(m,p,from)=>{let b=from,d=1e9;for(let i=from;i<m.pts.length;i++){const q=m.pts[i],e=Math.hypot(q.x-p.x,q.y-p.y);if(e<d-1e-6){d=e;b=i}}return b};
  const base=PACE[o.pace]*GROUND[o.ground]*(o.breaks?7/6:1)*(1+Math.max(0,(R.up.pts[R.up.pts.length-1].z-2500)/100)*.01);
  const days=[],end=R.up.pts.length-1;let leg=0,at=0,from='the car',prev=null,n=0;
  const part=(k,a,b,f)=>{const p=(k?R.down:R.up).pts.slice(a,b+1);if(p.length<2)return{dist:0,up:0,dn:0,t:0};const q=measure(T,p);return{...q,t:din(q.dist/1000,q.up,q.dn)*f}};
  const add=d=>{const dt=new Date(o.date+'T12:00');dt.setDate(dt.getDate()+n++);const iso=dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0'),z=sun(iso,T.lat,T.lon),off=offset(iso,T.lon,M.tz),lt=v=>((v+off)%24+24)%24;
    days.push({...d,label:dt.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}),none:z.none,set:z.none?null:lt(z.set),rise:z.none?null:lt(z.rise)})};
  const go=(k,i,to,camp)=>{const v=dayOf(n),stay=prev&&camp&&near2(prev,camp),f=base*(stay?1:o.load||1),pk=stay||!prev||prev.hut?0:v.p/60; // a light pack when the tent stays up
    const wake=prev?HM(v.w):null,leave=prev?wake+v.b/60+pk:HM(o.start),over=leg===0&&k===1,stop=over?v.t/60:0;
    const a=over?part(0,at,end,f):part(k,at,i,f),b=over?part(1,0,i,f):{dist:0,up:0,dn:0,t:0},top=over?leave+a.t:null,walk=a.t+b.t;
    add({from,to,camp,stay,wake,brk:v.b,pk:pk*60,stop:stop*60,walk,leave,top,arrive:leave+walk+stop,dist:a.dist+b.dist,up:a.up+b.up,dn:a.dn+b.dn,downT:b.t});leg=k;at=i;from=to;prev=camp};
  for(const c of S.camps){const k=c.side==='down'?1:0,nm=nameOf(c);go(k,near(k?R.down:R.up,c,k===leg?at:0),nm,c);
    for(let q=1;q<c.n;q++){const w=HM(dayOf(n).w);add({from:nm,to:nm,camp:c,rest:1,stay:true,wake:w,walk:0,leave:w,top:null,dist:0,up:0,dn:0,arrive:w})}}
  go(1,R.down.pts.length-1,'the car',null);return days;
}
function dayNotes(d,i){ // things to know about one day: [serious?, text]
  const w=[];if(d.rest)return w;
  if(d.none==='dark')w.push([1,'The sun does not rise. This needs winter skills and head torches.']);
  else if(d.set!==null){if(d.arrive>d.set)w.push([1,`You'd finish ${dur(d.arrive-d.set)} after sunset. Start earlier or make it shorter.`]);else if(d.arrive>d.set-1)w.push([1,'You finish less than an hour before sunset. Start earlier or make it shorter.']);if(d.leave<d.rise-.1)w.push([0,`You set off ${dur(d.rise-d.leave)} before sunrise, so take a head torch.`])}
  if(d.top!==null&&d.set!==null&&d.set-1-d.downT>d.leave)w.push([0,`Turn round by <b>${hhmm(d.set-1-d.downT)}</b> wherever you are, to reach ${esc(d.to)} an hour before dark.`]);
  if(d.walk>8&&d.walk<=14)w.push([0,`That's ${dur(d.walk)} of walking. Another camp would split it.`]);
  return w;
}
function tripDay(o){
  $('day').hidden=true;const w=[],k=TR.findIndex(d=>d.top!==null),sd=TR[k],last=TR[TR.length-1];
  $('dayTx').innerHTML=`Your ${TR.length} days start on <b>${esc(TR[0].label)}</b>. You reach the summit on day ${k+1} at about <b>${hhmm(sd.top)}</b> and get back to the car on day ${TR.length} at about <b>${hhmm(last.arrive)}</b>. <a href="#" id="toDays">Change each day</a>`;
  $('toDays').onclick=e=>{e.preventDefault();$('camp').scrollIntoView({block:'start'})};
  if((snowy()||o.ground==='snow')&&E.ava>50)w.push([1,`${fmtKm(E.ava)} of this route is on slopes of 30° or more, where avalanches start. Check the <a href="https://www.avalanches.org" target="_blank" rel="noopener">avalanche bulletin</a> every day.`]);
  if(E.max>=40)w.push([1,'Parts are steeper than 40°. Real cliffs may hide here, so check the line on Google Maps and an official map.']);
  let hi=0;for(const c of S.camps)hi=Math.max(hi,T.at(c.x,c.y));if(hi>2500)w.push([0,`You sleep at up to ${Math.round(hi)} m. Gain sleeping height slowly at altitude. Headache or nausea means go down.`]);
  w.push([0,TR.length>3?`Check a fresh forecast before each day, and arrange check-ins with someone at home for the ${TR.length} days.`:'Leave your plan and camp positions with someone who will raise the alarm.']);
  $('warn').innerHTML=w.map(x=>`<li class="${x[0]?'bad':''}">${x[1]}</li>`).join('');
  D={s:TR[0].leave,top:sd.top,back:last.arrive,turn:sd.set===null?null:sd.set-1-sd.downT,sd:k,warn:[...TR.flatMap((d,i)=>dayNotes(d,i).map(x=>[x[0],`Day ${i+1}: ${x[1]}`])),...w]};
}
function steps(d){ // [time, what] for one day
  if(d.rest)return[[hhmm(d.wake),'Wake up'],['',d.camp.hut?'Rest day at the hut.':'Rest day. The tent stays where it is.']];
  const l=[];if(d.wake!==null){l.push([hhmm(d.wake),'Wake up']);if(d.brk)l.push([hhmm(d.wake),`Breakfast, ${d.brk} min`]);if(d.pk)l.push([hhmm(d.wake+d.brk/60),`Pack up camp, ${Math.round(d.pk)} min`])}
  l.push([hhmm(d.leave),`Leave ${d.from}${d.stay?d.camp.hut?' with a light pack':' with a light pack, tent stays up':''}`]);if(d.top!==null)l.push([hhmm(d.top),`Summit${d.stop?`, ${Math.round(d.stop)} min on top`:''}`]);
  l.push([hhmm(d.arrive)+(d.arrive>=24?' +1':''),d.to==='the car'?'Back at the car':`Arrive at ${d.to}${d.camp&&!d.camp.hut&&!d.stay?' and set up':''}`]);return l;
}
function day(o){
  const off=offset(o.date,T.lon,M.tz),[h,m]=o.start.split(':').map(Number),s=h+m/60,top=s+E.tUp,back=s+E.total,z=sun(o.date,T.lat,T.lon);
  const rise=z.none?null:((z.rise+off)%24+24)%24,set=z.none?null:((z.set+off)%24+24)%24;
  const limit=z.none?null:set-1,turn=limit===null?null:limit-E.tDn;D={s,top,back,rise,set,turn,none:z.none};
  const b=(a,c,col,t=0,g=0)=>`<i style="left:${clamp(a/24*100,0,100)}%;width:${clamp((Math.min(c,24)-a)/24*100,0,100)}%;background:${col};top:${t}px;bottom:${g}px"></i>`;
  $('day').innerHTML=(z.none==='light'?b(0,24,'#a9d3ea'):z.none?'':b(rise,set,'#a9d3ea'))+b(s,top,'#d4002a',9,9)+b(top,top+E.stop,'#ffd21f',9,9)+b(top+E.stop,back,'#0b3f8f',9,9);
  $('dayTx').innerHTML=`Leave ${o.start}, summit about <b>${hhmm(top)}</b>, back about <b>${hhmm(back)}${back>=24?' next day':''}</b>. ${z.none==='dark'?'The sun does not rise on this date.':z.none?'The sun does not set on this date.':`Daylight ${hhmm(rise)} to ${hhmm(set)}${M.tz?'':', approximate local time'}.`}`;
  const w=[];
  if(z.none==='dark')w.push([1,'There is no daylight on this date. This needs winter skills, headlamps and an experienced party.']);
  else if(!z.none){if(back>set)w.push([1,`You would finish ${dur(back-set)} after sunset. ${turn-E.tUp>=rise-.5?`Leave by ${hhmm(turn-E.tUp-E.stop)} to be down an hour before dark.`:'This route does not fit in daylight on this date. Pick a shorter one or a longer day.'}`]);else if(turn!==null&&top>turn)w.push([1,`To be down an hour before dark you need to turn round by <b>${hhmm(turn)}</b>, before you'd reach the top. Leave by ${hhmm(turn-E.tUp-E.stop)} to make the summit.`]);else if(turn!==null)w.push([0,`Turn round by <b>${hhmm(turn)}</b> wherever you are, to be down an hour before dark.`]);if(s<rise-.3)w.push([0,`The first ${dur(rise-s)} is in the dark. Take a headlamp.`])}
  if((snowy()||o.ground==='snow')&&E.ava>50)w.push([1,`${fmtKm(E.ava)} of this route is on slopes of 30° or more, where avalanches start. Check the <a href="https://www.avalanches.org" target="_blank" rel="noopener">avalanche bulletin</a> first, and also look at the slopes above you.`]);
  if(E.max>=40)w.push([1,'Parts are steeper than 40°. Real cliffs may hide here, so check the line on Google Maps and an official map.']);
  if(R.up.pts[R.up.pts.length-1].z>2500)w.push([0,'The summit is above 2,500 m. Headache or nausea means go down.']);
  if(S.kind!=='obvious')w.push([0,'Quiet also means nobody nearby to help. Leave your plan with someone who will raise the alarm.']);
  D.warn=w;$('warn').innerHTML=w.map(x=>`<li class="${x[0]?'bad':''}">${x[1]}</li>`).join('');
}
const SC=s=>s<20?'#5f8f57':s<28?'#d3b13a':s<35?'#e0812b':s<42?'#c8102e':'#6a2566';
function profile(w,h,ink){
  const a=R.up.pts,b=R.down.pts,all=[...a,...b.slice(1).map(p=>({...p,d:p.d+R.up.dist}))],L=all[all.length-1].d||1;let lo=1e9,hi=0;for(const p of all){lo=Math.min(lo,p.z);hi=Math.max(hi,p.z)}
  const X=d=>54+d/L*(w-62),Y=z=>h-24-(z-lo)/((hi-lo)||1)*(h-46);let s='';const st=Math.max(1,Math.floor(all.length/160));
  for(let i=st;i<all.length+st-1;i+=st){const p=all[i-st],q=all[Math.min(i,all.length-1)];s+=`<path d="M${X(p.d).toFixed(1)} ${h-24}V${Y(p.z).toFixed(1)}L${(X(q.d)+.4).toFixed(1)} ${Y(q.z).toFixed(1)}V${h-24}Z" fill="${SC(Math.max(p.s,q.s))}"/>`}
  const t=(x,y,v,an='start')=>`<text x="${x}" y="${y}" text-anchor="${an}" font-size="13" fill="${ink}">${v}</text>`;
  s+=t(49,Y(hi)+5,Math.round(hi)+' m','end')+t(49,h-26,Math.round(lo)+' m','end')+t(54,h-6,'Start')+t(X(R.up.dist),h-6,'Summit '+fmtKm(R.up.dist),'middle')+t(w-8,h-6,'Back','end');
  return{s,all,X,Y,L};
}
let PR=null;
function prof(){const w=$('prof').clientWidth;if(!w||!R)return;PR=profile(w,170,'currentColor');$('prof').innerHTML=PR.s+'<line id="cur" y1="14" y2="146" stroke="currentColor" stroke-width="2" visibility="hidden"/>'}
const roProf=new ResizeObserver(prof);roProf.observe($('prof'));
$('prof').style.touchAction='pan-y';
$('prof').onpointermove=$('prof').onpointerdown=e=>{if(!PR)return;const x=e.clientX-$('prof').getBoundingClientRect().left,d=clamp((x-54)/($("prof").clientWidth-62),0,1)*PR.L;const p=PR.all.find(q=>q.d>=d)||PR.all[PR.all.length-1];const c=$('cur');c.setAttribute('x1',PR.X(p.d));c.setAttribute('x2',PR.X(p.d));c.setAttribute('visibility','visible');$('probe').textContent=`${fmtKm(p.d)} in: ${Math.round(p.z)} m high, ground ${Math.round(p.s)}° steep.`;if(probe){probe.visible=true;probe.position.copy(P3(p,25));dirty=true}};
$('opts').onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.k===S.kind)return;push();S={kind:b.dataset.k,start:null,via:[],avoid:S.avoid,fixed:null,camps:S.camps,days:S.days,park:S.park};solve();setTool(null)};
let wasW=null;
for(const id of['date','start','pace','ground','limit','breaks'])$(id).addEventListener('change',()=>{if(!T)return;if(id==='limit')solve();else{if(id==='date'){if(!$('date').value)$('date').value=today();const w=winter();if(w!==wasW){wasW=w;$('ground').value=snowy()?'snow':'path';repaint()}}update();stash()}});
$('loop').onchange=()=>solve();

// ---------- land: paths, roads, water and what kind of ground it is (OpenFreeMap vector tiles) ----------
async function pool(list,n,f){let i=0;await Promise.all(Array.from({length:n},async()=>{while(i<list.length)await f(list[i++])}))}
async function tileBytes(url,z,x,y){ // kept on the device under a key without the weekly map version
  const key=`https://qs.local/tile/${z}/${x}/${y}`;let c=null;try{c=await caches.open('qs-map');const m=await c.match(key);if(m)return await m.arrayBuffer()}catch{}
  const ac=new AbortController(),t=setTimeout(()=>ac.abort(),20000);
  try{const r=await fetch(url.replace('{z}',z).replace('{x}',x).replace('{y}',y),{signal:ac.signal});if(r.status===204||r.status===404)return new ArrayBuffer(0);if(!r.ok)throw Error('tile '+r.status);const b=await r.arrayBuffer();if(c)c.put(key,new Response(b.slice(0))).catch(()=>{});return b}finally{clearTimeout(t)}
}
async function terrainMap(j,t){
  const url=(await kept('ofm',7,()=>grab('https://tiles.openfreemap.org/planet'))).tiles[0];if(!/^https:\/\/tiles\.openfreemap\.org\//.test(url))throw Error('map source');
  const z=14,n=2**z,fx=lo=>(lo+180)/360*n,fy=la=>(1-Math.asinh(Math.tan(la*RAD))/Math.PI)/2*n,[n1,w1]=t.toLL({x:0,y:0}),[s1,e1]=t.toLL({x:N-1,y:N-1}),list=[];
  for(let y=Math.floor(fy(n1));y<=fy(s1);y++)for(let x=Math.floor(fx(w1));x<=fx(e1);x++)list.push([x,y]);
  const A={open:[],wet:[],wood:[],shut:[],water:[],path:[],track:[],lane:[],big:[],river:[],stream:[],lift:[]},huts=new Map(),lots=[],park=new Set(),homes=[];
  await pool(list,4,async([x,y])=>{const b=await tileBytes(url,z,((x%n)+n)%n,y);if(j!==job||t!==T||!b.byteLength)return;const L=readTile(b);
    const g=f=>f.g.map(r=>r.map(([u,v])=>t.fromLL(Math.atan(Math.sinh(Math.PI*(1-2*(y+v)/n)))/RAD,(x+u)/n*360-180))),add=(k,f)=>A[k].push(g(f));
    for(const f of L.landcover||[]){const c=f.p.class,s=f.p.subclass;if(c==='wood')add('wood',f);else if(c==='wetland')add('wet',f);else if(c==='rock'||c==='ice'||c==='sand'||c==='grass'&&/^(heath|scrub|grassland|fell|tundra)$/.test(s))add('open',f);else add('shut',f)}
    for(const f of L.landuse||[])if(/^(residential|industrial|commercial|retail|quarry|cemetery|military|railway|school|college|university|hospital|garages|pitch|stadium|zoo|theme_park|dam)$/.test(f.p.class))add('shut',f);
    for(const f of L.water||[])if(f.t===3)add('water',f);for(const f of L.waterway||[])if(f.p.brunnel!=='tunnel')add(/^(river|canal)$/.test(f.p.class)?'river':'stream',f);
    for(const f of L.building||[])for(const r of f.g){const p=t.fromLL(Math.atan(Math.sinh(Math.PI*(1-2*(y+r[0][1])/n)))/RAD,(x+r[0][0])/n*360-180);homes.push(p)}
    for(const f of L.transportation||[]){const c=f.p.class,no=f.p.access==='no'||f.p.access===false;if(f.t!==2)continue;if(c==='aerialway'){add('lift',f);continue}if(no)continue;
      if(c==='path'||c==='path_construction')add('path',f);else if(c==='track')add('track',f);else if(c==='minor'||c==='tertiary'||c==='service')add('lane',f);else if(c==='secondary'||c==='primary'||c==='trunk'||c==='motorway')add('big',f)}
    for(const f of L.poi||[]){const s=f.p.subclass,p=f.g[0]&&f.g[0][0];if(!p)continue;const la=Math.atan(Math.sinh(Math.PI*(1-2*(y+p[1])/n)))/RAD,lo=(x+p[0])/n*360-180;
      if(/^(alpine_hut|wilderness_hut)$/.test(s)&&f.p.name)huts.set(f.p.name,{...t.fromLL(la,lo),name:f.p['name:latin']||f.p.name});else if(s==='parking')lots.push({lat:la,lon:lo,tags:{name:f.p.name||''}})}
    for(const f of L.park||[])if(f.p.name&&/national_park|nature_reserve|protected_area/.test(f.p.class))park.add(f.p.name)});
  if(j!==job||t!==T)return;
  const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:true});
  const mask=(list,w)=>{g.clearRect(0,0,N,N);g.fillStyle=g.strokeStyle='#000';for(const f of list){g.beginPath();for(const r of f)r.forEach((p,i)=>g[i?'lineTo':'moveTo'](p.x+.5,p.y+.5));if(w){g.lineWidth=w;g.stroke()}else g.fill()}const d=g.getImageData(0,0,N,N).data,o=new Uint8Array(N*N);for(let i=0;i<o.length;i++)o[i]=d[i*4+3]>(w?70:110)?1:0;return o};
  const M_={};for(const k of['open','wet','wood','shut','water'])M_[k]=mask(A[k]);for(const k of['path','track','lane','big','river'])M_[k]=mask(A[k],1);const stream=mask(A.stream,.9);
  const land=new Uint8Array(N*N);let known=0;for(let i=0;i<N*N;i++){land[i]=M_.water[i]?4:M_.shut[i]?3:M_.open[i]?1:M_.wet[i]?5:M_.wood[i]?2:0;if(land[i])known++;if(M_.water[i])t.lake[i]=1}
  t.homes=new Uint8Array(N*N);for(const p of homes){const r=Math.round(p.y),q=Math.round(p.x);if(r>1&&q>1&&r<N-2&&q<N-2)for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)t.homes[(r+a)*N+q+b]=1}
  t.land=land;t.known=known/(N*N);t.ways={path:M_.path,track:M_.track,lane:M_.lane,big:M_.big};t.lane=M_.lane;t.river=M_.river;
  t.water=new Uint8Array(N*N);t.road=new Uint8Array(N*N);for(let i=0;i<N*N;i++){t.water[i]=stream[i]|M_.river[i]|M_.water[i];t.road[i]=M_.lane[i]|M_.big[i]}
  t.streams=[...A.stream,...A.river].flat();t.osm={ways:[...A.path,...A.track].flat().map(pts=>({pts})).concat(A.lift.flat().map(pts=>({pts,lift:1}))),huts:[...huts.values()].filter(h=>t.inside(h)),lanes:[...A.lane,...A.big].flat()};
  t.hub=t.osm.huts.map(h=>({x:h.x,y:h.y}));for(const w of t.osm.ways)if(w.lift){for(const p of[w.pts[0],w.pts[w.pts.length-1]])if(t.inside(p))t.hub.push(p);M.lift=true}
  t.park=[...park];t.lots=lots;landCost(t);
}
// Cost of walking on each cell. Off paths and roads, only land known to be open is free to cross.
function landCost(t){
  const roam=ruleFor(place0()).kind==='right',own=roam?5:14,hs=[];for(let i=0;i<N*N;i+=3)if(t.land[i]===1)hs.push(t.h[i]);hs.sort((a,b)=>a-b);
  t.line=hs.length>N*N*.02/3?hs[Math.floor(hs.length*.15)]:t.min+(t.max-t.min)*.4;t.thin=t.known<.12;
  const c=t.cost=new Float32Array(N*N).fill(1),f=t.field=new Uint8Array(N*N),W=t.ways;
  for(let i=0;i<N*N;i++){const l=t.land[i],low=l===0&&t.h[i]<t.line;if(l===3||t.homes[i]||low)f[i]=1;
    let v=l===3||t.homes[i]?own+4:low?(t.thin?8:own):l===2?3:l===5?2:l===0?1.3:1;
    if(W.path[i])v=.55,f[i]=0;else if(W.track[i])v=.7,f[i]=0;else if(W.lane[i])v=.75,f[i]=0;else if(W.big[i])v=1.8,f[i]=0;else if(t.river[i])v=Math.max(v,15);c[i]=v}
}
function crossing(pts){ // metres over fields, farmyards or low ground of unknown use
  if(!T.field)return 0;let m=0;for(let i=1;i<pts.length;i++){const q=Math.round(pts[i].x),r=Math.round(pts[i].y);let way=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const k=(r+a)*N+q+b;if(T.ways.path[k]||T.ways.track[k]||T.ways.lane[k]||T.ways.big[k])way=1}
    if(!way&&T.field[r*N+q])m+=pts[i].d-pts[i-1].d}return m}
function onWays(pts){if(!T.ways)return 0;let m=0;for(let i=1;i<pts.length;i++){const q=Math.round(pts[i].x),r=Math.round(pts[i].y);let way=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const k=(r+a)*N+q+b;if(T.ways.path[k]||T.ways.track[k]||T.ways.lane[k]||T.ways.big[k])way=1}if(way)m+=pts[i].d-pts[i-1].d}return m/(pts[pts.length-1].d||1)}
function landUI(){
  const b=$('land'),x=R?Math.round((crossing(R.up.pts)+(R.other?crossing(R.down.pts):0))/50)*50:0,ie=/ireland/i.test(place0())&&!/northern/i.test(place0());
  if(!T.field){b.className='rule';b.innerHTML=`<b>Land not checked yet</b><span class="small">${T.pstate==='off'?'Land information could not be loaded, so':'Until it loads,'} this line may cross fields or private ground.</span>`;return}
  const near=x>=150;b.className='rule'+(near?' no':'');
  b.innerHTML=(near?`<b>About ${x>=1000?fmtKm(x):x+' m'} may be farmland</b><span class="small">No public path or road is mapped there. Ask the landowner, or pick another line or car park.`:`<b>Keeps off farmland where it can tell</b><span class="small">${Math.round(onWays(R.up.pts)*100)}% of the climb is on mapped paths, tracks or roads. The rest is open hill or forest.`)+(T.thin?' Land type is poorly mapped here, so look for fences and signs.':'')+(ie?" Ireland has no general right to walk on private land, including hills, so follow local signs and don't bring a dog near livestock.":'')+'</span>';
}
// ---------- parking ----------
const parkName=p=>p.kind==='road'?'the nearest public road':p.name||'the car park';
function parkUI(){const b=$('park'),h=here(),z=p=>Math.round(T.at(p.x,p.y));$('fStart').textContent=h?h.kind==='park'?'Parking':'Roadside start':'Start';
  if(S.fixed)return b.innerHTML='<b>Start from your GPX file</b><span class="small">Check for yourself where you can park.</span>';
  if(!h){b.innerHTML=T.pstate==='wait'||T.pstate==='retry'?'<b>Looking for parking</b><span class="small">'+(T.noPark?'No car park is mapped within about 6 km, so this is looking for the nearest public road. Until then the start is a guess.':T.pstate==='retry'?'The map server is busy, so this is trying again. Until then the start is a guess.':'The start will move to a real car park in a moment.')+'</span>':`<b>Parking not confirmed</b><span class="small">${T.pstate==='none'?'No car park or public road is mapped within about 6 km of this summit.':T.noPark?'No car park is mapped within about 6 km, and nearby roads could not be loaded, so this start is a guess.':'Parking data could not be loaded, so this start is a guess.'} Check Google Maps for somewhere to park before you go.</span>${PWA&&T.pstate==='off'&&!M.h?'<button type="button" id="pagain" style="justify-self:start">Try again</button>':''}`;return}
  const f=[z(h)+' m high'];if(h.kind==='park'){f.push(h.fee==='no'?'free':h.fee?'charges may apply':'cost not listed');if(h.cap)f.push(h.cap+' spaces');if(h.stay)f.push('maximum stay '+h.stay)}
  const list=T.starts.filter(p=>p.kind==='park').map(p=>({p,d:Math.hypot(p.x-top0.x,p.y-top0.y)*CELL})).sort((a,b)=>a.d-b.d).slice(0,25);if(h.kind==='park'&&!list.some(l=>l.p===h))list.push({p:h,d:Math.hypot(h.x-top0.x,h.y-top0.y)*CELL});
  b.innerHTML=`<b>${h.kind==='park'?'Park at '+esc(h.name||'the car park'):'No car park mapped here'}</b><span class="small">${h.kind==='park'?esc(f.join(', '))+'.':'The start is on the nearest public road. Make sure you can stop there legally and safely, without blocking gates or passing places.'}${S.camps.length?' Check that you can leave a car overnight.':''}</span>${list.length>1?`<label class="small" for="pk">Choose where to park<select id="pk"><option value="">Best for each route</option>${list.map(({p,d})=>`<option value="${T.starts.indexOf(p)}" ${S.park&&Math.hypot(S.park.x-p.x,S.park.y-p.y)<.5?'selected':''}>${esc(p.name||'Car park')}, ${fmtKm(d)} from the top, ${z(p)} m</option>`).join('')}</select></label>`:''}`}
$('park').onclick=e=>{if(e.target.id==='pagain'){T.pstate='retry';parkUI();paths(job)}};
$('park').onchange=e=>{if(e.target.id!=='pk')return;push();const p=T.starts[+e.target.value];S.fixed=null;if(e.target.value===''){S.park=null;if(S.kind==='own')S.start=null}else{S.park=p;S.start={x:p.x,y:p.y}}SP=null;solve();if(campOpen()){seek();spots();campFlags()}};
function setStarts(t,l,state){t.starts=l;t.pstate=state;S.park=S.park&&l.length?nearPark(S.park):null;if(t.fresh&&!undo.length){S.kind='quiet';S.auto=1}}
// ---------- camping ----------
const place0=()=>M.place||'',isMine=p=>S.camps.some(c=>Math.hypot(c.x-p.x,c.y-p.y)<3),campOpen=()=>$('spots').childElementCount>0;
let flags=[];
function campFlags(){for(const f of flags)f.el.remove();flags=[];if(!T)return;
  const add=(p,t,cls,go)=>{const el=document.createElement('button');el.type='button';el.className='flag camp '+cls;el.textContent=t;el.onclick=go;view.insertBefore(el,$('busy'));flags.push({el,p})};
  places().forEach(p=>add(p,p.name,'on',()=>{const e=$('day'+nights().findIndex(q=>near2(q,p)));(e||$('camp')).scrollIntoView({block:'start'})}));
  if(SP&&campOpen())SP.forEach((p,i)=>{if(!isMine(p))add(p,p.hut||'Spot '+(i+1),'',()=>{const e=$('spot'+i);if(e)e.scrollIntoView({block:'center'})})});dirty=true}
function seek(){const o=opt(),n=Math.round((Date.UTC(+o.date.slice(0,4),+o.date.slice(5,7)-1,+o.date.slice(8,10))-Date.UTC(2000,0,1))/864e5),dec=Math.asin(.3978*Math.sin((280.46+.98565*n)*RAD));
  const az=sun(o.date,T.lat,T.lon).none?null:Math.acos(clamp(Math.sin(dec)/Math.cos(T.lat*RAD),-1,1))/RAD,st=S.start,A=search(T,st,{limit:Math.min(o.limit,30)}).D,B=search(T,top0,{rev:true,limit:Math.min(o.limit,33)}).D;
  SP=ruleFor(place0()).kind==='no'?[]:findCamps(T,top0,A,B,{az,snow:snowy()||o.ground==='snow',si:Math.round(st.y)*N+Math.round(st.x)});
  for(const h of(T.osm&&T.osm.huts||[])){if(!h.name||!T.inside(h))continue;const i=Math.round(h.y)*N+Math.round(h.x);if(A[i]<14&&B[i]<16)SP.push({x:h.x,y:h.y,z:T.at(h.x,h.y),hut:h.name,q:.6})}}
let pickNight=null;
const spotName=(p,i)=>p.hut?p.hut+', hut':`Spot ${i+1}, ${Math.round(p.z)} m, view ${Math.round(p.view*10)}/10`;
const mins=(l,v,z)=>[...new Set([...l,v])].sort((a,b)=>a-b).map(m=>`<option value="${m}" ${m===v?'selected':''}>${m?m+' min':z}</option>`).join('');
function dayCards(u){
  if(!S.camps.length||!TR)return'';const L=nights(),k=sumDay(),seen={};
  return TR.map((d,i)=>{const v=dayOf(i),c=L[i]||null,p0=L[i-1]||null,notes=dayNotes(d,i),here=c&&places().find(p=>near2(p,c)),sp=c&&SP&&SP.find(p=>near2(p,c));
    let ov='';if(c&&!c.hut&&u.nights){const run=L.slice(0,i+1).reverse().findIndex(q=>!near2(q,c)),m=run<0?i+1:run;if(m>u.nights)ov=`<li class="bad">That's ${m} nights in one place. The usual limit here is ${u.nights}.</li>`}
    const opt=[];if(c)opt.push(['cur',here.name+`, ${Math.round(T.at(c.x,c.y))} m`]);if(p0&&!(c&&near2(p0,c)))opt.push(['same','Same place as last night']);opt.push(['car','Back to the car, end of trip']);
    if(u.kind!=='no')opt.push(['map','Pick a spot on the map']);(SP||[]).forEach((p,q)=>{if(!(c&&near2(p,c)))opt.push(['s'+q,spotName(p,q)])});
    const first=c&&!seen[here.name];if(c)seen[here.name]=1;
    return`<section class="dc" id="day${i}"><h3>Day ${i+1}<span>${esc(d.label)}</span></h3>
     <div class="dg">${i===0?`<label>Leave the car<input type="time" data-f="start" data-i="0" id="dw0" value="${esc($('start').value)}"></label>`:`<label>Wake up<input type="time" data-f="w" data-i="${i}" id="dw${i}" value="${esc(v.w)}"></label>`}
     ${i&&!d.rest?`<label>Breakfast<select data-f="b" data-i="${i}" id="db${i}">${mins([0,15,30,45,60],v.b,'None')}</select></label>`:''}${i&&!d.rest&&!d.stay&&!(p0&&p0.hut)?`<label>Pack up camp<select data-f="p" data-i="${i}" id="dp${i}">${mins([10,20,30,45,60],v.p,'None')}</select></label>`:''}
     ${i===k?`<label>Time on the summit<select data-f="t" data-i="${i}" id="dt${i}">${mins([0,15,30,60,90],v.t,'Straight over')}</select></label>`:''}</div>
     <label class="ck"><input type="radio" name="sumday" data-f="k" data-i="${i}" id="dk${i}" ${i===k?'checked':''}> Go to the summit on this day</label>
     <label class="dl">${c?'Then sleep at':'Then'}<select data-f="to" data-i="${i}" id="dz${i}">${opt.map(([a,b])=>`<option value="${a}" ${a===(c?'cur':'car')?'selected':''}>${esc(b)}</option>`).join('')}</select></label>
     <ol class="st">${steps(d).map(([t,x])=>`<li><b>${t}</b><span>${esc(x)}</span></li>`).join('')}</ol>
     <p class="small">${d.rest?'':`${dur(d.walk)} walking, ${fmtKm(d.dist)}, ${Math.round(d.up)} m up, ${Math.round(d.dn)} m down.`}${d.set!==null?` Sun ${hhmm(d.rise)} to ${hhmm(d.set)}.`:''}</p>
     ${notes.length||ov?`<ul class="nt">${ov}${notes.map(x=>`<li class="${x[0]?'bad':''}">${x[1]}</li>`).join('')}</ul>`:''}
     ${first?`<p class="small">${c.hut?'Book ahead, and check the hut is open.':sp?esc(spotText(T,sp)):'Slope about '+Math.round(T.slopeAt(c.x,c.y))+'°.'} <a target="_blank" rel="noopener" href="${G.camp(c)}">See it in Google Earth</a></p>`:''}
     ${c&&TR.length>2?`<button type="button" data-rm="${i}">Remove this day</button>`:''}</section>`}).join('')+`<div class="row" style="margin-top:12px"><button type="button" class="pri" data-add="1">Add a day</button></div>`}
function planStyle(style,n){ // two common shapes: camp first, or summit first and camp high
  if(!SP)seek();const pool=SP.some(p=>!p.hut)?SP.filter(p=>!p.hut):[...SP];if(!pool.length)return say2('No good place to stay was found on this map. Try a different start, or pick your own spot.');
  const L=ruleFor(place0()).nights||3,dt=p=>Math.hypot(p.x-top0.x,p.y-top0.y)*CELL,ds=p=>Math.hypot(p.x-S.start.x,p.y-S.start.y)*CELL,far=pool.filter(p=>ds(p)>1200),src=far.length?far:pool;
  const best=style==='top'?[...src].sort((a,b)=>(dt(a)/400-a.q*4)-(dt(b)/400-b.q*4))[0]:[...src].sort((a,b)=>((a.det||0)*1.2+(dt(a)<900?1:0)-a.q*2)-((b.det||0)*1.2+(dt(b)<900?1:0)-b.q*2))[0];
  push();const l=[best];while(l.length<n&&l.length<(best.hut?14:L))l.push(best);
  if(l.length<n){const more=pool.filter(p=>Math.hypot(p.x-best.x,p.y-best.y)>=35).sort((a,b)=>b.q-a.q);for(const p of more){for(let q=0;q<(p.hut?14:L)&&l.length<n;q++)l.push(p);if(l.length>=n)break}}
  S.days=[];setNights(l,style==='top'?0:1);solve();say2(l.length<n?`${l.length} nights fit here without staying too long in one place.`:'')}
function campAt(p){if(pickNight!==null){const i=pickNight,l=nights(),k=sumDay();pickNight=null;push();l[i]={x:p.x,y:p.y};setNights(l,k);solve();setTool(null);const e=$('day'+i);if(e)e.scrollIntoView({block:'center'})}else addCamp(p)}
function addCamp(p){ // slot a new stop in where it adds the least walking
  push();const l=nights(),k=sumDay(),d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),q={x:p.x,y:p.y,hut:p.hut};
  if(l.length&&k===0){const line=[top0,...l,S.start];let b=1e9,at=0;for(let i=1;i<line.length;i++){const v=d(line[i-1],q)+d(q,line[i])-d(line[i-1],line[i]);if(v<b){b=v;at=i-1}}l.splice(at,0,q);S.days=(S.days||[]).slice();if(S.days.length>at)S.days.splice(at+1,0,null);setNights(l,0)}
  else{const line=[S.start,...l.slice(0,k),top0];let b=1e9,at=0;for(let i=1;i<line.length;i++){const v=d(line[i-1],q)+d(q,line[i])-d(line[i-1],line[i]);if(v<b){b=v;at=i-1}}l.splice(at,0,q);if((S.days||[]).length>at)S.days.splice(at+1,0,null);setNights(l,k+1)}
  solve()}
$('mine').addEventListener('change',e=>{const f=e.target.dataset.f,i=+e.target.dataset.i,v=e.target.value;if(!f)return;const id=e.target.id;push();const l=nights();let k=sumDay();
  if(f==='start'){if(v)$('start').value=v}else if(f==='w'){if(v)setDay(i,{w:v})}else if(f==='b'||f==='p'||f==='t')setDay(i,{[f]:+v});
  else if(f==='k')setNights(l,i);
  else if(f==='to'){if(v==='map'){undo.pop();pickNight=i;setTool('camp');$('view').scrollIntoView({block:'start'});update();return}
    if(v==='car'){l.length=i;k=Math.min(k,i)}else if(v==='same')l[i]=l[i-1];else if(v[0]==='s')l[i]={...SP[+v.slice(1)]};
    if(!l.length){S.camps=[];S.days=[]}else setNights(l,k)}
  solve();const el=$(id);if(el)el.focus({preventScroll:true})});
$('mine').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const l=nights();let k=sumDay();push();
  if(b.dataset.rm!==undefined){const i=+b.dataset.rm;l.splice(i,1);if(k>i)k--;if(S.days)S.days.splice(i+1,1);setNights(l,k)}
  else if(b.dataset.add){if(l.length>=14){undo.pop();return say2('14 nights is the most this plans.')}const last=l[l.length-1],L=ruleFor(place0()).nights||3,run=[...l].reverse().findIndex(q=>!near2(q,last)),m=run<0?l.length:run,p=(!last.hut&&m>=L)&&(SP||[]).filter(q=>!l.some(r=>Math.hypot(r.x-q.x,r.y-q.y)<30)).sort((a,b)=>b.q-a.q)[0];l.push(p?{x:p.x,y:p.y,hut:p.hut}:last);setNights(l,k)}
  solve()});
const say2=t=>{$('campSay').textContent=t};
function planCamps(n){
  if(!SP)seek();const L=ruleFor(place0()).nights||3,pool=(SP.some(p=>!p.hut)?SP.filter(p=>!p.hut):[...SP]).sort((a,b)=>b.q-a.q);if(!pool.length)return say2('No good place to stay was found on this map. Try a different start, or pick your own spot.');
  let pick=[];const far=(p,q,g)=>Math.hypot(p.x-q.x,p.y-q.y)>=g;
  for(const g of[70,55,42,30]){pick=[];for(const p of pool)if(pick.length<Math.min(n,6)&&far(p,S.start,g*.6)&&pick.every(q=>far(p,q,g)))pick.push(p);if(pick.length>=Math.min(n,3)&&pick.reduce((v,p)=>v+(p.hut?14:L),0)>=n)break}
  if(!pick.length)pick=pool.slice(0,1);
  push();S.days=[];const a0=Math.atan2(S.start.y-top0.y,S.start.x-top0.x),turn=p=>((Math.atan2(p.y-top0.y,p.x-top0.x)-a0)%(2*Math.PI)+2*Math.PI)%(2*Math.PI);
  $('spots').innerHTML='';pick.sort((a,b)=>turn(a)-turn(b));const half=Math.ceil(pick.length/2);let left=n-pick.length; // a circuit: half the camps before the summit, half after
  S.camps=pick.map((p,i)=>({x:p.x,y:p.y,hut:p.hut,n:1,side:i<half?'up':'down'}));const best=S.camps.map((c,i)=>[pick[i].q,c]).sort((a,b)=>b[0]-a[0]).map(v=>v[1]);
  for(let more=true;left>0&&more;){more=false;for(const c of best)if(left>0&&(c.hut||c.n<L)){c.n++;left--;more=true}}
  solve();say2(left>0?`${n-left} nights fit here without staying too long in one place. For a longer trip, join two mountains together.`:n>pick.length?'Extra nights are rest days at the best spots.':'')}
function campUI(){
  const u=ruleFor(place0()),box=$('rule');box.className='rule '+u.kind;box.innerHTML=`<b>${RK[u.kind]}</b> ${esc(u.t)}${u.u?` <a href="${u.u}" target="_blank" rel="noopener">${esc(u.n)}</a>, checked 30 Dec 2026.`:''}${T.park&&T.park.length?` This summit is inside ${esc(T.park.slice(0,3).join(', '))}, so check its own rules too.`:''}`;
  $('mCamp').hidden=u.kind==='no';$('seek').textContent=u.kind==='no'?'Show huts':'Find spots with a view';$('noCamp').hidden=!S.camps.length;
  if(S.camps.length&&!SP&&S.start)seek();
  $('mine').innerHTML=dayCards(u);
  if(campOpen())spots()}
function spots(){const L=(SP||[]).map((p,i)=>({p,i})).filter(({p})=>!isMine(p));
  $('spots').innerHTML=L.length?L.map(({p,i})=>`<div class="cc" id="spot${i}"><b>${p.hut?esc(p.hut):`Spot ${i+1}, view ${Math.round(p.view*10)}/10`}</b><span class="small">${p.hut?Math.round(p.z)+' m high. Mountain hut. Book ahead, and check it is open.':esc(spotText(T,p))}</span><span class="row"><button class="pri" data-stay="${i}">Stay here</button><button data-see="${i}">Show</button><a class="btn" target="_blank" rel="noopener" href="${G.camp(p)}">Google Earth</a></span></div>`).join(''):`<p>${S.camps.length?'Everything found is in your plan.':ruleFor(place0()).kind==='no'?'No huts are mapped here'+(PWA?' yet.':'. The online version of the app loads them.'):'No flat, safe ground with a view was found.'}</p>`}
function again(){SP=null;if(campOpen()){seek();spots();campFlags()}}
$('seek').onclick=()=>{if(!T)return;seek();spots();campFlags();campUI();say2('')};
$('auto').onclick=()=>{if(!T)return;const n=clamp(+$('nights').value,1,14),y=$('style').value;setTool(null);if(y==='loop')planCamps(n);else planStyle(y,n);campFlags()};
$('noCamp').onclick=()=>{push();S.camps=[];S.days=[];solve();say2('')};
$('spots').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.stay)return addCamp(SP[+b.dataset.stay]);if(!ctl)return;const p=SP[+b.dataset.see],t=P3(p),a=Math.atan2(p.x-top0.x,p.y-top0.y);
  flat=false;press('v3','v2');ctl.enableRotate=true;ctl.mouseButtons.LEFT=THREE.MOUSE.ROTATE;ctl.touches.ONE=THREE.TOUCH.ROTATE;ctl.target.copy(t);cam.position.set(t.x+Math.sin(a)*2600,t.y+1300,t.z+Math.cos(a)*2600);ctl.update();drawRoute()};
// ---------- gear ----------
let GK=null,packed=LS('qs-gear')||{};
function gx(){const big=TR?Math.max(...TR.map(d=>d.walk)):E.tUp+E.tDn,mo=(+$('date').value.slice(5,7)-1+(T.lat<0?6:0))%12,zt=T.at(top0.x,top0.y),sn=snowy()||$('ground').value==='snow';
  return{days:TR?TR.length:1,tent:!S.camps.length||S.camps.some(c=>!c.hut),dark:TR?TR.some(d=>d.none==='dark'||!d.rest&&d.set!==null&&(d.arrive>d.set||d.leave<d.rise-.3)):D.none==='dark'||D.set!==null&&(D.back>D.set||D.s<D.rise-.3),quiet:S.kind!=='obvious',tech:E.tech,cold:winter()||zt>3000,high:zt>2000||sn,water:clamp(Math.round(big*(mo>=4&&mo<=8?.5:.35)*2)/2,1,5),hrs:dur(big),climb:Math.round(E.asc/50)*50,steep:E.p95>=25,scr:E.max>=38,snow:sn,ava:sn&&E.ava>50}}
const gearKind=()=>GK||(S.camps.length?'camp':E.tech>=4?'alp':'hike'),gid=a=>a.replace(/[^a-z ]/gi,'').slice(0,28);
function count(){const a=[...$('gear').querySelectorAll('input')];$('gc').textContent=`${a.filter(x=>x.checked).length} of ${a.length} packed`}
function gearUI(){const k=gearKind();for(const[a,b]of[['hike','gHike'],['alp','gAlp'],['camp','gCamp']])$(b).setAttribute('aria-pressed',a===k);$('alpNote').hidden=k!=='alp';
  $('gear').innerHTML=gear(k,gx()).map(([t,l])=>`<h3>${t}</h3>`+l.map(([a,w])=>`<label class="gi"><input type="checkbox" data-g="${esc(gid(a))}" ${packed[gid(a)]?'checked':''}><span>${esc(a)}${w?`<br><span class="small">${esc(w[0].toUpperCase()+w.slice(1))}</span>`:''}</span></label>`).join('')).join('');count()}
for(const[b,k]of[['gHike','hike'],['gAlp','alp'],['gCamp','camp']])$(b).onclick=()=>{GK=k;if(T&&R)gearUI()};
$('gear').onchange=e=>{const i=e.target.dataset.g;if(!i)return;if(e.target.checked)packed[i]=1;else delete packed[i];PUT('qs-gear',packed);count()};
$('gReset').onclick=()=>{packed={};PUT('qs-gear',packed);if(T&&R)gearUI()};

// ---------- loading mountains ----------
const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)});
const wait=(t)=>{$('busy').hidden=!t;$('busy').textContent=t||''};
const say=t=>{$('say').textContent=t};
async function open(m,plan){
  const j=++job;M=m;GK=null;$('spots').innerHTML='';say2('');hits([]);$('q').value='';wait('Loading '+m.name);$('nomap').hidden=true;
  $('name').textContent=m.name;$('sub').textContent=[m.ele?m.ele+' m':'',m.place].filter(Boolean).join(', ');
  for(const b of $('chips').children)b.setAttribute('aria-pressed',b.textContent===m.name);
  let h=null,lat=m.lat,lon=m.lon,snapTo=8;
  try{
    if(m.id){if(!(self.TERRAIN&&self.TERRAIN[m.id]))await script(`terrain/${m.id}.js`);h=await unpack(self.TERRAIN[m.id])}
    else if(m.h){h=m.h}
    else{ if(!m.exact){const f=await geocode(m.name,m).catch(()=>null);if(f){lat=f.lat;lon=f.lon}else snapTo=100}else snapTo=m.ele?8:12;
      h=await live(lat,lon,t=>j===job&&wait(t))}
  }catch(err){console.warn(err);h=null}
  if(j!==job)return;
  if(!h){wait('');return missing(m)}
  T=new Terrain(h,lat,lon);cache={};main=null;top0=T.peakNear({x:MID,y:MID},m.whole?MID-8:snapTo,m.id?0:m.ele);undo=[];redo=[];
  if(!m.ele)$('sub').textContent=Math.round(T.at(top0.x,top0.y))+' m on the terrain model'+(m.place?', '+m.place:'');
  else if(!m.id&&Math.abs(T.at(top0.x,top0.y)-m.ele)>150)$('sub').textContent+=`. The highest point found here is ${Math.round(T.at(top0.x,top0.y))} m, so check the position`;
  S={kind:'quiet',start:null,via:[],avoid:[],fixed:null,camps:[],auto:1};SP=null;T.fresh=!plan;T.pstate=(PWA||!m.id)&&!m.h?'wait':'off';
  wasW=winter();$('ground').value=snowy()?'snow':'path';
  if(plan){for(const k of['date','start','pace','ground','limit','breaks'])if(plan.o&&plan.o[k]!==undefined)$(k).value=plan.o[k];$('loop').checked=!!plan.loop;const f=a=>a?T.fromLL(a[0],a[1]):null,ok=a=>(a||[]).map(f).filter(p=>T.inside(p));
    const st=f(plan.s);const pp=f(plan.p);S={kind:plan.k||'quiet',park:pp&&T.inside(pp)?pp:null,start:st&&T.inside(st)?st:null,via:ok(plan.v),avoid:ok(plan.a),fixed:plan.f?ok(plan.f):null,camps:(Array.isArray(plan.c)?plan.c:[]).slice(0,14).filter(Array.isArray).map(c=>({...f(c),n:clamp(c[2]|0,1,14),side:c[3]?'down':'up',hut:c[4]?String(c[4]).slice(0,60):undefined})).filter(p=>T.inside(p)),days:(Array.isArray(plan.d)?plan.d:[]).slice(0,15).map(d=>{if(!d||typeof d!=='object')return null;const o={};if(/^([01]\d|2[0-3]):[0-5]\d$/.test(d.w))o.w=d.w;for(const k of['b','p','t'])if(Number.isFinite(d[k]))o[k]=clamp(Math.round(d[k]),0,180);return o})};if(S.fixed&&S.fixed.length<2)S.fixed=null;wasW=winter()}
  for(const e of document.querySelectorAll('.live'))e.hidden=false;$('est').hidden=false;$('fTop').hidden=$('fStart').hidden=false;$('fTop').textContent=`${m.name} ${m.ele||Math.round(T.at(top0.x,top0.y))} m`;
  await new Promise(r=>setTimeout(r,20));solve();buildMesh();wait('');setTool(null);say('');
  if(!gl){$('hint').textContent='3D needs WebGL, which this browser has turned off. Times and downloads still work.'}
  if((PWA||!m.id)&&!m.h)paths(j);
}
function missing(m){
  T=null;R=null;for(const e of document.querySelectorAll('.live'))e.hidden=true;$('est').hidden=true;$('fTop').hidden=$('fStart').hidden=true;SP=null;for(const f of flags)f.el.remove();flags=[];$('hint').textContent='No terrain loaded for '+m.name+' yet.';if(mesh){scene.remove(mesh,skirt);mesh=null}drawRoute();if(gl)gl.clear();
  $('links').innerHTML=`<a class="btn" target="_blank" rel="noopener" href="${m.exact&&m.ele?G.earth(m.lat,m.lon,m.ele):'https://earth.google.com/web/search/'+encodeURIComponent(m.name)}">Google Earth 360°</a><a class="btn" target="_blank" rel="noopener" href="${m.exact?G.at(m.lat,m.lon):G.find(m.name)}">Google Maps</a>`;
  const la=Math.floor(m.lat),lo=Math.floor(m.lon),n=(la<0?'S':'N')+String(Math.abs(la)).padStart(2,'0')+(lo<0?'W':'E')+String(Math.abs(lo)).padStart(3,'0');
  const b=$('nomap');b.hidden=false;if(PWA){b.innerHTML=`<p>${navigator.onLine?'The terrain service did not answer. Try again in a moment.':'You are offline, and '+esc(m.name)+' has not been opened on this device yet. Open it once with signal and it stays available.'}</p><button class="pri" id="again" style="margin-top:10px">Try again</button>`;$('again').onclick=()=>open(m);return}b.innerHTML=`<p>Live terrain for ${esc(m.name)} can't be reached from here. You have two ways to plan it:</p><ul style="padding-left:20px;margin:8px 0 12px"><li>Open the full version of Quiet Summit, the file quiet-summit.html, with an internet connection. It loads any mountain.</li><li>Add an SRTM elevation file for this area (${n}.hgt) from your device.</li></ul><button id="hgt" class="pri">Add ${n}.hgt</button><input type="file" id="fHgt" accept=".hgt" hidden aria-label="Elevation file"><p id="hgtSay" role="status"></p>`;
  $('hgt').onclick=()=>$('fHgt').click();$('fHgt').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{open({...m,...await hgt(f,m)})}catch(x){$('hgtSay').textContent=x.message}};
}
async function hgt(f,m){ // SRTM tile: big-endian int16, one degree square, name gives the SW corner
  const n=Math.round(Math.sqrt(f.size/2)),k=/([NS])(\d\d)([EW])(\d{3})/i.exec(f.name);
  if(![1201,3601].includes(n)||n*n*2!==f.size||!k)throw Error('That is not an unzipped SRTM file. It should be named like N47E011.hgt.');
  const la=+k[2]*(/s/i.test(k[1])?-1:1),lo=+k[4]*(/w/i.test(k[3])?-1:1),d=new DataView(await f.arrayBuffer()),at=(r,c)=>{const v=d.getInt16((clamp(r,0,n-1)*n+clamp(c,0,n-1))*2);return v<-500?NaN:v};
  const kx=111320*Math.cos(m.lat*RAD),h=new Float32Array(N*N);let last=0;
  if(m.lat<la||m.lat>la+1||m.lon<lo||m.lon>lo+1)throw Error(`${m.name} is not inside ${f.name}.`);
  for(let r=0;r<N;r++)for(let c=0;c<N;c++){const y=(la+1-(m.lat+(MID-r)*CELL/111320))*(n-1),x=(m.lon+(c-MID)*CELL/kx-lo)*(n-1),i=Math.floor(y),j=Math.floor(x),u=x-j,v=y-i;let z=(at(i,j)*(1-u)+at(i,j+1)*u)*(1-v)+(at(i+1,j)*(1-u)+at(i+1,j+1)*u)*v;if(isNaN(z))z=last;last=h[r*N+c]=z}
  return{h,exact:m.exact,whole:!m.exact};
}
async function live(lat,lon,tell){ // open global terrain tiles (Terrarium encoding)
  const z=clamp(Math.ceil(Math.log2(156543*Math.cos(lat*RAD)/38)),9,14),n=2**z,kx=111320*Math.cos(lat*RAD);
  const px=lo=>(lo+180)/360*n*256,py=la=>(1-Math.asinh(Math.tan(la*RAD))/Math.PI)/2*n*256,H=MID*CELL;
  const x0=Math.floor(px(lon-H/kx)/256),x1=Math.floor((px(lon+H/kx)+1)/256),y0=Math.floor(py(lat+H/111320)/256),y1=Math.floor((py(lat-H/111320)+1)/256),W=(x1-x0+1)*256,Hh=(y1-y0+1)*256;
  const c=document.createElement('canvas');c.width=W;c.height=Hh;const g=c.getContext('2d',{willReadFrequently:true});let k=0;const all=(x1-x0+1)*(y1-y0+1),jobs=[];
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)jobs.push(new Promise((ok,no)=>{const i=new Image();i.crossOrigin='anonymous';const t=setTimeout(()=>no(Error('timeout')),25000);i.onload=()=>{clearTimeout(t);g.drawImage(i,(x-x0)*256,(y-y0)*256);tell(`Loading terrain, ${++k} of ${all}`);ok()};i.onerror=()=>{clearTimeout(t);no(Error('tile'))};i.src=`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${((x%n)+n)%n}/${y}.png`}));
  await Promise.all(jobs);const d=g.getImageData(0,0,W,Hh).data,at=(x,y)=>{const i=(clamp(y,0,Hh-1)*W+clamp(x,0,W-1))*4;return d[i]*256+d[i+1]+d[i+2]/256-32768},h=new Float32Array(N*N);
  for(let r=0;r<N;r++){const y=py(lat+(MID-r)*CELL/111320)-y0*256-.5,i=Math.floor(y),v=y-i;for(let q=0;q<N;q++){const x=px(lon+(q-MID)*CELL/kx)-x0*256-.5,j=Math.floor(x),u=x-j;h[r*N+q]=(at(j,i)*(1-u)+at(j+1,i)*u)*(1-v)+(at(j,i+1)*(1-u)+at(j+1,i+1)*u)*v}}
  return h;
}
async function grab(u,o){const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);try{const r=await fetch(u,{...o,signal:c.signal});if(!r.ok)throw Error(r.status);return await r.json()}finally{clearTimeout(t)}}
async function kept(key,days,get){ // keep lookups for offline use
  let c=null,old=null;try{c=await caches.open('qs-data');const r=await c.match('https://qs.local/'+encodeURIComponent(key));if(r)old=await r.json()}catch{}
  if(old&&Date.now()-old.t<days*864e5)return old.v;
  try{const v=await get();if(c)c.put('https://qs.local/'+encodeURIComponent(key),new Response(JSON.stringify({t:Date.now(),v}))).catch(()=>{});return v}catch(e){if(old)return old.v;throw e}}
async function geocode(q,near){const a=await kept('geo:'+q,365,()=>grab('https://nominatim.openstreetmap.org/search?format=jsonv2&accept-language=en&limit=8&q='+encodeURIComponent(q)));
  const l=a.filter(x=>['peak','volcano','ridge','mountain_range'].includes(x.type)).map(x=>({name:x.name||q,lat:+x.lat,lon:+x.lon,place:x.display_name.split(', ').slice(-2).join(', '),exact:1}));
  return near?l.find(x=>Math.abs(x.lat-near.lat)<.6&&Math.abs(x.lon-near.lon)<.9)||null:l}
async function op(data){ // Overpass, with a second try because it is often busy
  const go=u=>grab(u,{method:'POST',body:new URLSearchParams({data})});
  try{return await go('https://overpass-api.de/api/interpreter')}catch{return go('https://overpass.kumi.systems/api/interpreter')}}
// Parking and land are loaded side by side, then the routes are worked out once. Failed parts are tried again.
async function paths(j,tries=0){
  const t=T,[n,w]=t.toLL({x:2,y:2}),[s,e]=t.toLL({x:N-3,y:N-3}),b=[s,w,n,e].map(v=>v.toFixed(4)).join(',');
  const got=t.got=t.got||{},ok=()=>j===job&&t===T;let bad=0,fresh=0;
  await Promise.all([['p',parks],['w',terrainMap]].map(async([k,f])=>{if(got[k])return;try{await f(j,t,b);got[k]=fresh=1}catch(x){console.warn('map',k,String(x));bad++}}));
  if(!ok())return;
  if(!got.w&&!got.o)try{await trails(j,t,b);await extras(j,t,b);got.o=1}catch{} // backup source for paths and water
  if(!ok())return;
  if(!got.p&&t.lots&&t.lots.length)useLots(t,t.lots);
  if(t.noPark&&!(t.starts&&t.starts.length)&&t.lane)roadStarts(t);
  if(!(t.starts&&t.starts.length)&&t.pstate!=='none')t.pstate=bad&&tries<4?'retry':'off';
  if(fresh){if(t.fresh&&!undo.length){S.kind='quiet';S.auto=1}cache={};main=null;repaint();solve();again();$('osmc').textContent='Paths, land, water and huts: OpenFreeMap © OpenMapTiles, data from OpenStreetMap contributors. Live terrain: Mapzen/AWS Terrain Tiles.';$('hint').textContent=t.starts&&t.starts.length&&t.land?'Parking, paths and land checked. Routes keep to paths, roads and open ground.':'Map details added.'}else parkUI(),landUI();
  if(bad&&tries<4)setTimeout(()=>ok()&&paths(j,tries+1),[15,45,120,240][tries]*1000);
}
async function lots(t,b){ // car parks as {lat,lon,tags}: Nominatim first (one light request per mountain), Overpass if that fails
  const ask=async f=>{const o=(N/2-3)*f,[n,w]=t.toLL({x:MID-o,y:MID-o}),[s,e]=t.toLL({x:MID+o,y:MID+o});
    return(await grab(`https://nominatim.openstreetmap.org/search?format=jsonv2&amenity=parking&bounded=1&limit=40&extratags=1&accept-language=en&viewbox=${[w,n,e,s].map(v=>v.toFixed(4)).join(',')}`)).filter(x=>x.type==='parking').map(x=>({lat:+x.lat,lon:+x.lon,tags:{...(x.extratags||{}),name:x.name||''}}))};
  try{let l=await ask(1);if(l.length>=38){await new Promise(r=>setTimeout(r,1200));const have=new Set(l.map(p=>p.lat+','+p.lon));l=l.concat((await ask(.5)).filter(p=>!have.has(p.lat+','+p.lon)))}return l}
  catch{return(await op(`[out:json][timeout:12];nwr[amenity=parking](${b});out center tags;`)).elements}
}
async function parks(j,t,b){const d=await kept('park2:'+b,60,()=>lots(t,b));if(j===job&&t===T)useLots(t,d)}
function useLots(t,found){const l=[];
  for(const x of found){const g=x.tags||{},la=x.center?x.center.lat:x.lat,lo=x.center?x.center.lon:x.lon;
    if(/^(private|no|customers|permit|employees|residents|delivery|military)$/.test(g.access||'')||/^(no|private)$/.test(g.motor_vehicle||g.motorcar||'')||/underground|multi-storey|rooftop|garage/.test(g.parking||'')||[g.bus,g.hgv,g.tourist_bus].includes('only')||g.motorcar==='no')continue;
    const p=t.fromLL(la,lo);if(p.x>3&&p.y>3&&p.x<N-4&&p.y<N-4)l.push({...p,lat:la,lon:lo,kind:'park',name:g['name:en']||g.name||'',fee:g.fee||'',cap:parseInt(g.capacity)||0,stay:g.maxstay||''})}
  t.noPark=l.length?0:1;if(l.length)setStarts(t,l,'park');
}
function roadStarts(t){const l=[];for(let r=4;r<N-4;r+=2)for(let q=4;q<N-4;q+=2)if(t.lane[r*N+q])l.push({x:q,y:r,kind:'road'});setStarts(t,l,l.length?'road':'none')}
async function trails(j,t,b){ // mapped trails, lifts and huts from OpenStreetMap, when reachable
  try{const d=await kept('osm:'+b,60,()=>op(`[out:json][timeout:18];(way[highway~"^(path|track|footway)$"](${b});way[aerialway](${b});node[tourism=alpine_hut](${b}););out geom;`));
    if(j!==job||t!==T)return;const o={ways:[],huts:[]};
    for(const x of d.elements){const g=x.tags||{};
      if(x.type==='node')o.huts.push({...t.fromLL(x.lat,x.lon),name:x.tags&&x.tags.name});else if(x.geometry)o.ways.push({lift:!!x.tags.aerialway,pts:x.geometry.map(g=>t.fromLL(g.lat,g.lon)).filter(p=>t.inside(p))})}
    o.ways=o.ways.filter(w=>w.pts.length>1);
    for(const w of o.ways){if(w.lift)t.hub.push(w.pts[0],w.pts[w.pts.length-1]);else for(let i=1;i<w.pts.length;i++){const a=w.pts[i-1],c=w.pts[i],k=Math.ceil(Math.hypot(c.x-a.x,c.y-a.y)*2)||1;for(let q=0;q<=k;q++)t.path[Math.round(a.y+(c.y-a.y)*q/k)*N+Math.round(a.x+(c.x-a.x)*q/k)]=1}}
    t.hub.push(...o.huts.map(h=>({x:h.x,y:h.y})));t.osm=o;if(o.ways.some(w=>w.lift))M.lift=true;cache={};main=null;repaint();solve();again();$('osmc').textContent='Paths, lifts and huts © OpenStreetMap contributors. Live terrain: Mapzen/AWS Terrain Tiles.';if(o.ways.length)$('hint').textContent='Mapped paths added. Routes now use them and keep away from lifts and huts.'}
  catch(x){if(j===job)$('osmc').textContent='Live terrain: Mapzen/AWS Terrain Tiles. Mapped paths could not be loaded yet.';throw x}
}
async function extras(j,t,b){ // streams, lakes, roads and protected areas
  {const d=await kept('env:'+b,60,()=>op(`[out:json][timeout:18];(way[waterway~"^(stream|river)$"](${b});way[natural=water](${b});node[natural=spring](${b});way[highway~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street)$"](${b}););out geom;is_in(${t.lat.toFixed(5)},${t.lon.toFixed(5)})->.a;area.a[boundary~"^(national_park|protected_area)$"];out tags;`));
    if(j!==job||t!==T)return;const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:true}),mask=f=>{g.clearRect(0,0,N,N);g.beginPath();f();const p=g.getImageData(0,0,N,N).data,o=new Uint8Array(N*N);for(let i=0;i<N*N;i++)o[i]=p[i*4+3]>70?1:0;return o},line=l=>l.forEach((p,i)=>g[i?'lineTo':'moveTo'](p.x+.5,p.y+.5));
    const W=[],L=[],H=[],sp=[];t.park=[];for(const e of d.elements){const k=e.tags||{};if(e.type==='area'){if(k.name)t.park.push(k['name:en']||k.name)}else if(e.type==='node')sp.push(t.fromLL(e.lat,e.lon));else if(e.geometry){const l=e.geometry.map(q=>t.fromLL(q.lat,q.lon));(k.waterway?W:k.natural?L:H).push(l)}}
    t.water=mask(()=>{W.forEach(line);g.lineWidth=.9;g.stroke();for(const p of sp)g.fillRect(p.x,p.y,1,1)});t.road=mask(()=>{H.forEach(line);g.lineWidth=1;g.stroke()});const la=mask(()=>{L.forEach(line);g.fill()});for(let i=0;i<N*N;i++)if(la[i])t.lake[i]=1;t.streams=W;
    const ln=l=>mask(()=>{l.forEach(line);g.lineWidth=1;g.stroke()});t.river=ln(d.elements.filter(e=>e.geometry&&e.tags&&e.tags.waterway==='river').map(e=>e.geometry.map(q=>t.fromLL(q.lat,q.lon))));
    const small=d.elements.filter(e=>e.geometry&&e.tags&&/^(secondary|tertiary|unclassified|residential|living_street)$/.test(e.tags.highway||'')).map(e=>e.geometry.map(q=>t.fromLL(q.lat,q.lon)));t.lane=ln(small);

    cache={};main=null;repaint();solve();again()}
}

// ---------- lookup ----------
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/ø/gi,'o').toLowerCase();
const INDEX=[...READY.map(r=>({...r,tz:r.place.startsWith('Bav')?'Europe/Berlin':'Europe/Vienna',exact:1,ready:1,k:norm(r.name)})),...PEAKS.map(p=>({name:p[0],lat:p[1],lon:p[2],ele:p[3],place:REGIONS[p[4]][0],tz:REGIONS[p[4]][1],exact:1,known:1,k:norm(p[0])})),...WORLD.map(w=>({name:w[0],alt:w[1],lat:w[2],lon:w[3],ele:w[4],place:w[5],known:1,k:norm(w[0]+' '+w[1])}))];
function coords(s){let m=/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(s)||/@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(s)||/[?&](?:q|query|ll|center|destination)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/i.exec(s)||/^\s*(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)\s*$/.exec(s);if(!m||Math.abs(m[1])>84||Math.abs(m[2])>180)return null;
  const n=/\/place\/([^/@]+)/.exec(s);let nm='Chosen point';if(n)try{nm=decodeURIComponent(n[1].replace(/\+/g,' '))}catch{}return{name:nm,lat:+m[1],lon:+m[2],exact:1}}
let H=[];
function hits(l,msg){H=l;$('hits').hidden=!l.length&&!msg;$('hits').innerHTML=l.map((m,i)=>`<li><button type="button" data-i="${i}"><span><b>${esc(m.name)}</b>${m.alt?' '+esc(m.alt):''}<br><span class="small">${esc(m.place||'')}</span></span><span class="small">${m.ele?m.ele+' m':''}${m.ready?'<br>3D ready':''}</span></button></li>`).join('')+(msg?`<li style="padding:10px 12px" class="small">${esc(msg)}</li>`:'')}
function lookup(s){const q=norm(s.trim());return q.length<2?[]:INDEX.filter(m=>m.k.includes(q)||norm(m.place||'').startsWith(q)).sort((a,b)=>(b.k.includes(q)-a.k.includes(q))||(b.k.startsWith(q)-a.k.startsWith(q))||((b.ready|0)-(a.ready|0))||a.k.length-b.k.length).slice(0,7)}
$('q').oninput=()=>{const s=$('q').value;hits(coords(s)?[]:lookup(s))};
$('hits').onclick=e=>{const b=e.target.closest('button');if(b)open(H[+b.dataset.i])};
$('find').onsubmit=async e=>{e.preventDefault();const s=$('q').value.trim();if(!s)return;
  if(/maps\.app\.goo\.gl|goo\.gl\/maps/.test(s))return hits([],'Short Google links hide the position. Open it, then copy the long address or the coordinates.');
  const c=coords(s);if(c){const r=INDEX.find(m=>m.ready&&Math.abs(m.lat-c.lat)<.012&&Math.abs(m.lon-c.lon)<.017);return open(r||c)}
  const l=lookup(s);if(l.length&&(l[0].ready||l.length===1||norm(l[0].name)===norm(s)))return open(l[0]);
  hits(l,'Searching everywhere');try{const a=await geocode(s);hits([...l,...a].slice(0,9),a.length||l.length?'':'No mountain found with that name. Try coordinates from Google Maps.')}catch{hits(l,(l.length?'':`"${s}" is not in the built-in list. `)+'You can also paste coordinates from Google Maps.')}};
const PL=[...new Set(REGIONS.map(r=>r[0]))];
$('reg').innerHTML=[...(PWA?[]:['Ready in 3D']),...PL,...(PWA?['Tyrol and Bavaria']:[])].map(p=>`<option>${esc(p)}</option>`).join('');
let shown=[];
function chips(){const p=$('reg').value;shown=PL.includes(p)?INDEX.filter(m=>m.tz&&!m.id&&m.place===p):INDEX.filter(m=>m.id);$('chips').innerHTML=shown.map((m,i)=>`<button data-i="${i}" ${m.id?`data-id="${m.id}"`:''} aria-pressed="${M&&M.name===m.name}">${esc(m.name)}</button>`).join('');$('chips').scrollLeft=0}
$('reg').onchange=()=>{PUT('qs-reg',$('reg').value);chips()};
$('chips').onclick=e=>{const b=e.target.closest('button');if(b)open(shown[+b.dataset.i])};

// ---------- files ----------
const slug=()=>norm(M.name).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'route';let dl=null;
async function give(name,data,type){say('Preparing '+name);
  try{if(!dl&&window.claude?.use)dl=await Promise.race([claude.use('downloads'),new Promise(r=>setTimeout(()=>r(null),8000))]);
    if(dl){await dl.save({filename:name,data:new Blob([data],{type})});return say(name+' saved.')}
    if(window.claude?.use)return say('Downloads are not available in this view. Open the page in a browser while signed in.');
    if(PWA&&matchMedia('(pointer:coarse)').matches&&navigator.canShare){const f=new File([data],name,{type});if(navigator.canShare({files:[f]}))try{await navigator.share({files:[f],title:name});return say(name+' shared.')}catch(x){if(x.name==='AbortError')return say('Cancelled.')}}
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);say(name+' saved to your downloads.')}
  catch(x){say(x&&x.code==='declined'?'Download cancelled.':x&&x.code==='host_unavailable'?'This app can\'t save files. Open the page in a browser to download.':'The download did not go through. Try again in a browser.')}}
function gpx(){const pt=(p,t)=>{const[a,b]=T.toLL(p);return`<${t} lat="${a.toFixed(6)}" lon="${b.toFixed(6)}"><ele>${T.at(p.x,p.y).toFixed(0)}</ele>`},n=esc(M.name);
  return`<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Quiet Summit" xmlns="http://www.topografix.com/GPX/1/1">\n<metadata><name>${n}, ${NAMES[S.kind][0]}</name><desc>Worked out from terrain only. Check against an official map.</desc></metadata>\n${pt(S.start,'wpt')}<name>${here()&&here().kind==='park'?'Parking'+(here().name?', '+esc(here().name):''):'Start'}</name></wpt>\n${pt(top0,'wpt')}<name>${n}</name></wpt>\n${places().map(c=>pt(c,'wpt')+`<name>${esc(c.name)}</name><desc>${c.n} night${c.n>1?'s':''}</desc></wpt>\n`).join('')}`+[['up',R.up],['down',R.down]].map(([k,m])=>`<trk><name>${n} ${k}</name><trkseg>\n${m.pts.map(p=>pt(p,'trkpt')+'</trkpt>').join('\n')}\n</trkseg></trk>`).join('\n')+'\n</gpx>\n'}
function zip(name,text){ // one stored file; the page may not save .gpx directly, a zip it may
  const e=new TextEncoder(),d=e.encode(text),n=e.encode(name);let c=-1;for(const b of d){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^(c&1?0xEDB88320:0)}c=~c>>>0;
  const o=new Uint8Array(30+46+22+2*n.length+d.length),v=new DataView(o.buffer),h=(p)=>{v.setUint16(p,20,true);v.setUint16(p+8,0x5C21,true);v.setUint32(p+10,c,true);v.setUint32(p+14,d.length,true);v.setUint32(p+18,d.length,true);v.setUint16(p+22,n.length,true)};
  v.setUint32(0,0x04034b50,true);h(4);o.set(n,30);o.set(d,30+n.length);const q=30+n.length+d.length;v.setUint32(q,0x02014b50,true);v.setUint16(q+4,20,true);h(q+6);o.set(n,q+46);
  const z=q+46+n.length;v.setUint32(z,0x06054b50,true);v.setUint16(z+8,1,true);v.setUint16(z+10,1,true);v.setUint32(z+12,46+n.length,true);v.setUint32(z+16,q,true);return o}
$('dGpx').onclick=()=>window.claude?.use?give(slug()+'-gpx.zip',zip(slug()+'.gpx',gpx()),'application/zip'):give(slug()+'.gpx',gpx(),'application/gpx+xml');
function kml(){const c=m=>m.pts.map(p=>{const[a,b]=T.toLL(p);return b.toFixed(6)+','+a.toFixed(6)+',0'}).join(' '),n=esc(M.name),ln=(k,m,col)=>`<Placemark><name>${n} ${k}</name><Style><LineStyle><color>${col}</color><width>5</width></LineStyle></Style><LineString><tessellate>1</tessellate><coordinates>${c(m)}</coordinates></LineString></Placemark>`,pt=(p,t)=>{const[a,b]=T.toLL(p);return`<Placemark><name>${t}</name><Point><coordinates>${b.toFixed(6)},${a.toFixed(6)},0</coordinates></Point></Placemark>`},[la,lo]=T.toLL(top0);
  return`<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${n}, ${NAMES[S.kind][0]}</name><LookAt><longitude>${lo.toFixed(6)}</longitude><latitude>${la.toFixed(6)}</latitude><altitude>0</altitude><heading>0</heading><tilt>65</tilt><range>9000</range></LookAt>${ln('up',R.up,'ff2a00d4')}${R.other?ln('down',R.down,'ff8f3f0b'):''}${pt(S.start,here()&&here().kind==='park'?'Parking':'Start')}${pt(top0,n)}${places().map(p=>pt(p,esc(p.name))).join('')}</Document></kml>\n`}
$('dKml').onclick=()=>window.claude?.use?give(slug()+'-google-earth.zip',zip(slug()+'.kml',kml()),'application/zip'):give(slug()+'.kml',kml(),'application/vnd.google-earth.kml+xml');
$('dStl').onclick=()=>{ // solid block, every second height, 1 unit = 1 mm at 1:80,000
  const q=[];for(let i=0;i<N;i+=2)q.push(i);const n=q.length,k=1000/80000,X=i=>q[i]*CELL*k,Z=(r,c)=>(T.h[q[r]*N+q[c]]-T.min)*k*1.25+3,tri=[],f=(...a)=>tri.push(a),V=(r,c,b)=>[X(c),X(n-1-r),b?0:Z(r,c)];
  for(let r=0;r<n-1;r++)for(let c=0;c<n-1;c++){f(V(r,c),V(r+1,c),V(r,c+1));f(V(r,c+1),V(r+1,c),V(r+1,c+1))}
  for(let i=0;i<n-1;i++){const w=(a,b)=>{f(a(0),b(0),a(1));f(b(0),b(1),a(1))};w(b=>V(0,i,b),b=>V(0,i+1,b));w(b=>V(n-1,i+1,b),b=>V(n-1,i,b));w(b=>V(i+1,0,b),b=>V(i,0,b));w(b=>V(i,n-1,b),b=>V(i+1,n-1,b));
  }
  const m=n-1,per=[];for(let c=0;c<m;c++)per.push([0,c]);for(let r=0;r<m;r++)per.push([r,m]);for(let c=m;c>0;c--)per.push([m,c]);for(let r=m;r>0;r--)per.push([r,0]);
  const mid=[X(m)/2,X(m)/2,0];per.forEach((p,i)=>{const e=per[(i+1)%per.length];f(mid,V(p[0],p[1],1),V(e[0],e[1],1))});
  const d=new DataView(new ArrayBuffer(84+tri.length*50));d.setUint32(80,tri.length,true);tri.forEach((t,i)=>{let o=84+i*50+12;for(const p of t)for(const v of p){d.setFloat32(o,v,true);o+=4}});give(slug()+'-3d-model.stl',d.buffer,'model/stl')};
function planPage(){
  const o=opt(),W=1100,c=(()=>{const l=layer;layer='ter';const x=paint(W);layer=l;return x})(),g=c.getContext('2d'),z=W/(N-1);
  const ln=(p,col)=>{for(const[w,k]of[[9,'#fff'],[5,col]]){g.lineWidth=w;g.strokeStyle=k;g.lineJoin='round';g.beginPath();p.forEach((q,i)=>g[i?'lineTo':'moveTo'](q.x*z,q.y*z));g.stroke()}};if(R.other)ln(R.down.pts,'#0b3f8f');ln(R.up.pts,'#d4002a');
  const all=[...R.up.pts,...R.down.pts],bx=all.map(p=>p.x*z),by=all.map(p=>p.y*z),pad=90,l=Math.max(0,Math.min(...bx)-pad),t=Math.max(0,Math.min(...by)-pad),w=Math.min(W,Math.max(...bx)+pad)-l,h=Math.min(W,Math.max(...by)+pad)-t,k=1000/Math.max(w,h);
  const m=document.createElement('canvas');m.width=w*k;m.height=h*k;const q=m.getContext('2d');q.drawImage(c,l,t,w,h,0,0,w*k,h*k);
  const mk=(p,s)=>{const x=(p.x*z-l)*k,y=(p.y*z-t)*k;q.font='600 24px sans-serif';const tw=q.measureText(s).width+16,lx=clamp(x-tw/2,4,m.width-tw-4),ly=y>60?y-50:y+16;q.fillStyle='#ffd21f';q.fillRect(lx,ly,tw,34);q.fillStyle='#17211d';q.fillText(s,lx+8,ly+25);q.beginPath();q.arc(x,y,9,0,7);q.fill()};mk(S.start,here()&&here().kind==='park'?'Parking':'Start');mk(top0,M.name);places().forEach(c=>mk(c,c.name));
  const bar=1000/CELL*z*k;q.fillStyle='#fff';q.fillRect(14,m.height-46,Math.max(bar+16,172),34);q.fillStyle='#17211d';q.fillRect(22,m.height-22,bar,4);q.font='600 18px sans-serif';q.fillText('1 km   north is up',22,m.height-27);
  const rows=[],leg=(mm,t0,tt,lab)=>{const n=6;let tot=0;const wt=mm.pts.map((p,i)=>{if(i){const a=mm.pts[i-1],dz=p.z-a.z;tot+=(p.d-a.d)/4000+(dz>0?dz/300:-dz/500)}return tot});for(let i=lab?1:0;i<=n;i++){const a=wt.findIndex(v=>v>=tot*i/n-1e-9),p=mm.pts[a<0?mm.pts.length-1:a],[la,lo]=T.toLL(p);rows.push([lab?(i===n?'Back at start':'Going down'):(i===0?'Start':i===n?'Summit':'Climbing'),hhmm(t0+tt*i/n),Math.round(p.z)+' m',fmtKm(p.d+(lab?R.up.dist:0)),la.toFixed(5)+', '+lo.toFixed(5)])}};
  if(!TR){leg(R.up,D.s,E.tUp,0);leg(R.down,D.top+E.stop,E.tDn,1)}
  const ll=p=>T.toLL(p).map(v=>v.toFixed(5)).join(', '),table=TR?TR.map((d,i)=>`<tr><th colspan="2" style="padding-top:16px;font-size:16px">Day ${i+1}, ${esc(d.label)}</th></tr>`+steps(d).map(([t,x])=>`<tr><td><b>${t}</b><td style="white-space:normal">${esc(x)}`).join('')+(d.rest?'':`<tr><td><td style="white-space:normal">${dur(d.walk)} walking, ${fmtKm(d.dist)}, ${Math.round(d.up)} m up, ${Math.round(d.dn)} m down`)+(d.camp?`<tr><td><td>Sleep at ${ll(d.camp)}`:'')).join(''):'<tr><th>Stage<th>Time<th>Height<th>Distance<th>Position</tr>'+rows.map(r=>'<tr><td>'+r.join('<td>')).join('');
  const rl=ruleFor(place0()),pack_=gear(gearKind(),gx()).map(([t,l])=>`<h3 style="margin:14px 0 4px">${t}</h3><ul style="list-style:none;padding:0;margin:0">${l.map(([a,w])=>`<li>&#9744; ${esc(a)}${w?` <span style="color:#53605a">(${esc(w)})</span>`:''}`).join('')}</ul>`).join('');
  const n=esc(M.name),eu=T.lat>34&&T.lat<72&&T.lon>-25&&T.lon<45;
  return`<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${n} plan</title><style>body{font:16px/1.5 system-ui,sans-serif;margin:0 auto;padding:16px;max-width:820px;color:#17211d;background:#fff}h1{margin:0;line-height:1.1}h2{margin:26px 0 8px;font-size:20px}img,svg{max-width:100%;height:auto;display:block}.s{background:#ffd21f;padding:10px 14px;font-weight:700;font-size:20px;display:flex;justify-content:space-between;margin:6px 0}div.t{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:14px}td,th{text-align:left;padding:6px 8px 6px 0;border-bottom:1px solid #ccd;white-space:nowrap}.b{border-bottom:1px solid #17211d;height:34px;margin-bottom:6px;color:#53605a;font-size:14px}li{margin:4px 0}</style><h1>${n}</h1><p>${esc($('sub').textContent)}. ${NAMES[S.kind][0]}, ${o.date}. Level ${E.grade} of 5, ${LEVELS[E.grade-1][0].toLowerCase()}.</p><div class="s"><span>Leave ${o.start}</span><span>${TR?`Summit day ${D.sd+1}, `:'Summit '}${hhmm(D.top)}</span></div>${TR?`<div class="s"><span>${TR.length} days</span><span>${TR.length-1} night${TR.length>2?'s':''} out</span></div>`:''}<div class="s"><span>Up ${dur(E.tUp)}</span><span>Down ${dur(E.tDn)}</span></div>${D.turn&&(TR||D.turn>D.s)?`<div class="s" style="background:#c8102e;color:#fff"><span>Turn round${TR?` on day ${D.sd+1}`:''} by</span><span>${hhmm(D.turn)}</span></div>`:''}<p>${fmtKm(E.dist)}, ${Math.round(E.asc)} m of climbing, back ${TR?`on day ${TR.length} `:''}about ${hhmm(D.back)}.</p>${$('stop').hidden?'':'<p style="border:2px solid #c8102e;padding:10px;font-weight:700">'+esc($('stop').textContent)+'</p>'}<p><b>${here()&&here().kind==='park'?'Park at '+esc(here().name||'the car park')+'</b>, '+ll(S.start)+'.':'Parking</b> is not confirmed for this start, '+ll(S.start)+'. Check before you go.'}</p><h2>Map</h2><img alt="Route map" src="${m.toDataURL('image/jpeg',.82)}"><p>Red is up${R.other?', blue is down':' and down'}. Contours every 100 m.</p><h2>Profile</h2><svg viewBox="0 0 780 190">${profile(780,190,'#17211d').s}</svg><h2>Timeline</h2><div class="t"><table>${table}</table></div>${S.camps.length?`<h2>Overnight rules</h2><p><b>${RK[rl.kind]}.</b> ${esc(rl.t)} Rules change, so check again before you go.</p>`:''}<h2>Watch for</h2><ul>${D.warn.map(x=>'<li>'+x[1]).join('')}<li>This route comes from the shape of the ground only. Check it against an official map, the forecast and closures.</ul><h2>Packing list</h2>${pack_}<h2>Emergency</h2><p>${eu?'Call <b>112</b>, the European emergency number.':'Look up the local mountain rescue number before you leave and write it here.'} Six signals a minute, then a minute's pause, is the alpine distress call.</p>${eu?'':'<div class="b">Mountain rescue</div>'}<div class="b">Person who has this plan</div><div class="b">Their phone</div><div class="b">Raise the alarm if not back by</div><p><a download="${slug()}.gpx" href="data:application/gpx+xml;base64,${btoa(String.fromCharCode(...new TextEncoder().encode(gpx())))}">Save the GPX track</a></p><p><a href="${G.dir(S.start)}">Directions to the parking or start in Google Maps</a></p></html>`}
$('dPlan').onclick=()=>give(slug()+'-plan.html',planPage(),'text/html');
$('gpxIn').onclick=()=>$('fGpx').click();
$('fGpx').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!T)return;const d=new DOMParser().parseFromString(await f.text(),'application/xml');let a=[...d.querySelectorAll('trk')][0]?.querySelectorAll('trkpt');if(!a||!a.length)a=d.querySelectorAll('rtept');
  const p=[...a].map(x=>T.fromLL(+x.getAttribute('lat'),+x.getAttribute('lon')));if(p.length<2)return $('hint').textContent='No route found in that file.';if(!p.every(q=>T.inside(q)))return $('hint').textContent='That route leaves this mountain\'s terrain. Look up its mountain first.';
  let b=0;p.forEach((q,i)=>{if(T.at(q.x,q.y)>T.at(p[b].x,p[b].y))b=i});let up=p.slice(0,b+1);if(up.length<2)up=p;const st=Math.max(1,Math.ceil(up.length/600));up=up.filter((_,i)=>i%st===0||i===up.length-1);if(Math.hypot(up[up.length-1].x-top0.x,up[up.length-1].y-top0.y)>.5)up.push({x:top0.x,y:top0.y});
  push();S={kind:'own',start:up[0],via:[],avoid:S.avoid,fixed:up,camps:[]};solve();$('hint').textContent='Route imported.'};

// ---------- saved plans ----------
const pack=()=>{const o={};for(const k of['date','start','pace','ground','limit','breaks'])o[k]=$(k).value;const L=p=>T.toLL(p).map(v=>+v.toFixed(5));return{name:M.name,id:M.id||null,m:M.id?null:{name:M.name,lat:T.lat,lon:T.lon,ele:M.ele||null,place:M.place||'',exact:1,known:M.known?1:0,tz:M.tz||undefined},k:S.kind,s:L(S.start),v:S.via.map(L),a:S.avoid.map(L),p:S.park?L(S.park):null,c:S.camps.map(p=>[...L(p),p.n,p.side==='down'?1:0,p.hut||0]),d:S.camps.length?(S.days||[]):[],f:S.fixed?S.fixed.map(L):null,loop:$('loop').checked,o,t:Date.now()}};
const okPlan=p=>{if(!p||typeof p!=='object')return null;const m=p.id?INDEX.find(x=>x.id===p.id):p.m;if(!m||!isFinite(m.lat)||!isFinite(m.lon)||Math.abs(m.lat)>84)return null;if(!Object.hasOwn(NAMES,p.k))p.k='quiet';return{...m,name:String(m.name||'Mountain').slice(0,80)}};const openPlan=p=>{const m=okPlan(p);if(m)open(m,p)};
function stash(){if(T&&R)PUT('qs-last',pack())}
let col=null,plans=LS('qs-plans')||{};
function list(){const a=Object.entries(plans).sort((x,y)=>(y[1].t||0)-(x[1].t||0));$('saved').innerHTML=a.map(([id,p])=>`<div class="row"><button data-o="${esc(id)}" style="flex:1;justify-content:space-between"><span>${esc(p.name)}, ${esc((NAMES[p.k]||NAMES.own)[0].toLowerCase())}</span><span class="small">${esc(p.o?.date||'')}</span></button><button data-x="${esc(id)}" aria-label="Delete the ${esc(p.name)} plan">Delete</button></div>`).join('')}
$('save').onclick=async()=>{if(!R)return;const id='p'+Date.now().toString(36),p=pack();plans[id]=p;list();PUT('qs-plans',plans);if(col)try{await col.doc(id).set(p);say('Saved. You will find it on your phone and laptop.')}catch{say('Saved on this device only.')}else say('Saved on this device.')};
$('saved').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.o)return openPlan(plans[b.dataset.o]);const id=b.dataset.x;if(b.dataset.sure){delete plans[id];PUT('qs-plans',plans);list();if(col)try{await col.doc(id).delete()}catch{}}else{b.dataset.sure=1;b.textContent='Delete for good'}};
async function sync(){try{const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return;const uid=await user.id();if(!uid)return;col=db.collection('data/users/'+uid);
  col.onSnapshot(s=>{if(s.metadata?.fromCache&&!s.docs.length)return;const n={};s.docs.forEach(d=>n[d.id]=d.data());plans=n;PUT('qs-plans',plans);list()},()=>{})}catch(x){console.warn(x)}}

// ---------- hosted app only: install, position, plan links ----------
if(PWA){
  for(const e of document.querySelectorAll('.pwa'))e.hidden=false;
  if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  let ask=null;const app=matchMedia('(display-mode:standalone)').matches||navigator.standalone,ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  $('inst').hidden=app;$('instTx').textContent=ios?'In Safari, tap Share, then Add to Home Screen.':'In Chrome or Edge, press Install. In Safari on a Mac, choose File, then Add to Dock.';$('instB').hidden=true;
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;$('instB').hidden=false});addEventListener('appinstalled',()=>$('inst').hidden=true);$('instB').onclick=()=>{if(ask){ask.prompt();ask=null;$('instB').hidden=true}};
  let w=null;$('gps').onclick=()=>{const off=()=>{navigator.geolocation.clearWatch(w);w=null;me=null;$('gps').setAttribute('aria-pressed',false);drawRoute()};if(w!==null)return off();if(!T||!navigator.geolocation)return;$('gps').setAttribute('aria-pressed',true);$('hint').textContent='Finding your position.';
    w=navigator.geolocation.watchPosition(p=>{if(!T)return;const q=T.fromLL(p.coords.latitude,p.coords.longitude);if(!T.inside(q)){me=null;$('hint').textContent='You are not on this map. It covers 12 km around the summit.';return}me=q;let d=1e9;for(const a of[...R.up.pts,...R.down.pts])d=Math.min(d,Math.hypot(a.x-q.x,a.y-q.y)*CELL);$('hint').textContent=`You are at ${Math.round(T.at(q.x,q.y))} m, ${d<60?'on the route':Math.round(d/10)*10+' m from the route'}. Accurate to ${Math.round(p.coords.accuracy)} m.`;drawRoute()},e=>{$('hint').textContent=e.code===1?'Position is turned off for this app.':'No position yet. Try with a clear view of the sky.';if(e.code===1)off()},{enableHighAccuracy:true,maximumAge:5000,timeout:30000})};
  $('link').onclick=async()=>{if(!R)return;const b=btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({...pack(),f:null})))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),u=location.origin+location.pathname+'#p='+b;try{if(matchMedia('(pointer:coarse)').matches&&navigator.share)await navigator.share({title:M.name+' plan',url:u});else{await navigator.clipboard.writeText(u);say('Link copied. Open it on your phone to get this plan there.')}}catch(x){if(x.name!=='AbortError')say('The link could not be copied.')}};
}
// ---------- go ----------
{const p=LS('qs-reg');if(p&&[...$('reg').options].some(o=>o.value===p))$('reg').value=p;chips()}
$('date').value=today();list();btns();frame();if(window.claude?.use)sync();
const boot=d=>{let p=d&&d.k?d:null;
  if(!p&&PWA&&location.hash.startsWith('#p=')){try{p=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(location.hash.slice(3).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))))}catch{}history.replaceState(null,'',location.pathname)}
  p=p||LS('qs-last');if(okPlan(p)){if(p.o&&p.o.date<today()){p.o.date=today();delete p.o.ground}openPlan(p)}else open(INDEX.find(m=>PWA?m.name==='Carrauntoohil':m.id==='herzogstand'))};
const hot=window.claude?.hot;hot?.snapshot?.(()=>T&&R?pack():{});if(hot?.ready)hot.ready(boot);else boot(hot?.data);
}
