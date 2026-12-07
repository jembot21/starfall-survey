export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

const SYLLABLES = ['aer','bex','cyr','dova','ely','fen','gali','hessa','ior','juno','keth','lyr','mora','nex','orsa','pavo','quell','rhea','siv','talo','umbra','vexa','wren','xan','yori','zeth'];
const TYPES = ['rocky','ocean','ice','gas','lava'];
const TYPE_COLORS = { rocky:['#b9784c','#e7b76b'], ocean:['#167da2','#65e9ec'], ice:['#9bd9e7','#e9fbff'], gas:['#b25ac8','#f0a0e5'], lava:['#d5423e','#ffbe58'] };

export function makeName(rng) { return `${SYLLABLES[(rng()*SYLLABLES.length)|0]}${SYLLABLES[(rng()*SYLLABLES.length)|0]}-${10+(rng()*89|0)}`.toUpperCase(); }
export function generateSector(seed=20261204) {
  const rng = mulberry32(seed); const stars=[]; const planets=[]; const asteroids=[]; const traffic=[];
  for(let i=0;i<180;i++) stars.push({x:rng()*1280,y:rng()*800,r:rng()*1.7+.2,a:rng()*.7+.15,layer:rng()});
  const coords=[[330,250],[610,190],[900,285],[265,535],[545,505],[840,520],[1070,410],[735,670],[445,700]];
  // x/y/r remain survey-site interaction anchors. The visible body extends
  // behind that surface site; scan ranges and docking thresholds stay intact.
  coords.forEach((p,i)=>{ const type=TYPES[(rng()*TYPES.length)|0]; const r=22+rng()*20; planets.push({id:i,x:p[0]*5,y:p[1]*5,r,visualR:r*9,type,name:makeName(rng),hazard:(rng()*4)|0,kind:['FUEL CACHE','DATA CORE','RELIC','ORE VEIN','ANOMALY'][i%5],scanned:false,deep:false,claimed:false,distance:Math.hypot(p[0]-640,p[1]-400)/4,phase:rng()*7,moon:i%3===0}); });
  for(let i=0;i<100;i++){ const ang=rng()*Math.PI*2, rad=160+rng()*1400; asteroids.push({x:3250+Math.cos(ang)*rad,y:2025+Math.sin(ang)*rad*.55,r:3+rng()*8,rot:rng()*6.2,ore:rng()>.72,v:(Math.imul(i+1,0x9e3779b1)^(seed>>>0))>>>0}); }
  traffic.push({x:1250,y:1050,tx:2500,ty:1600,kind:'HAULER',phase:0},{x:1200,y:1110,tx:2450,ty:1660,kind:'ESCORT',phase:0},{x:3100,y:1900,tx:3100,ty:1900,kind:'MINER',phase:.2});
  return {seed,width:6400,height:4000,stars,planets,asteroids,traffic,raider:{x:3800,y:2100,hp:72,phase:0},comet:{x:2300,y:1450,phase:0,type:'CRYO',active:true},base:{x:450,y:3450,r:42,name:'LUMEN ANCHORAGE'},derelict:{x:1420,y:1120,scanned:false,name:'DUSTWREN WRECK'},anomaly:{x:3900,y:2800,r:76},cluster:'ORION VEIL'};
}

export function drawSpace(ctx, world, t, camera={x:0,y:0}, showcase=0) {
  const g=ctx.createLinearGradient(0,0,1280,800);g.addColorStop(0,'#040919');g.addColorStop(.6,'#0b1630');g.addColorStop(1,'#10172c');ctx.fillStyle=g;ctx.fillRect(0,0,1280,800);
  const wrap=(n,size)=>(n%size+size)%size;
  for(const s of world.stars){const layer=Math.floor(s.layer*3),parallax=[.025,.09,.21][layer];const px=wrap(s.x-camera.x*parallax,1280),py=wrap(s.y-camera.y*parallax,800);ctx.globalAlpha=s.a*[.4,.65,1][layer];ctx.fillStyle=layer===2?'#c6eaff':'#647da5';ctx.beginPath();ctx.arc(px,py,s.r*[.6,.8,1][layer],0,7);ctx.fill();}ctx.globalAlpha=1;
  const haze=ctx.createRadialGradient(780,360,20,780,360,620);haze.addColorStop(0,'#26445b22');haze.addColorStop(1,'#14203800');ctx.fillStyle=haze;ctx.fillRect(0,0,1280,800);
  // Soft nebula washes stay in screen space across every survey view.
  for(const [x,y,r,color] of [[240,120,520,'122,45,143,.13'],[1080,640,560,'20,88,107,.14'],[900,90,380,'143,90,45,.08']]){
    const wash=ctx.createRadialGradient(x,y,0,x,y,r);wash.addColorStop(0,`rgba(${color})`);wash.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=wash;ctx.fillRect(0,0,1280,800);
  }
  ctx.save();ctx.translate(-camera.x,-camera.y);
  for(const p of world.planets){if(p.type==='ocean')drawBlueMarble(ctx,p,camera);else drawPlanet(ctx,p,t,camera);}
  drawAnomaly(ctx,world.anomaly,t);
  for(const a of world.asteroids){if(!visible(a,camera,70))continue;drawAsteroid(ctx,a,t);}
  drawDerelict(ctx,world.derelict,camera);
  for(const tr of world.traffic)drawTraffic(ctx,tr,t,camera);
  drawBase(ctx,world.base,t,camera);
  if(world.comet.active)drawComet(ctx,world.comet,t);
  if(showcase!==3&&visible(world.raider,camera,100))drawRaider(ctx,world.raider,t,showcase===2);
  ctx.restore();
}
function visible(p,c,pad=0){return p&&p.x-c.x>-pad&&p.x-c.x<1280+pad&&p.y-c.y>-pad&&p.y-c.y<800+pad;}
function drawBlueMarble(ctx,p,camera){
  const r=p.visualR||p.r*9,bx=p.x+(p.bodyOffsetX??r*.94),by=p.y+(p.bodyOffsetY??r*.08);
  if(!visible({x:bx,y:by},camera,r+22))return;
  ctx.save();ctx.translate(bx,by);
  const air=ctx.createRadialGradient(0,0,r-2,0,0,r+18);
  air.addColorStop(0,'#71caff66');air.addColorStop(.28,'#50a9ee44');air.addColorStop(1,'#328af000');
  ctx.fillStyle=air;ctx.beginPath();ctx.arc(0,0,r+18,0,Math.PI*2);ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.clip();ctx.scale(r,r);
  const sea=ctx.createRadialGradient(-.4,-.45,.04,.1,.2,1.35);
  sea.addColorStop(0,'#389bce');sea.addColorStop(.4,'#145da3');sea.addColorStop(1,'#071c46');
  ctx.fillStyle=sea;ctx.fillRect(-1,-1,2,2);
  // Original coastline silhouettes on a spherical projection; no textures,
  // downloads or random samples are needed for the marble's surface.
  const land=(points,color)=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();};
  land([[-.92,-.3],[-.79,-.57],[-.5,-.72],[-.27,-.65],[-.21,-.47],[-.36,-.38],[-.27,-.22],[-.42,-.08],[-.57,-.13],[-.63,-.01],[-.78,-.15]],'#458e8c');
  land([[-.48,-.02],[-.3,.04],[-.16,.24],[-.23,.41],[-.18,.54],[-.34,.81],[-.44,.61],[-.47,.35],[-.61,.17]],'#337f76');
  land([[.02,-.68],[.26,-.85],[.58,-.74],[.8,-.49],[.59,-.3],[.67,-.12],[.39,-.09],[.29,.08],[.1,-.08],[.16,-.27],[-.02,-.36]],'#659688');
  land([[.14,.02],[.35,.01],[.49,.22],[.32,.55],[.18,.42],[.09,.2]],'#6d9a86');
  land([[.58,.46],[.77,.4],[.9,.57],[.72,.74],[.58,.67]],'#7aab9c');
  // Long translucent cloud fronts and nested cyclone arcs follow the globe.
  ctx.lineCap='round';
  for(const [x,y,rx,ry,tilt] of [[-.56,-.55,.43,.13,-.35],[.03,-.42,.48,.12,.2],[-.32,.28,.54,.14,.45],[.47,.52,.43,.11,-.5],[.18,.8,.55,.08,-.16]]){
    ctx.strokeStyle='#e9faffb8';ctx.lineWidth=.028;ctx.beginPath();ctx.ellipse(x,y,rx,ry,tilt,.2,2.8);ctx.stroke();
    ctx.strokeStyle='#e5f9ff55';ctx.lineWidth=.055;ctx.beginPath();ctx.ellipse(x,y+.045,rx*.94,ry*.8,tilt,.1,2.95);ctx.stroke();
  }
  for(const [cx,cy,size] of [[-.1,-.13,.19],[.52,.18,.13],[-.65,.48,.12]]){
    ctx.beginPath();for(let i=0;i<=76;i++){const a=i*.13,rad=size*(1-i/88),x=cx+Math.cos(a)*rad,y=cy+Math.sin(a)*rad*.58;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.strokeStyle='#f2fcffd9';ctx.lineWidth=.019;ctx.stroke();
  }
  // A curved, feathered terminator darkens the right hemisphere over both
  // ocean and clouds, retaining a readable midnight-blue night side.
  for(let i=0;i<18;i++){
    const bend=.05+i*.017;ctx.beginPath();ctx.moveTo(.62,-1.08);ctx.bezierCurveTo(-.24+bend,-.48,-.03+bend,.51,.66,1.08);ctx.lineTo(1.2,1.08);ctx.lineTo(1.2,-1.08);ctx.closePath();ctx.fillStyle='rgba(1,6,22,.13)';ctx.fill();
  }
  const limb=ctx.createRadialGradient(-.12,-.12,.65,0,0,1);
  limb.addColorStop(0,'#000b2000');limb.addColorStop(.88,'#04132922');limb.addColorStop(1,'#03112799');ctx.fillStyle=limb;ctx.fillRect(-1,-1,2,2);
  ctx.restore();ctx.strokeStyle='#73cfffaa';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle='#c4f2ffb3';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r-.8,Math.PI*.88,Math.PI*1.64);ctx.stroke();ctx.restore();
  // The survey-site interaction anchor remains separate from the artwork.
  if(visible(p,camera,30)){
    ctx.save();ctx.translate(p.x,p.y);ctx.strokeStyle=p.scanned?'#8bf8e1':'#7392a3';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,7,0,7);ctx.stroke();ctx.fillStyle=ctx.strokeStyle;ctx.font='11px monospace';
    const labelY=Math.max(camera.y+210,Math.min(camera.y+564,p.y+58))-p.y;
    worldLabel(ctx,p.name,18,labelY);worldLabel(ctx,p.scanned?`${p.kind} / HAZ ${p.hazard}`:'UNKNOWN SURVEY SITE',18,labelY+16);ctx.restore();
  }
}
function drawAsteroid(ctx,a,t){
  const r=a.visualR||a.r,rand=mulberry32(a.v??0),ore=a.ore;
  const colors=ore?{light:'#e2a05c',body:'#c97a45',shade:'#8f4f26',crater:'#9a5a2c',rim:'#e8b57e',outline:'#7a3f1e'}:{light:'#aeb9c2',body:'#84919b',shade:'#66727d',crater:'#525e68',rim:'#c3ced6',outline:'#454f58'};
  ctx.save();ctx.translate(a.x,a.y);ctx.rotate(a.rot+t*.06);
  const count=10+(rand()*3|0),phase=rand()*Math.PI*2,lobes=[.025+rand()*.025,.025+rand()*.035,.018+rand()*.025],lobePhase=[rand()*Math.PI*2,rand()*Math.PI*2,rand()*Math.PI*2],points=[];
  for(let i=0;i<count;i++){const angle=phase+i*Math.PI*2/count;let factor=.91+Math.sin(angle*2+lobePhase[0])*lobes[0]+Math.sin(angle*3+lobePhase[1])*lobes[1]+Math.sin(angle*5+lobePhase[2])*lobes[2];factor=Math.max(.82,Math.min(1,factor));points.push({x:Math.cos(angle)*r*factor,y:Math.sin(angle)*r*factor});}
  ctx.beginPath();const first=points[0],last=points[count-1];ctx.moveTo((last.x+first.x)/2,(last.y+first.y)/2);
  for(let i=0;i<count;i++){const p=points[i],n=points[(i+1)%count];ctx.quadraticCurveTo(p.x,p.y,(p.x+n.x)/2,(p.y+n.y)/2);}ctx.closePath();
  const fill=ctx.createRadialGradient(-r*.34,-r*.38,r*.04,r*.18,r*.2,r*1.18);fill.addColorStop(0,colors.light);fill.addColorStop(.48,colors.body);fill.addColorStop(1,colors.shade);ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=colors.outline;ctx.lineWidth=Math.max(.8,r*.045);ctx.stroke();
  const craterCount=3+(rand()*3|0),sizes=[.29,.23,.19,.15,.12];
  for(let i=0;i<craterCount;i++){const size=sizes[i];if(r<8&&size<.19)continue;const angle=rand()*Math.PI*2,distance=r*(.08+rand()*.31),x=Math.cos(angle)*distance,y=Math.sin(angle)*distance,rx=r*size,ry=rx*(.68+rand()*.22),rotation=rand()*Math.PI;
    ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.fillStyle=colors.crater;ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle=colors.rim;ctx.globalAlpha=.68;ctx.lineWidth=Math.max(.65,r*.035);ctx.beginPath();ctx.ellipse(0,0,rx*.94,ry*.94,0,.12*Math.PI,.88*Math.PI);ctx.stroke();ctx.restore();
  }
  if(ore){const glintCount=2+(rand()*2|0);ctx.fillStyle='#ffd98a';for(let i=0;i<glintCount;i++){const angle=rand()*Math.PI*2,distance=r*(.3+rand()*.25),x=Math.cos(angle)*distance,y=Math.sin(angle)*distance,size=Math.max(.65,r*(.025+rand()*.018));ctx.save();ctx.translate(x,y);ctx.rotate(angle+.5);ctx.beginPath();ctx.moveTo(-size*.75,0);ctx.lineTo(0,-size*.38);ctx.lineTo(size*.8,0);ctx.lineTo(0,size*.38);ctx.closePath();ctx.fill();ctx.restore();}}
  ctx.restore();
}
function drawBase(ctx,b,t,camera){if(!visible(b,camera,300))return;ctx.save();ctx.translate(b.x,b.y);const r=148;ctx.strokeStyle='#284a60';ctx.lineWidth=24;ctx.beginPath();ctx.ellipse(0,0,r,r*.68,-.2,0,7);ctx.stroke();ctx.strokeStyle='#6dbdc9';ctx.lineWidth=3;ctx.stroke();for(let i=0;i<8;i++){const a=i*Math.PI/4,x=Math.cos(a)*r,y=Math.sin(a)*r*.68;ctx.fillStyle=i%2?'#3a566a':'#243d54';ctx.fillRect(x-21,y-17,42,34);ctx.fillStyle='#6cdbe2';ctx.fillRect(x-15,y-11,25,3);ctx.strokeStyle='#546c7d';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(x,y);ctx.stroke();}ctx.fillStyle='#243c52';ctx.strokeStyle='#8ba5b3';ctx.lineWidth=2;ctx.fillRect(-53,-43,106,86);ctx.strokeRect(-53,-43,106,86);ctx.fillStyle='#f4c777';ctx.fillRect(-17,-24,34,48);ctx.fillStyle='#11263b';ctx.fillRect(-11,-17,22,34);ctx.fillStyle='#a0f4ee';for(let i=0;i<6;i++)ctx.fillRect(-46+i*17,-35,8,4);ctx.strokeStyle='#76ebcd';ctx.setLineDash([5,7]);ctx.strokeRect(100,28,133,65);ctx.setLineDash([]);ctx.fillStyle='#bde9ff';ctx.font='bold 12px monospace';ctx.textAlign='center';worldLabel(ctx,b.name,0,146);ctx.fillStyle='#75d8c6';ctx.font='11px monospace';worldLabel(ctx,'ANCHORAGE / DOCK 03',0,165);ctx.restore();}
function drawPlanet(ctx,p,t,camera){const [c1,c2]=TYPE_COLORS[p.type],r=p.visualR||p.r*9;const bx=p.x+r*.94,by=p.y+r*.08;const d=Math.hypot(bx-camera.x-640,by-camera.y-400);if(d>r+1700)return;ctx.save();ctx.translate(bx,by);ctx.globalAlpha=d<r+700?1:.25;const glow=ctx.createRadialGradient(0,0,r*.98,0,0,r+35);glow.addColorStop(0,c2+'99');glow.addColorStop(.3,c2+'40');glow.addColorStop(1,c2+'00');ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,r+35,0,7);ctx.fill();ctx.save();ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.clip();const grad=ctx.createLinearGradient(-r,-r,r,r*.5);grad.addColorStop(0,c2);grad.addColorStop(.37,c1);grad.addColorStop(1,'#060d20');ctx.fillStyle=grad;ctx.fillRect(-r,-r,r*2,r*2);for(let i=0;i<19;i++){ctx.strokeStyle=i%2?'#e4edf21a':'#05172d33';ctx.lineWidth=8+i%4*5;ctx.beginPath();ctx.ellipse(Math.sin(i*2+p.phase)*r*.25,-r+i*r*.12,r*.95,r*.13,-.32,0,7);ctx.stroke();}for(let i=0;i<12;i++){const x=Math.sin(i*7+p.phase)*r*.8,y=Math.cos(i*3+p.phase)*r*.8;ctx.fillStyle='#05152935';ctx.beginPath();ctx.ellipse(x,y,8+i%4*9,5+i%3*7,-.3,0,7);ctx.fill();}ctx.restore();ctx.strokeStyle=c2+'bb';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.stroke();if(p.type==='gas'){ctx.strokeStyle='#d9a9d24d';ctx.lineWidth=12;ctx.beginPath();ctx.ellipse(0,0,r*1.37,r*.23,-.34,0,7);ctx.stroke();}if(p.moon){const mx=-r*.88,my=-r*.85,mr=r*.14;const m=ctx.createRadialGradient(mx-mr*.35,my-mr*.4,1,mx,my,mr);m.addColorStop(0,'#a5bbc9');m.addColorStop(1,'#1a293b');ctx.fillStyle=m;ctx.beginPath();ctx.arc(mx,my,mr,0,7);ctx.fill();}ctx.restore();
  if(visible(p,camera,30)){ctx.save();ctx.translate(p.x,p.y);ctx.strokeStyle=p.scanned?'#8bf8e1':'#7392a3';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,7,0,7);ctx.stroke();ctx.fillStyle=p.scanned?'#8bf8e1':'#7392a3';ctx.font='11px monospace';const labelY=Math.max(camera.y+210,Math.min(camera.y+564,p.y+58))-p.y;worldLabel(ctx,p.name,18,labelY);worldLabel(ctx,p.scanned?`${p.kind} / HAZ ${p.hazard}`:'UNKNOWN SURVEY SITE',18,labelY+16);ctx.restore();}}
const COMET_FAMILIES={EMBER:['#ff733c','#ffc173','#fff3bf','ORE'],CRYO:['#35b9ea','#81f0ff','#edffff','ICE'],VERDANT:['#42b76e','#9bff96','#eeffd0','ORGANICS'],SOLAR:['#ffbd36','#ffe57c','#fffbe1','PLASMA'],VOID:['#8052cc','#c592ff','#f2ddff','RELIC']};
function drawComet(ctx,c,t){const [outer,middle,core,harvest]=COMET_FAMILIES[c.type]||COMET_FAMILIES.EMBER,r=c.visualR||48,L=c.tailLength||650;ctx.save();ctx.translate(c.x+(c.frozen?0:Math.sin(t*.15)*120),c.y);ctx.rotate(c.angle??-.22);const glow=ctx.createRadialGradient(-L*.3,0,10,-L*.3,0,L*.7);glow.addColorStop(0,outer+'2d');glow.addColorStop(1,outer+'00');ctx.fillStyle=glow;ctx.fillRect(-L*1.3,-r*3,L*1.6,r*6);
  // Separate curled flame tongues, rather than a single triangular cone.
  for(let layer=0;layer<3;layer++){const width=r*[1.38,.82,.3][layer],len=L*[1,.87,.72][layer];ctx.fillStyle=[outer+'38',middle+'b0',core+'ee'][layer];ctx.beginPath();ctx.moveTo(0,-width);for(let i=1;i<=18;i++){const u=i/18,x=-u*len,y=-width*(1-u)*(.7+.3*Math.sin(i*1.9+t*3+layer))-Math.sin(i*1.4+layer)*width*.32*Math.sin(u*Math.PI);ctx.lineTo(x,y);}for(let i=18;i>=0;i--){const u=i/18;ctx.lineTo(-u*len,width*(1-u)*(.65+.35*Math.sin(i*2.3+t*2+layer))+Math.sin(i*1.7)*width*.25*Math.sin(u*Math.PI));}ctx.closePath();ctx.fill();}
  for(let i=0;i<43;i++){const u=((i*.618+t*.08)%1),x=-r-u*L,y=Math.sin(i*8.4+t*2)*r*(.3+u*.7);ctx.fillStyle=i%3?middle+'aa':core;ctx.fillRect(x,y,2+(1-u)*12,i%3?2:3);}ctx.beginPath();const vertices=[];for(let i=0;i<9;i++){const a=i*Math.PI*2/9,q=r*(i%2?.84:1);vertices.push([Math.cos(a)*q,Math.sin(a)*q]);ctx.lineTo(...vertices[i]);}ctx.closePath();ctx.fillStyle=outer;ctx.fill();ctx.strokeStyle=middle;ctx.lineWidth=3;ctx.stroke();for(let i=0;i<9;i++){ctx.beginPath();ctx.moveTo(-r*.18,-r*.2);ctx.lineTo(...vertices[i]);ctx.lineTo(...vertices[(i+1)%9]);ctx.closePath();ctx.fillStyle=[middle,outer,'#243a55','#36566c'][i%4];ctx.fill();}ctx.fillStyle=core+'a0';ctx.beginPath();ctx.moveTo(-r*.7,-r*.3);ctx.lineTo(-r*.3,-r*.75);ctx.lineTo(r*.2,-r*.52);ctx.lineTo(-r*.1,-r*.1);ctx.closePath();ctx.fill();for(let i=0;i<5;i++){ctx.fillStyle='#102a4d88';ctx.strokeStyle=core+'66';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(Math.sin(i*5)*r*.54,Math.cos(i*3)*r*.49,r*(.09+i%2*.05),r*.075,-.5,0,7);ctx.fill();ctx.stroke();}ctx.fillStyle=core;ctx.font='bold 11px monospace';worldLabel(ctx,`${c.type} / HARVEST ${harvest}`,-r,r+27);ctx.restore();}
function drawDerelict(ctx,d,camera){if(!visible(d,camera,150))return;ctx.save();ctx.translate(d.x,d.y);ctx.rotate(.36);ctx.globalAlpha=.63;ctx.fillStyle='#4b5b6d';ctx.strokeStyle='#8a9aa755';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(72,-15);ctx.lineTo(28,-29);ctx.lineTo(0,-20);ctx.lineTo(-22,-40);ctx.lineTo(-45,-38);ctx.lineTo(-20,0);ctx.lineTo(-55,23);ctx.lineTo(-12,29);ctx.lineTo(9,12);ctx.lineTo(33,18);ctx.lineTo(21,1);ctx.lineTo(42,4);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#172335';ctx.fillRect(6,-14,22,9);ctx.fillStyle='#daab5c';ctx.fillRect(-8,-12,3,5);ctx.fillRect(46,22,12,6);ctx.fillRect(65,35,6,4);ctx.restore();ctx.save();ctx.fillStyle=d.scanned?'#8eebd5':'#8398ad';ctx.font='11px monospace';worldLabel(ctx,d.scanned?'DERELICT / SCAN COMPLETE':'DERELICT / SCANNABLE',d.x-75,d.y+65);ctx.restore();}
function drawTraffic(ctx,tr,t,camera){const u=(t*.012+tr.phase)%1;let x=tr.x+(tr.tx-tr.x)*u,y=tr.y+(tr.ty-tr.y)*u;if(tr.kind==='MINER'){x+=Math.cos(t*.5+tr.phase)*42;y+=Math.sin(t*.5+tr.phase)*28;}if(!visible({x,y},camera,100))return;ctx.save();ctx.translate(x,y);ctx.rotate(tr.kind==='MINER'?t*.5+tr.phase+Math.PI:Math.atan2(tr.ty-tr.y,tr.tx-tr.x));ctx.globalAlpha=.65;ctx.fillStyle=tr.kind==='MINER'?'#b18e57':'#627b91';ctx.strokeStyle='#a9bac055';ctx.lineWidth=1;const w=tr.kind==='HAULER'?64:tr.kind==='MINER'?18:30;ctx.fillRect(-w/2,-10,w,20);ctx.strokeRect(-w/2,-10,w,20);ctx.fillStyle='#96e4ec';ctx.fillRect(w/2-8,-5,7,10);ctx.fillStyle='#7e7b9b';ctx.fillRect(-w/2-7,-6,8,12);if(tr.kind==='HAULER'){ctx.fillStyle='#8a7966';for(let i=0;i<4;i++){ctx.fillRect(-24+i*13,-17,10,12);ctx.fillRect(-24+i*13,6,10,12);}}if(tr.kind==='MINER'){ctx.strokeStyle='#e5ba6a88';ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(38,12);ctx.stroke();}ctx.restore();ctx.fillStyle='#b6cbd8';ctx.font='11px monospace';worldLabel(ctx,tr.kind==='HAULER'?'SABLE FINCH / HAULER':tr.kind,x-36,y+37);}
function drawAnomaly(ctx,a,t){if(!a)return;ctx.save();ctx.translate(a.x,a.y);const g=ctx.createRadialGradient(0,0,0,0,0,a.r*1.8);g.addColorStop(0,'#070519');g.addColorStop(.35,'#64459f66');g.addColorStop(1,'#6332ab00');ctx.fillStyle=g;ctx.fillRect(-a.r*2,-a.r*2,a.r*4,a.r*4);for(let i=0;i<5;i++){ctx.strokeStyle=i%2?'#b68ce377':'#7151a855';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,0,a.r*(1-i*.15),a.r*(.45-i*.06),t*.13+i*.6,0,Math.PI*1.6);ctx.stroke();}ctx.restore();}
function drawRaider(ctx,r,t,hero=false){if(!r)return;const x=hero?r.x:r.x+Math.sin(t*.5)*18,y=hero?r.y:r.y+Math.cos(t*.6)*12;ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(t*.3)*.3);ctx.scale(hero?2.1:1.6,hero?2.1:1.6);ctx.shadowBlur=7;ctx.shadowColor='#ff5e80';ctx.fillStyle='#df5d76';ctx.beginPath();ctx.moveTo(20,0);ctx.lineTo(-15,-12);ctx.lineTo(-8,0);ctx.lineTo(-15,12);ctx.closePath();ctx.fill();ctx.fillStyle='#351a3f';ctx.fillRect(-4,-4,10,8);ctx.strokeStyle='#ffad9e';ctx.setLineDash([4,5]);ctx.beginPath();ctx.moveTo(-28,0);ctx.lineTo(-80,0);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#ffad9e';ctx.font='bold 10px monospace';worldLabel(ctx,`RAIDER ${r.hp} HP`,-28,-22);ctx.restore();}

export function nearestPlanet(world,x,y){let best=null,d=Infinity;for(const p of world.planets){const q=Math.hypot(x-p.x,y-p.y);if(q<d){best=p;d=q;}}return {planet:best,distance:d};}
function worldLabel(ctx,label,x,y){
  ctx.save();const width=ctx.measureText(label).width,size=parseFloat(ctx.font.match(/[\d.]+px/)[0]);
  const left=ctx.textAlign==='center'?x-width/2:ctx.textAlign==='right'?x-width:x;
  ctx.fillStyle='rgba(4,12,27,.86)';ctx.beginPath();ctx.roundRect(left-6,y-size-4,width+12,size+10,5);ctx.fill();
  ctx.restore();ctx.fillText(label,x,y);
}
