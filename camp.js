// Overnight rules, camp finder and gear lists. No page code in here.
// Rules were checked against the linked pages on 30 December 2026. kind: right, ask, mixed, no. nights: most nights in one place.
const UNKNOWN={kind:'ask',t:'This app has no checked rule for this place. Ask the park office, land manager or local authority before you camp. High peaks and national parks often need a permit.',u:'',n:''};
const RULES=[
 {...UNKNOWN,m:/australia|italy|italia|south tyrol|new zealand/i},
 {m:/scotland/i,kind:'right',nights:3,t:'Lightweight camping in small groups is part of the right of responsible access, for two or three nights in one place. Some loch shores in Loch Lomond and The Trossachs need a permit from 1 March to 30 September.',u:'https://www.outdooraccess-scotland.scot/practical-guide-all/camping',n:'Scottish Outdoor Access Code'},
 {m:/northern ireland/i,kind:'ask',t:"There is no right to wild camp. You need the landowner's permission.",u:'https://www.nidirect.gov.uk/articles/countryside-code',n:'nidirect Countryside Code'},
 {m:/ireland/i,kind:'ask',t:"There is no right to wild camp, so ask the landowner. Some national parks allow it under their own code. Killarney National Park allows no camping or campfires.",u:'https://www.leavenotraceireland.org/',n:'Leave No Trace Ireland'},
 {m:/wales|cymru/i,kind:'ask',t:"You need the landowner's permission.",u:'https://thebmc.co.uk/en/supreme-court-rules-that-wild-camping-on-dartmoor-is-legal',n:'British Mountaineering Council'},
 {m:/england/i,kind:'ask',t:"You need the landowner's permission. The exception is the Dartmoor Commons, where backpack camping is a legal right with some limits.",u:'https://thebmc.co.uk/en/supreme-court-rules-that-wild-camping-on-dartmoor-is-legal',n:'British Mountaineering Council'},
 {m:/united kingdom/i,kind:'ask',t:"Scotland gives a right to camp responsibly. In the rest of the UK you need the landowner's permission, apart from the Dartmoor Commons.",u:'https://www.outdooraccess-scotland.scot/practical-guide-all/camping',n:'Scottish Outdoor Access Code'},
 {m:/finland/i,kind:'right',t:"Everyman's rights cover short stays in a tent. In national parks and other protected areas, camp only at the marked sites unless that park says otherwise. Open fires need the landowner's permission.",u:'https://www.luontoon.fi/en/articles/everymans-rights',n:'Luontoon.fi'},
 {m:/norway/i,kind:'right',nights:2,t:'You may camp on uncultivated land at least 150 m from houses and cabins, for up to two nights in one place. Some popular areas and reserves have their own rules.',u:'https://www.visitnorway.com/plan-your-trip/travel-tips-a-z/right-of-access',n:'Visit Norway'},
 {m:/sweden/i,kind:'right',nights:2,t:'You may camp for a night or two in one place, away from homes and farmland. National parks and reserves have special rules, and some ban tents.',u:'https://www.naturvardsverket.se/en/topics/the-right-of-public-access/activities-and-places/camping--tents/',n:'Swedish Environmental Protection Agency'},
 {m:/iceland/i,kind:'mixed',nights:1,t:'Up to three tents may stay one night on uncultivated land if no campsite is close by and the owner has not forbidden it. Many protected areas allow only marked sites.',u:'https://visiticeland.com/article/camping-in-iceland',n:'Visit Iceland'},
 {m:/tyrol|tirol|austria\/germany/i,kind:'no',t:'Camping outside campsites is banned in Tyrol, and that includes a planned bivouac. Only an unplanned emergency bivouac is allowed. Stay in a hut instead.',u:'https://www.oesterreich.gv.at/themen/reisen_und_freizeit/freizeit-in-der-natur/campen/Seite.3390007.html',n:'oesterreich.gv.at'},
 {m:/austria/i,kind:'mixed',nights:1,t:'Rules differ by state. Camping in forest is banned everywhere, and Tyrol, Carinthia and Lower Austria ban it outside campsites. Huts are the safe choice.',u:'https://www.bergwelten.com/a/wildcampen-in-oesterreich-das-musst-du-wissen',n:'Bergwelten'},
 {m:/bavaria|bayern/i,kind:'ask',t:"Tents and planned bivouacs need a marked site or the landowner's agreement. Protected areas generally allow no overnight stays.",u:'https://www.regierung.schwaben.bayern.de/mam/ueber_uns/orga_uebersicht/b5/gipfelknigge.pdf',n:'Government of Swabia'},
 {m:/switzerland/i,kind:'mixed',nights:1,t:'One night above the tree line in a small group is usually tolerated. It is banned in the National Park, game reserves, wildlife rest areas and many nature reserves. Cantons and communes set the details.',u:'https://www.myswitzerland.com/en/experiences/summer-autumn/hiking/stopping-off-for-food-and-lodging-along-the-way',n:'Switzerland Tourism'},
 {m:/france/i,kind:'mixed',nights:1,t:'Many parks allow a one-night bivouac from about 19:00 to 9:00, often only an hour or more from a road or beside certain huts. Each park and commune sets its own rules.',u:'https://www.ffrandonnee.fr/s-informer/actualites/le-bivouac-dans-les-parcs-nationaux',n:'FFRandonnée'}];
const ruleFor=p=>RULES.find(r=>r.m.test(p||''))||UNKNOWN;
const RK={right:'Allowed, with conditions',ask:'Permission needed',mixed:'Depends on the exact place',no:'Not allowed'};

const DIRS=['north','north-east','east','south-east','south','south-west','west','north-west'];
function spread(mask){ // distance in cells to the nearest marked cell
  const d=new Float32Array(N*N).fill(1e9),D=Math.SQRT2;for(let i=0;i<N*N;i++)if(mask[i])d[i]=0;
  for(let r=1;r<N-1;r++)for(let c=1;c<N-1;c++){const i=r*N+c;d[i]=Math.min(d[i],d[i-1]+1,d[i-N]+1,d[i-N-1]+D,d[i-N+1]+D)}
  for(let r=N-2;r>0;r--)for(let c=N-2;c>0;c--){const i=r*N+c;d[i]=Math.min(d[i],d[i+1]+1,d[i+N]+1,d[i+N+1]+D,d[i+N-1]+D)}
  return d;
}
function look(T,x,y,sunAz){ // what a camp at x,y would see and how safe it is
  const z=T.at(x,y)+1.5,open=[],hor=[];let see=0,drop=0,slide=0,rock=0;
  for(let a=0;a<24;a++){const t=a*15*RAD,dx=Math.sin(t),dy=-Math.cos(t);let mx=-90,vis=0,n=0;
    for(let k=1.5;k<130;k*=1.16){const px=x+dx*k,py=y+dy*k;if(px<1||py<1||px>N-2||py>N-2)break;const h=T.at(px,py),an=Math.atan2(h-z,k*CELL)/RAD;n++;
      if(an>=mx){vis++;mx=an;if(z-h>drop)drop=z-h}
      if(k<25&&an>18&&T.slopeAt(px,py)>=30)slide=1;if(k<12&&an>30)rock=1}
    see+=n?vis/n:0;hor.push(mx);open.push(mx<4?1:mx<9?.5:0)}
  let s=0,m=0;for(let r=-10;r<=10;r+=2)for(let c=-10;c<=10;c+=2){s+=T.at(x+c,y+r);m++}
  const tpi=z-1.5-s/m,op=open.reduce((a,b)=>a+b)/24,view=clamp(.5*op+.25*see/24+.25*Math.min(1,drop/600),0,1);
  const sec=DIRS.map((_,i)=>open[(i*3+23)%24]+open[i*3]+open[(i*3+1)%24]),at=az=>hor[Math.round(((az%360)+360)%360/15)%24];
  return{view,tpi,slide,rock,drop,sec,set:sunAz!==null&&at(360-sunAz)<5,rise:sunAz!==null&&at(sunAz)<5};
}
// Flat, dry, open ground with a view. start/top: Dijkstra results from the start and towards the summit.
function findCamps(T,top,fromStart,toTop,o){
  const wet=new Uint8Array(N*N);for(let i=0;i<N*N;i++)wet[i]=T.lake[i]||(T.water&&T.water[i])?1:0;
  const W=spread(wet),lake=spread(T.lake),road=T.road?spread(T.road):null,home=T.homes?spread(T.homes):null,zt=T.h[Math.round(top.y)*N+Math.round(top.x)],rel=Math.max(zt-T.min,1),c=[];
  for(let r=8;r<N-8;r+=2)for(let q=8;q<N-8;q+=2){const i=r*N+q;if(lake[i]<1.6||T.slope[i]>7||T.h[i]<T.min+rel*.18)continue;
    if(Math.max(T.slope[i-1],T.slope[i+1],T.slope[i-N],T.slope[i+N])>12)continue;if(road&&road[i]<8)continue;
    if(W[i]<1)continue;if(T.field&&(T.field[i]||T.land[i]===2||T.land[i]===5))continue;if(home&&home[i]<6)continue;if(Math.hypot(q-top.x,r-top.y)<5||fromStart[i]>14||toTop[i]>14)continue;
    let near=0;for(const h of T.hub)if(Math.hypot(h.x-q,h.y-r)<8)near=1;if(near)continue;c.push([q,r,i])}
  const out=[];for(const[x,y,i]of c){const v=look(T,x,y,o.az);if(o.snow&&v.slide||v.rock||v.tpi<-22)continue;
    const w=T.water||W[i]<40?(W[i]<3?.7:W[i]<16?1:W[i]<30?.5:.1):.3,sh=v.tpi>45?.15:v.tpi>25?.5:1,hi=clamp((T.h[i]-T.min)/rel*1.3,0,1);
    out.push({x,y,z:T.h[i],s:T.slope[i],q:.46*v.view+.14*w+.16*sh+.16*hi+.04*(v.set||v.rise)+.04*(v.slide?0:1),water:W[i]*CELL,...v,up:fromStart[i],det:Math.max(0,fromStart[i]+toTop[i]-toTop[o.si])})}
  out.sort((a,b)=>(b.q-b.det*.02)-(a.q-a.det*.02));const pick=[];for(const p of out){if(pick.every(k=>Math.hypot(k.x-p.x,k.y-p.y)>24))pick.push(p);if(pick.length>=12)break}
  return pick;
}
function spotText(T,p){
  const b=[`${Math.round(p.z)} m high`,p.s<4?'flat ground':'gently sloping ground'];
  const op=p.sec.map((v,i)=>[v,i]).filter(v=>v[0]>=2.5).map(v=>v[1]);
  b.push(op.length>=7?'open views all round':op.length?'open to the '+op.slice(0,3).map(i=>DIRS[i]).join(', '):'partly closed in by higher ground');
  if(p.set&&p.rise)b.push('sunrise and sunset both clear');else if(p.set)b.push('clear sunset');else if(p.rise)b.push('clear sunrise');
  b.push(p.tpi>25?'exposed, so only for calm nights':'some shelter from the ground around');
  b.push(p.water<1300&&(T.water||p.water<1300)?`mapped water about ${Math.max(50,Math.round(p.water/50)*50)} m away`:T.water?'no mapped water nearby':'water not mapped, so carry it');
  if(p.slide)b.push('steep slopes above, so avoid in snow or heavy rain');
  const s=b.join(', ');return s[0].toUpperCase()+s.slice(1)+'.';
}

// Gear: [item, why]. x describes the route and trip.
function gear(kind,x){
  const g=[];const add=(t,...l)=>{l=l.filter(Boolean);if(l.length)g.push([t,l])};
  add('Navigation and emergency',['Map and compass','a phone can die or lose signal'],['Phone, fully charged, with this plan saved','keep it warm in cold weather'],['Power bank and cable',x.days>1?`enough for ${x.days} days`:'for navigation and calls'],['Head torch and spare batteries',x.dark?'part of this route is in the dark':'in case you are slower than planned'],['First aid kit and blister plasters',''],['Whistle','six blasts a minute is the distress signal'],['Survival bag or group shelter','for waiting out an injury or bad weather'],(x.quiet||x.days>1)&&['Satellite messenger or beacon','quiet routes often have no signal and no passers-by']);
  add('Clothing',['Walking boots with good grip',x.tech>=3?'stiff soles help on this steepness':''],['Waterproof jacket and trousers',''],['Warm mid layer and spare insulated layer','for stops and the summit'],['Moisture-wicking base layer','avoid cotton'],['Hat and gloves',x.cold?'plus a spare pair of gloves':'summits are colder than the valley'],x.cold&&['Gaiters and warm socks',''],x.high&&['Sunglasses and strong sun cream','UV rises with height and reflects off snow'],!x.cold&&!x.high&&['Sun hat, sun cream and insect repellent','']);
  add('Food and water',['Water, about '+x.water+' litres each',`for about ${x.hrs} of walking on the longest day`],['Lunch, snacks and spare food','']);
  add('Useful on this route',(x.steep||x.climb>900)&&['Walking poles',`they save your knees on ${x.climb} m of climbing`],['Rucksack with a waterproof liner',x.days>1?'50 to 70 litres for camping':'25 to 35 litres'],x.scr&&['Helmet','for loose rock on steep ground'],x.snow&&kind!=='alp'&&['Ice axe and crampons that fit your boots','only if you know how to use them'],x.ava&&['Avalanche transceiver, shovel and probe','one set each, and practise first']);
  if(kind==='alp')add('Mountaineering',['Mountaineering boots that take crampons',''],['Crampons, fitted at home',''],['Ice axe',''],['Climbing helmet',''],['Harness, belay device and screwgate karabiners',''],['Rope','length and type depend on the route'],['Slings, prusik loops and a small rack','to suit the route description'],['Crevasse rescue kit','if any part crosses a glacier'],['Goggles and expedition gloves',''],['Route description and an up-to-date conditions report','this app does not grade climbing pitches']);
  if(kind==='camp'){
    if(x.tent)add('Sleeping',[x.cold?'Four-season tent':'Three-season tent that stands up to wind','muted colours blend in'],['Pegs and guy lines','longer pegs for soft or snowy ground'],['Sleeping bag',x.cold?'comfort rating at or below the coldest night forecast':'comfort rating a little below the forecast low'],[x.cold?'Two mats, or one with an R-value of 5 or more':'Insulated sleeping mat','the ground takes more heat than the air'],['Dry sleeping clothes in a dry bag','']);
    else add('Sleeping in huts',['Hut booking confirmation','popular huts fill up'],['Sleeping bag liner','most huts ask for one'],['Hut shoes, earplugs and cash','']);
    add('Kitchen',x.tent&&['Stove, fuel and lighter',`fuel for ${x.days-1} night${x.days>2?'s':''}, plus spare`],x.tent&&['Pot, mug and spoon',''],['Food for '+x.days+' days, plus one spare day','many walkers pack 600 to 800 g of dry food each per day'],['Water filter or purification tablets','treat stream and lake water'],['Water bags for camp','fill up before you leave the last stream']);
    add('Camp care',['Trowel, toilet paper and bags','go at least 60 m from water and carry the paper out'],['Rubbish bags','take everything home'],['Repair kit','tape, cord, needle and mat patches'],['Hand gel and small wash kit',''],x.days>2&&['Spare socks and base layer','one set to walk in, one kept dry']);
  }
  return g;
}
if(typeof module!=='undefined')module.exports={findCamps,ruleFor,gear,spotText,spread,look};
