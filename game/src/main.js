import { generateSector, drawSpace, nearestPlanet } from './world.js';
import { createShip, updateShip, drawShip, beginScan, dockAt } from './ship.js';
import { createHud, addLog, announce, updateHud, drawHud } from './hud.js';
import { ping } from './audio.js';

const canvas=document.querySelector('#space'); const ctx=canvas.getContext('2d');
const params=new URLSearchParams(location.search); const seed=Number(params.get('seed'))||20261204; const showcase=Number(params.get('state'))||0;
const world=generateSector(seed), ship=createShip(), hud=createHud();
const game={data:12,ore:6,relic:1,survey:22,catalog:2,target:null,over:false,event:showcase===4,raiderHp:world.raider.hp};
const keys=new Set(); let last=performance.now(),elapsed=0,tracerTime=0;
const camera={x:0,y:0};world.camera=camera;
const input={up:false,down:false,left:false,right:false,boost:false};
addEventListener('keydown',e=>{keys.add(e.code);if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Space'){beginScan(ship);ping('scan');scanNearby();}if(e.code==='KeyE'){if(game.event&&showcase===4){game.event=false;ship.fuel=Math.min(ship.maxFuel,ship.fuel+32);game.data=Math.max(0,game.data-4);addLog(hud,'TRADE: 4 DATA CORE exchanged for +32 FUEL',true);ping('dock');}else dock();}if(e.code==='KeyF'){tracerTime=.18;if(world.raider.hp>0){world.raider.hp=Math.max(0,world.raider.hp-18);game.raiderHp=world.raider.hp;addLog(hud,world.raider.hp?'Bolt hit Raider Scout · tracer answered':'Raider Scout disabled · DATA CORE recovered',true);if(!world.raider.hp)game.data+=3;}ping('danger');}if(e.code==='Digit1'||e.code==='Digit2'){addLog(hud,`COMS choice ${e.code==='Digit1'?'ONE':'TWO'} accepted · route updated`,true);game.event=false;game.comsDismissed=true;}});
addEventListener('keyup',e=>keys.delete(e.code)); canvas.addEventListener('pointerdown',e=>{const r=canvas.getBoundingClientRect();const x=(e.clientX-r.left)*1280/r.width+camera.x,y=(e.clientY-r.top)*800/r.height+camera.y;const n=nearestPlanet(world,x,y);if(n.planet){game.target=n.planet;addLog(hud,`Target set: ${n.planet.name} · ${n.distance|0}u`);}});
function readInput(){input.up=keys.has('KeyW')||keys.has('ArrowUp');input.down=keys.has('ShiftLeft')||keys.has('ShiftRight')||keys.has('ArrowDown');input.left=keys.has('KeyA')||keys.has('ArrowLeft');input.right=keys.has('KeyD')||keys.has('ArrowRight');input.boost=keys.has('KeyW')&&keys.has('Space');}
function scanNearby(){const wreck=world.derelict;if(wreck&&Math.hypot(ship.x-wreck.x,ship.y-wreck.y)<220&&!wreck.scanned){wreck.scanned=true;addLog(hud,'DERELICT SCAN: Dustwren beacon / LEAD recovered',true);}const {planet,distance}=nearestPlanet(world,ship.x,ship.y);if(distance<220){planet.scanned=true;planet.deep=distance<100;game.catalog=Math.min(9,game.catalog+(planet.catalogued?0:1));planet.catalogued=true;game.survey=Math.min(100,Math.round(game.catalog/9*100));game.target=planet;announce(hud,planet.name);addLog(hud,`${planet.name} — ${planet.deep?'DEEP SCAN':'PULSE'}: ${planet.kind} · HAZARD ${planet.hazard}`,planet.deep);ping('discover');}}
function dock(){const {planet,distance}=nearestPlanet(world,ship.x,ship.y);if(dockAt(ship,planet)){if(planet.claimedOnce){addLog(hud,`Orbiting ${planet.name} · already catalogued`);return;}planet.claimedOnce=true;const yieldValue=planet.deep?3:1;game.data+=planet.kind==='DATA CORE'?yieldValue:1;game.ore+=planet.kind==='ORE VEIN'?3:0;game.relic+=planet.kind==='RELIC'?1:0;ship.fuel=Math.min(ship.maxFuel,ship.fuel+(planet.kind==='FUEL CACHE'?34:0));addLog(hud,`DOCKED ${planet.name} · recovered ${planet.kind} · value ×${yieldValue}`,planet.kind==='RELIC');if(planet.id===3){game.event=true;addLog(hud,'COMS EVENT: a stranded drifter is requesting a tow',true);}ping('dock');}else addLog(hud,`Dock denied · ${distance|0}u from nearest site`);}
function cameraGoal(){return {x:ship.x-640+Math.max(-90,Math.min(90,ship.vx*.55)),y:ship.y-400+Math.max(-65,Math.min(65,ship.vy*.55))};}
function stageShowcase(){
  ship.x=world.planets[0].x-180;ship.y=world.planets[0].y+70;
  if(!showcase)return;
  // Layout offsets are screen-space art direction converted once to world space.
  // All original gameplay systems continue to consume world coordinates.
  ship.x=showcase===4?world.base.x+194:showcase===3?3300:2500;
  ship.y=showcase===4?world.base.y+108:showcase===3?2000:1600;
  ship.vx=showcase===4?0:showcase===2?40:18;ship.vy=showcase===1?-7:0;ship.angle=showcase===4?Math.PI:showcase===3?-.22:-.2;ship.drift=Math.hypot(ship.vx,ship.vy);ship.thrusting=showcase!==4;
  const view=cameraGoal(),at=(x,y)=>({x:view.x+x,y:view.y+y});
  world.comet.frozen=true;world.comet.active=showcase===1||showcase===3;
  Object.assign(world.derelict,at(405,302));Object.assign(world.anomaly,at(showcase===2?1160:334,showcase===2?480:263));
  const convoy=at(showcase===4?400:1015,showcase===4?538:526);
  Object.assign(world.traffic[0],convoy,{tx:convoy.x+950,ty:convoy.y-140,phase:0});
  Object.assign(world.traffic[1],{x:convoy.x-75,y:convoy.y+52,tx:convoy.x+875,ty:convoy.y-88,phase:0});
  const mine=at(798,540);Object.assign(world.traffic[2],mine,{tx:mine.x,ty:mine.y,phase:0});Object.assign(world.asteroids[0],mine,{visualR:26,ore:true});
  if(showcase===1){
    // Keep the survey anchor and its HUD at left; the entire blue marble
    // sits at (998,414), clear of the top feed and bottom cargo panels.
    const target=world.planets[2];Object.assign(target,at(559,560),{type:'ocean',visualR:170,bodyOffsetX:439,bodyOffsetY:-146,scanned:true,deep:true,moon:false});game.target=target;
    ship.scanPulse=.72;ship.scanRadius=160;hud.banner='SURVEY RECORD  /  '+target.name;hud.bannerTime=99;game.survey=66;game.catalog=6;
    Object.assign(world.comet,at(1120,260),{visualR:49,tailLength:270,angle:-.13,type:'EMBER'});
    Object.assign(world.raider,at(820,245));
    const drift=[[360,150,18],[433,198,26],[504,188,13],[578,207,22],[652,199,30],[726,220,16],[790,185,24],[880,205,19]];
    drift.forEach(([x,y,visualR],i)=>Object.assign(world.asteroids[i+1],at(x,y),{visualR}));
    hud.log=[['09:27',`${target.name} / DEEP SCAN / RELIC ×3`,true],['09:26','LEAD: Dustwren beacon beyond Ossa',true],['09:24','Derelict detected / SCAN AVAILABLE'],['09:22','Hauler Sable Finch / escort inbound'],['09:18','Survey uplink / DATA CORE stored']];
  }
  if(showcase===2){
    Object.assign(world.raider,at(864,369));game.survey=44;game.catalog=4;game.event=true;
    world.asteroids.forEach((a,i)=>{if(i%3!==0){Object.assign(a,{x:ship.x+4200+i*37,y:ship.y+3200});return;}const angle=i*2.399963+a.rot;let radius=185+((i*137)%545),x=ship.x+Math.cos(angle)*radius,y=ship.y+Math.sin(angle)*radius*.55;if(Math.hypot(x-ship.x,y-ship.y)<150||Math.hypot(x-world.raider.x,y-world.raider.y)<120){radius+=110;x=ship.x+Math.cos(angle)*radius;y=ship.y+Math.sin(angle)*radius*.55;}Object.assign(a,{x,y,visualR:Math.min(26,9+a.r*1.15)});});
    Object.assign(world.traffic[1],at(1020,444),{tx:view.x+1770,ty:view.y+500,phase:0});
    hud.feed=['ALERT / Raider Scout weapon lock','TRAFFIC / escort breaking formation','SHIELD / forward impact absorbed'];hud.warning='HOSTILE LOCK';
  }
  if(showcase===3){
    Object.assign(world.comet,at(946,313),{type:'CRYO',visualR:84,tailLength:940,angle:-.22});game.survey=77;game.catalog=7;
    hud.feed=['CRYO / ice crystals in collector','HARVEST / tail corridor stable','DEEP SCAN / composition resolved'];
  }
  if(showcase===4){ship.fuel=82;game.data=18;game.event=true;game.survey=88;game.catalog=8;hud.feed=['STARBASE / dock clamps engaged','TRADE / 4 DATA buys 32 FUEL','TRAFFIC / Sable Finch unloading'];}
}
stageShowcase();
Object.assign(camera,cameraGoal());
function drawPulse(){if(ship.scanPulse<=0)return;const x=ship.x-(showcase===1?20:0),y=ship.y+(showcase===1?50:0);ctx.save();ctx.strokeStyle='#66f9ff';ctx.globalAlpha=Math.max(0,ship.scanPulse);ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,ship.scanRadius,0,7);ctx.stroke();ctx.lineWidth=1;ctx.globalAlpha=.35;ctx.beginPath();ctx.arc(x,y,ship.scanRadius+9,0,7);ctx.stroke();ctx.restore();}
function drawComs(){
  const hostile=world.raider.hp>0&&(showcase===2||Math.hypot(ship.x-world.raider.x,ship.y-world.raider.y)<500);
  if((!game.event&&!hostile)||game.comsDismissed||showcase===4)return;
  ctx.save();ctx.fillStyle='rgba(10,17,34,.96)';ctx.fillRect(468,540,436,112);ctx.strokeStyle=hostile?'#e58b79':'#c28ce7';ctx.lineWidth=1;ctx.strokeRect(468.5,540.5,435,111);
  // Procedural helmet portrait: shell, visor, rebreather and comm antenna.
  ctx.save();ctx.translate(500,596);ctx.scale(0.7,0.7);ctx.strokeStyle='#9eb9c7';ctx.lineWidth=2;ctx.fillStyle='#2c4257';ctx.beginPath();ctx.moveTo(-23,13);ctx.lineTo(-25,-14);ctx.quadraticCurveTo(0,-45,25,-14);ctx.lineTo(23,13);ctx.lineTo(11,24);ctx.lineTo(-11,24);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=hostile?'#efae78':'#91e2e4';ctx.fillRect(-18,-14,36,14);ctx.fillStyle='#15293e';ctx.fillRect(-13,-11,26,7);ctx.strokeStyle='#778e9e';ctx.beginPath();ctx.moveTo(-30,-7);ctx.lineTo(-30,-33);ctx.stroke();ctx.fillStyle='#8196a0';ctx.fillRect(-10,10,20,8);ctx.restore();
  ctx.textAlign='left';ctx.fillStyle=hostile?'#ffb298':'#d8b6ef';ctx.font='bold 11px monospace';ctx.fillText(hostile?'COMS / KESTREL / RAIDER SCOUT':'COMS / PILOT RHEA / DUSTWREN',532,562);
  ctx.fillStyle='#b8cfda';ctx.font='12px monospace';ctx.fillText(hostile?'Cut your engines, surveyor. That cargo is ours.':'Drifter clamps are failing. Can you spare a tow?',532,582,360);ctx.fillText(hostile?'One last chance before we open fire.':'There is a rare core aboard. We can share it.',532,598,360);
  ctx.fillStyle='#f7ce86';ctx.font='11px monospace';ctx.fillText(hostile?'[1] Stand down / negotiate':'[1] Tow me / chance of a rare core',532,618);ctx.fillText(hostile?'[2] Refuse / keep weapons hot':'[2] Decline / keep your route',532,636);ctx.restore();
}
function drawAction(){
  if(showcase===1){
    const c=world.comet,r=world.raider;
    ctx.save();ctx.lineCap='round';
    // Twin engine wakes and short belt streaks make the frozen flight frame read.
    for(const side of [-1,1]){ctx.save();ctx.translate(ship.x,ship.y);ctx.rotate(ship.angle);const wake=ctx.createLinearGradient(-290,0,-95,0);wake.addColorStop(0,'#66dcff00');wake.addColorStop(1,'#66dcff99');ctx.strokeStyle=wake;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-290,side*27);ctx.lineTo(-95,side*27);ctx.stroke();ctx.restore();}
    ctx.strokeStyle='#a7dce63d';ctx.lineWidth=1;
    for(const a of world.asteroids.slice(2,9)){ctx.beginPath();ctx.moveTo(a.x-a.visualR-34,a.y+7);ctx.lineTo(a.x-a.visualR-8,a.y+2);ctx.stroke();}
    // Collector tether terminates at the comet head; ore travels toward the hold.
    ctx.strokeStyle='#ffc47733';ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(ship.x+75,ship.y-20);ctx.lineTo(c.x,c.y);ctx.stroke();ctx.strokeStyle='#ffe0a8';ctx.lineWidth=2;ctx.stroke();
    for(const [u,dy] of [[.27,8],[.52,-10],[.77,8]]){const x=ship.x+(c.x-ship.x)*u,y=ship.y+(c.y-ship.y)*u;ctx.fillStyle='#ffe2a7';ctx.fillRect(x-3,y-3,6,6);ctx.fillStyle='#09172deb';ctx.fillRect(x-8,y+dy-21,64,23);ctx.fillStyle='#ffd699';ctx.font='bold 17px monospace';ctx.fillText('+ORE',x,y+dy-4);}
    ctx.strokeStyle='#ff9e89';ctx.lineWidth=2;ctx.setLineDash([8,5]);ctx.beginPath();ctx.arc(r.x,r.y,43,0,7);ctx.stroke();ctx.setLineDash([]);
    for(const [x,y] of [[-53,0],[53,0],[0,-53],[0,53]]){ctx.beginPath();ctx.moveTo(r.x+x,r.y+y);ctx.lineTo(r.x+x*.8,r.y+y*.8);ctx.stroke();}
    ctx.fillStyle='#081426ed';ctx.fillRect(r.x-180,r.y-91,360,29);ctx.fillStyle='#ffb8a4';ctx.font='bold 13px monospace';ctx.fillText('RAIDER SCOUT · 72 HP · RNG 247u',r.x-169,r.y-71);
    ctx.strokeStyle='#b0faff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(ship.x+122,ship.y-62);ctx.lineTo(ship.x+173,ship.y-88);ctx.stroke();ctx.restore();
  }
  if(showcase===2||tracerTime>0){const r=world.raider;ctx.save();ctx.lineWidth=3;ctx.shadowBlur=9;for(let i=0;i<5;i++){const u=.18+i*.15;for(const [color,dy,flip] of [['#92faff',-9,false],['#ff916f',16,true]]){const f=flip?1-u:u,x=ship.x+(r.x-ship.x)*f,y=ship.y+(r.y-ship.y)*f+dy;ctx.strokeStyle=color;ctx.shadowColor=color;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(flip?-19:23),y-4);ctx.stroke();}}ctx.shadowBlur=0;ctx.strokeStyle='#ffe7a5';ctx.lineWidth=2;for(let i=0;i<13;i++){const a=i*2.4,l=9+i%4*7;ctx.beginPath();ctx.moveTo(r.x-38+Math.cos(a)*9,r.y+10+Math.sin(a)*9);ctx.lineTo(r.x-38+Math.cos(a)*l,r.y+10+Math.sin(a)*l);ctx.stroke();}ctx.restore();}
  if(showcase===3){ctx.save();ctx.fillStyle='#c4ffff';ctx.font='bold 24px monospace';ctx.fillText('+ICE',ship.x-15,ship.y-76);ctx.strokeStyle='#83f1ff88';ctx.lineWidth=1;for(let i=0;i<6;i++){const x=ship.x-100+i*39,y=ship.y+Math.sin(i*4)*28;ctx.strokeRect(x,y,4,4);}ctx.restore();}
}
function frame(now){
  const dt=Math.min(.033,(now-last)/1000);last=now;elapsed+=dt;readInput();
  if(!showcase){updateShip(ship,input,dt,world);updateHud(hud,dt);tracerTime=Math.max(0,tracerTime-dt);const goal=cameraGoal(),follow=1-Math.exp(-dt*9);camera.x+=(goal.x-camera.x)*follow;camera.y+=(goal.y-camera.y)*follow;}
  hud.radarTime=elapsed;const sceneTime=showcase?0:elapsed;
  if(ship.fuel<=0&&ship.drift<3)game.over=true;
  ctx.clearRect(0,0,1280,800);drawSpace(ctx,world,sceneTime,camera,showcase);
  ctx.save();ctx.translate(-camera.x,-camera.y);
  if(Math.abs(ship.vx)+Math.abs(ship.vy)>1){ctx.save();ctx.strokeStyle='#75d8e977';ctx.lineWidth=1;ctx.setLineDash([5,8]);ctx.beginPath();ctx.moveTo(ship.x-ship.vx*3,ship.y-ship.vy*3);ctx.lineTo(ship.x+ship.vx*4,ship.y+ship.vy*4);ctx.stroke();ctx.restore();}
  drawPulse();drawAction();drawShip(ctx,ship,showcase===4?0:showcase);ctx.restore();
  drawHud(ctx,ship,world,hud,game,showcase);drawComs();if(game.over)drawGameOver();requestAnimationFrame(frame);
}
function drawGameOver(){ctx.fillStyle='rgba(3,6,18,.9)';ctx.fillRect(0,0,1280,800);ctx.textAlign='center';ctx.fillStyle='#ff8d84';ctx.font='bold 44px sans-serif';ctx.fillText('SURVEY VESSEL LOST',640,330);ctx.fillStyle='#c4eaf4';ctx.font='20px sans-serif';ctx.fillText(`CATALOG ${game.catalog}/9  ·  SCORE ${game.data*100+game.catalog*250}`,640,370);ctx.fillStyle='#ffe29b';ctx.fillText('Press R to relaunch the survey',640,430);ctx.textAlign='left';}
addEventListener('keydown',e=>{if(e.code==='KeyR'&&game.over)location.reload();});
requestAnimationFrame(frame);
