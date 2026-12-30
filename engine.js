// Terrain, routing and estimates. No page code in here.
const N=301,CELL=40,MID=150,RAD=Math.PI/180;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

async function unpack(b64){ // int16 half-metres, delta coded, deflated
  const raw=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
  const buf=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const n=N*N,d=new Int16Array(n),h=new Float32Array(n);
  for(let i=0;i<n;i++)d[i]=buf[i]|(buf[n+i]<<8);
  let first=0;
  for(let r=0;r<N;r++){let v=first=first+d[r*N];h[r*N]=v/2;for(let c=1;c<N;c++){v+=d[r*N+c];h[r*N+c]=v/2}}
  return h;
}

class Terrain{
  constructor(h,lat,lon){
    this.h=h;this.lat=lat;this.lon=lon;this.kx=111320*Math.cos(lat*RAD);this.ky=111320;
    const s=this.slope=new Float32Array(N*N);let lo=1e9,hi=-1e9;
    for(let r=0;r<N;r++)for(let c=0;c<N;c++){
      const i=r*N+c,cl=Math.max(c-1,0),cr=Math.min(c+1,N-1),ru=Math.max(r-1,0),rd=Math.min(r+1,N-1);
      s[i]=Math.atan(Math.hypot((h[r*N+cr]-h[r*N+cl])/((cr-cl)*CELL),(h[rd*N+c]-h[ru*N+c])/((rd-ru)*CELL)))/RAD;
      if(h[i]<lo)lo=h[i];if(h[i]>hi)hi=h[i];
    }
    this.min=lo;this.max=hi;this.lake=this.findLakes();
    this.path=new Uint8Array(N*N);this.hub=[];this.osm=null;
  }
  findLakes(){ // large, dead-level patches
    const {h}=this,flat=new Uint8Array(N*N),out=new Uint8Array(N*N);
    for(let r=1;r<N-1;r++)for(let c=1;c<N-1;c++){const i=r*N+c;let ok=1;
      for(const d of[-N-1,-N,-N+1,-1,1,N-1,N,N+1])if(Math.abs(h[i+d]-h[i])>.5){ok=0;break}flat[i]=ok}
    for(let i=0;i<N*N;i++)if(flat[i]===1){
      const q=[i],z=h[i];flat[i]=2;
      for(let k=0;k<q.length;k++)for(const d of[-N,-1,1,N]){const j=q[k]+d;if(flat[j]===1&&Math.abs(h[j]-z)<=1){flat[j]=2;q.push(j)}}
      if(q.length>90)for(const j of q)for(const d of[-N-1,-N,-N+1,-1,0,1,N-1,N,N+1])out[j+d]=1;
    }
    return out;
  }
  at(x,y){ // height at fractional grid column x, row y
    x=clamp(x,0,N-1.001);y=clamp(y,0,N-1.001);const c=x|0,r=y|0,u=x-c,v=y-r,i=r*N+c,h=this.h;
    return (h[i]*(1-u)+h[i+1]*u)*(1-v)+(h[i+N]*(1-u)+h[i+N+1]*u)*v;
  }
  slopeAt(x,y){return this.slope[Math.round(clamp(y,0,N-1))*N+Math.round(clamp(x,0,N-1))]}
  toLL(p){return[this.lat+(MID-p.y)*CELL/this.ky,this.lon+(p.x-MID)*CELL/this.kx]}
  fromLL(lat,lon){return{x:(lon-this.lon)*this.kx/CELL+MID,y:MID-(lat-this.lat)*this.ky/CELL}}
  inside(p){return p.x>=1&&p.y>=1&&p.x<=N-2&&p.y<=N-2}
  peakNear(p,cells,ele){let b=null,z=-1e9;
    if(ele){let bd=1e9;const h=this.h; // nearest local top close to the known height
      for(let r=Math.max(4,Math.round(p.y-cells));r<=Math.min(N-5,p.y+cells);r++)for(let c=Math.max(4,Math.round(p.x-cells));c<=Math.min(N-5,p.x+cells);c++){const i=r*N+c;if(Math.abs(h[i]-ele)>Math.max(90,ele*.03))continue;let ok=1;for(let y=-4;y<5&&ok;y++)for(let x=-4;x<5;x++)if(h[i+y*N+x]>h[i]){ok=0;break}
        const d=Math.hypot(c-p.x,r-p.y)+Math.abs(h[i]-ele)*.25;if(ok&&d<bd){bd=d;b={x:c,y:r}}}
      if(b)return b}
    for(let r=Math.max(1,Math.round(p.y-cells));r<=Math.min(N-2,p.y+cells);r++)for(let c=Math.max(1,Math.round(p.x-cells));c<=Math.min(N-2,p.x+cells);c++)
      if(this.h[r*N+c]>z){z=this.h[r*N+c];b={x:c,y:r}}return b}
}

const NB=[];for(const[a,b]of[[1,0],[0,1],[1,1],[1,-1],[2,1],[1,2],[2,-1],[1,-2]]){NB.push([a,b],[-a,-b])}
// Least-effort search. rev: costs are for walking towards `src`. mult: per-cell multiplier. dst: stop early.
function search(T,src,{limit=35,mult=null,rev=false,dst=null}={}){
  const {h,slope,lake,path}=T,n=N*N,D=new Float32Array(n).fill(Infinity),from=new Int32Array(n).fill(-1),done=new Uint8Array(n);
  const s=Math.round(src.y)*N+Math.round(src.x),g=dst?Math.round(dst.y)*N+Math.round(dst.x):-1;
  let K=[],V=[];
  const push=(k,v)=>{let i=K.length;K.push(k);V.push(v);while(i){const p=(i-1)>>1;if(K[p]<=k)break;K[i]=K[p];V[i]=V[p];i=p}K[i]=k;V[i]=v};
  const pop=()=>{const v=V[0],k=K.pop(),w=V.pop(),m=K.length;if(m){let i=0;for(;;){let c=2*i+1;if(c>=m)break;if(c+1<m&&K[c+1]<K[c])c++;if(K[c]>=k)break;K[i]=K[c];V[i]=V[c];i=c}K[i]=k;V[i]=w}return v};
  D[s]=0;push(0,s);
  while(K.length){
    const i=pop();if(done[i])continue;done[i]=1;if(i===g)break;
    const r=(i/N)|0,c=i-r*N;
    for(const[dx,dy]of NB){
      const x=c+dx,y=r+dy;if(x<1||y<1||x>N-2||y>N-2)continue;
      const j=y*N+x;if(done[j])continue;
      const dist=Math.hypot(dx,dy)*CELL,dz=rev?h[i]-h[j]:h[j]-h[i];
      let t=dist/4000+(dz>0?dz/300:-dz/700);
      let st=slope[j];if(dx*dx+dy*dy>2){const m=slope[(r+(dy>>1))*N+c+(dx>>1)];if(m>st)st=m}
      const grade=Math.atan(Math.abs(dz)/dist)/RAD;if(grade>22)t*=1+(grade-22)*.12;
      const over=st-limit;if(over>0)t*=1+over*over*.35;else if(st>22)t*=1+(st-22)*.03;
      if(lake[j]&&!(T.ways&&(T.ways.path[j]||T.ways.lane[j])))t*=80;if(T.cost)t*=T.cost[j];else if(path[j])t*=.55;else if(T.lane&&T.lane[j])t*=.7;else if(T.river&&T.river[j])t*=15;if(mult)t*=mult[j];
      const nd=D[i]+t;if(nd<D[j]){D[j]=nd;from[j]=i;push(nd,j)}
    }
  }
  return{D,from,s};
}
function trace(res,p){let i=Math.round(p.y)*N+Math.round(p.x);const out=[];while(i>=0){out.push({x:i%N,y:(i/N)|0});i=res.from[i]}return out}
// Multiplier that grows close to a line or point. Leaves `free` cells around the given points untouched.
function shy(mult,pts,radius,k,freeAt=[],free=0){
  const best=new Float32Array(N*N);
  for(const p of pts){const R=Math.ceil(radius);
    for(let r=Math.max(0,Math.round(p.y)-R);r<=Math.min(N-1,Math.round(p.y)+R);r++)for(let c=Math.max(0,Math.round(p.x)-R);c<=Math.min(N-1,Math.round(p.x)+R);c++){
      const d=Math.hypot(c-p.x,r-p.y);if(d<radius){const v=k*(1-d/radius),i=r*N+c;if(v>best[i])best[i]=v}}}
  for(let i=0;i<N*N;i++)if(best[i]){let f=1;for(const a of freeAt)f=Math.min(f,Math.hypot(i%N-a.x,((i/N)|0)-a.y)/free);mult[i]+=best[i]*f}
  return mult;
}
const ones=()=>new Float32Array(N*N).fill(1);
function smooth(p){for(let k=0;k<2;k++)p=p.map((q,i)=>i&&i<p.length-1?{x:(p[i-1].x+2*q.x+p[i+1].x)/4,y:(p[i-1].y+2*q.y+p[i+1].y)/4}:q);return p}

// Valley start with the least effort to the summit; `away` lists starts to approach from a different side.
function findStart(T,top,res,away=[]){
  const z=T.h[Math.round(top.y)*N+Math.round(top.x)],cap=T.min+(z-T.min)*.38;let best=null,bv=Infinity;
  if(T.starts&&T.starts.length){ // only places to leave a car
    for(const p of T.starts){const r=Math.round(p.y),c=Math.round(p.x);if(Math.hypot(c-top.x,r-top.y)*CELL<700&&T.starts.length>1)continue;
      let v=res.D[r*N+c];for(const a of away){let t=Math.abs(Math.atan2(r-top.y,c-top.x)-Math.atan2(a.y-top.y,a.x-top.x));if(t>Math.PI)t=2*Math.PI-t;if(t<1.2)v*=1+(1.2-t)*.6}
      if(v<bv){bv=v;best={x:c,y:r}}}
    if(best)return best}
  for(const relax of[0,1]){
    for(let r=4;r<N-4;r+=2)for(let c=4;c<N-4;c+=2){const i=r*N+c,d=Math.hypot(c-top.x,r-top.y)*CELL;
      if(d<2200||T.lake[i]||T.slope[i]>(relax?20:9)||T.h[i]>cap+(relax?(z-T.min)*.3:0))continue;
      let v=res.D[i];for(const a of away){let t=Math.abs(Math.atan2(r-top.y,c-top.x)-Math.atan2(a.y-top.y,a.x-top.x));if(t>Math.PI)t=2*Math.PI-t;if(t<1.2)v*=1+(1.2-t)*.9}
      if(v<bv){bv=v;best={x:c,y:r}}}
    if(best)return best}
  return{x:20,y:20};
}

function gain(z){let up=0,dn=0,a=z[0];for(const v of z){if(v-a>6){up+=v-a;a=v}else if(a-v>6){dn+=a-v;a=v}}const e=z[z.length-1]-a;if(e>0)up+=e;else dn-=e;return{up,dn}}
// DIN 33466 walking time: 4 km/h on the flat, 300 m/h up, 500 m/h down, larger part plus half the smaller.
function din(km,up,dn){const a=km/4,b=up/300+dn/500;return Math.max(a,b)+Math.min(a,b)/2}
const PACE={easy:1.3,steady:1,fast:.75},GROUND={path:1,rough:1.3,snow:1.4};

function measure(T,pts){ // adds z, slope, cumulative d to a path
  let d=0;const out=pts.map((p,i)=>{if(i)d+=Math.hypot(p.x-pts[i-1].x,p.y-pts[i-1].y)*CELL;return{x:p.x,y:p.y,z:T.at(p.x,p.y),s:T.slopeAt(p.x,p.y),d}});
  const g=gain(out.map(p=>p.z));return{pts:out,dist:d,...g};
}
function estimate(T,up,down,o){
  const alt=1+Math.max(0,(up.pts[up.pts.length-1].z-2500)/100)*.01,f=PACE[o.pace]*GROUND[o.ground]*alt*(o.load||1);
  const leg=m=>din(m.dist/1000,m.up,m.dn)*f;
  const hu=leg(up),hd=leg(down),brk=o.breaks?1/6:0;
  const tUp=hu*(1+brk),tDn=hd*(1+brk),stop=.5;
  const all=[...up.pts,...down.pts].map(p=>p.s).sort((a,b)=>a-b),p95=all[Math.floor((all.length-1)*.95)];
  const step=(v,a)=>1+a.filter(x=>v>=x).length;
  const asc=up.up+down.up,hrs=tUp+tDn;
  const tech=step(p95,[20,28,35,42]),effort=Math.max(step(asc,[400,800,1300,1900]),step(hrs,[3,5.5,8,11]));
  const snow=o.ground==='snow'?1:0,grade=clamp(Math.max(tech+snow,effort),1,5);
  let ava=0;for(const m of[up,down])for(let i=1;i<m.pts.length;i++)if(m.pts[i].s>=30)ava+=m.pts[i].d-m.pts[i-1].d;
  return{tUp,tDn,stop,total:tUp+tDn+stop,asc,dist:up.dist+down.dist,p95,max:all[all.length-1],tech,effort,grade,ava};
}
const LEVELS=[
 ['Easy walk','Fine for beginners and families used to walking.'],
 ['Moderate hike','For regular walkers with proper boots.'],
 ['Hard hike','For fit, experienced hillwalkers who are sure-footed.'],
 ['Scramble','For experienced scramblers who are happy using hands on exposed ground.'],
 ['Mountaineering','For mountaineers with the skills and kit for steep rock or snow, or with a guide.']];

// Quietness is a model, not a head count: closeness to the obvious line, how known the peak is, and when you go.
function quiet(T,up,main,o){
  let near=0;const m=main.filter((_,i)=>i%2===0);
  for(const p of up.pts){let d=1e9;for(const q of m){const e=Math.hypot(p.x-q.x,p.y-q.y);if(e<d)d=e}if(d*CELL<350)near++}
  const share=near/up.pts.length,day=new Date(o.date+'T12:00'),wd=day.getDay(),south=T.lat<0,mo=(day.getMonth()+(south?6:0))%12;
  const wk=wd===0||wd===6?1:.6,se=mo>=6&&mo<=8?1:mo===4||mo===5||mo===9?.75:.45,hh=+o.start.split(':')[0],hr=hh<7?.55:hh<9?.8:hh<13?1:.65;
  const busy=(.62*share+.38*o.pop)*wk*se*hr;
  return{score:clamp(Math.round(10-busy*10),1,10),share,wk,se,hr};
}

// Sunrise and sunset, hours UTC (standard solar equations)
function sun(date,lat,lon){
  const[y,m,d]=date.split('-').map(Number),n=Math.round((Date.UTC(y,m-1,d,12)-Date.UTC(2000,0,1,12))/864e5);
  const J=n-lon/360,M=(357.5291+.98560028*J)%360,C=1.9148*Math.sin(M*RAD)+.02*Math.sin(2*M*RAD)+.0003*Math.sin(3*M*RAD),L=(M+C+282.9372)%360;
  const tr=J+.0053*Math.sin(M*RAD)-.0069*Math.sin(2*L*RAD),dec=Math.asin(Math.sin(L*RAD)*Math.sin(23.44*RAD));
  const cw=(Math.sin(-.833*RAD)-Math.sin(lat*RAD)*Math.sin(dec))/(Math.cos(lat*RAD)*Math.cos(dec));
  if(cw>1)return{none:'dark'};if(cw<-1)return{none:'light'};
  const w=Math.acos(cw)/RAD/360,h=j=>(j-n)*24+12;return{rise:h(tr-w),set:h(tr+w)};
}
function offset(date,lon,tz){ // hours from UTC at the mountain
  if(!tz)return Math.round(lon/15);
  const d=new Date(date+'T12:00Z'),p=new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d).split(':');
  let h=+p[0]+p[1]/60-12;return h;
}
const hhmm=h=>{const t=Math.round(((h%24)+24)%24*60)%1440;return String(t/60|0).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
const dur=h=>{const m=Math.round(h*60/5)*5;return((m>=60?(m/60|0)+' h ':'')+(m%60||m<60?m%60+' min':'')).trim()};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');

if(typeof module!=='undefined')module.exports={unpack,Terrain,search,trace,shy,ones,smooth,findStart,measure,estimate,quiet,sun,offset,hhmm,dur,N,CELL};
