// Minimal reader for vector map tiles (Mapbox Vector Tile format). Returns {layer:[{t:type,p:tags,g:[[x,y]...]}]} with 0..1 coordinates.
function readTile(buf){
  const b=new Uint8Array(buf),dv=new DataView(b.buffer,b.byteOffset,b.byteLength),td=new TextDecoder(),out={};
  const vi=o=>{let r=0,m=1,x;do{x=b[o.i++];r+=(x&127)*m;m*=128}while(x&128);return r};
  const each=(i,end,f)=>{const o={i};while(o.i<end){const k=vi(o),n=Math.floor(k/8),w=k&7;if(w===2){const l=vi(o),s=o.i;f(n,s,s+l);o.i=s+l}else if(w===0)f(n,vi(o));else if(w===5){f(n,o.i);o.i+=4}else if(w===1){f(n,o.i);o.i+=8}else throw Error('tile')}};
  each(0,b.length,(n,s,e)=>{if(n!==3)return;let name='',ext=4096;const keys=[],vals=[],fs=[];
    each(s,e,(n,a,z)=>{if(n===1)name=td.decode(b.subarray(a,z));else if(n===2)fs.push([a,z]);else if(n===3)keys.push(td.decode(b.subarray(a,z)));else if(n===5)ext=a;
      else if(n===4){let v=null;each(a,z,(n,p,q)=>{v=n===1?td.decode(b.subarray(p,q)):n===2?dv.getFloat32(p,true):n===3?dv.getFloat64(p,true):n===7?!!p:p});vals.push(v)}});
    out[name]=fs.map(([a,z])=>{const f={t:0,p:{},g:[]};each(a,z,(n,p,q)=>{
      if(n===3)f.t=p;else if(n===2){const o={i:p};while(o.i<q){const k=vi(o);f.p[keys[k]]=vals[vi(o)]}}
      else if(n===4){const o={i:p};let x=0,y=0,l=null;while(o.i<q){const c=vi(o),id=c&7,m=c>>3;if(id===7){if(l&&l.length)l.push(l[0]);continue}for(let k=0;k<m;k++){const u=vi(o),v=vi(o);x+=u%2?-(u+1)/2:u/2;y+=v%2?-(v+1)/2:v/2;if(id===1){l=[];f.g.push(l)}l.push([x/ext,y/ext])}}}});return f})});
  return out;
}
if(typeof module!=='undefined')module.exports={readTile};
