export function createShip(){return {x:640,y:400,vx:0,vy:0,angle:-.3,fuel:168,maxFuel:200,shield:82,maxShield:100,hull:94,maxHull:100,heat:12,boost:78,drift:0,thrusting:false,scanPulse:0,scanRadius:0,flash:0,target:null};}
export function updateShip(ship,input,dt,world){const thrust=input.up?1:0;const turn=(input.left?-1:0)+(input.right?1:0);ship.angle+=turn*2.2*dt;if(thrust&&ship.fuel>0){ship.vx+=Math.cos(ship.angle)*90*dt;ship.vy+=Math.sin(ship.angle)*90*dt;ship.fuel=Math.max(0,ship.fuel-7*dt);ship.heat=Math.min(100,ship.heat+25*dt);ship.thrusting=true;}else ship.thrusting=false;if(input.down){ship.vx*=Math.max(0,1-5*dt);ship.vy*=Math.max(0,1-5*dt);ship.fuel=Math.max(0,ship.fuel-2*dt);}if(input.boost&&ship.boost>0&&ship.fuel>0){ship.vx+=Math.cos(ship.angle)*150*dt;ship.vy+=Math.sin(ship.angle)*150*dt;ship.boost=Math.max(0,ship.boost-30*dt);ship.fuel-=10*dt;}else ship.boost=Math.min(100,ship.boost+9*dt);ship.heat=Math.max(0,ship.heat-9*dt);ship.vx*=Math.pow(.997,dt*60);ship.vy*=Math.pow(.997,dt*60);ship.x+=ship.vx*dt;ship.y+=ship.vy*dt;for(const a of world.asteroids){const d=Math.hypot(ship.x-a.x,ship.y-a.y);if(d<a.r+12&&!a.hit){ship.hull=Math.max(0,ship.hull-4);ship.flash=.35;a.hit=true;}if(d>a.r+24)a.hit=false;}const maxX=(world.width||1280)-35,maxY=(world.height||800)-35;if(ship.x<35||ship.x>maxX){ship.vx*=-.65;ship.x=Math.max(35,Math.min(maxX,ship.x));}if(ship.y<35||ship.y>maxY){ship.vy*=-.65;ship.y=Math.max(35,Math.min(maxY,ship.y));}ship.drift=Math.hypot(ship.vx,ship.vy);if(ship.scanPulse>0){ship.scanPulse=Math.max(0,ship.scanPulse-dt);ship.scanRadius+=260*dt;}if(ship.flash>0)ship.flash-=dt;}
export function drawShip(ctx,s,showcase=0){
  ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.angle);ctx.scale(4.5,4.5);
  if(s.thrusting||showcase){
    const flame=showcase?1:.87+Math.sin(s.x*.3+s.y*.7)*.13;
    for(const side of [-1,1]){ctx.save();ctx.translate(-12,side*6);ctx.shadowBlur=13;ctx.shadowColor='#9a65ff';ctx.fillStyle='#8755ec99';ctx.beginPath();ctx.moveTo(2,-3);ctx.quadraticCurveTo(-9,-7,-24*flame,0);ctx.quadraticCurveTo(-10,5,2,3);ctx.fill();ctx.shadowBlur=6;ctx.shadowColor='#67edff';ctx.fillStyle='#65eaff';ctx.beginPath();ctx.moveTo(1,-1.8);ctx.lineTo(-17*flame,0);ctx.lineTo(1,1.8);ctx.fill();ctx.fillStyle='#efffff';ctx.fillRect(-5,-.8,7,1.6);ctx.restore();}
  }
  // Unequal projected wings and an offset dorsal ridge give the fighter a
  // three-quarter view while its nose still follows the flight heading.
  const plate=(points,fill,edge='#7194a8')=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=.35;ctx.stroke();};
  plate([[-15,-11],[3,-4],[11,0],[-10,0],[-19,-9]],'#354c63');
  plate([[-17,-12],[-9,-12],[7,-3],[-8,-4]],'#a8c0cb');
  plate([[-13,2],[8,2],[-7,16],[-18,14]],'#263e55');
  plate([[-13,0],[8,0],[-7,13],[-18,11]],'#8aa5b8');
  plate([[-18,11],[-7,13],[-7,16],[-18,14]],'#30485f');
  // Solid lower hull, bright upper bevel, and a shaded near-facing side.
  plate([[-15,-5],[4,-6],[24,1],[8,6],[-13,7],[-19,2]],'#24384f');
  plate([[-13,-6],[3,-7],[24,-1],[7,3],[-12,3],[-17,-1]],'#b8cbd4');
  plate([[-12,3],[7,3],[24,-1],[24,1],[8,6],[-13,7]],'#526e86');
  plate([[-10,-5],[3,-7],[20,-2],[4,-3]],'#e2ecea');
  // Raised canopy: dark gasket, blue glass, frame and a narrow reflection.
  plate([[-6,-5],[1,-8],[12,-4],[8,0],[-5,0],[-9,-2]],'#12263c');
  const glass=ctx.createLinearGradient(-3,-7,4,1);glass.addColorStop(0,'#c1f6ff');glass.addColorStop(.28,'#51bddc');glass.addColorStop(1,'#183e69');
  plate([[-5,-5],[1,-7],[10,-4],[7,-1],[-4,-1],[-7,-2]],glass,'#83dae9');
  ctx.strokeStyle='#c1e5ee';ctx.lineWidth=.4;ctx.beginPath();ctx.moveTo(1,-7);ctx.lineTo(0,-2);ctx.moveTo(-4,-4.8);ctx.lineTo(0,-5.8);ctx.stroke();
  // Recessed wing panels, copper squadron stripes, and paired barrel tips.
  plate([[-13,-10],[-9,-10],[-2,-6],[-10,-7]],'#425d75');
  plate([[-12,5],[0,4],[-7,10],[-14,9]],'#47657e');
  ctx.strokeStyle='#d6e4e8';ctx.lineWidth=.3;ctx.beginPath();ctx.moveTo(-12,6);ctx.lineTo(-5,6);ctx.lineTo(-9,9);ctx.moveTo(11,1);ctx.lineTo(5,2);ctx.lineTo(2,4);ctx.stroke();
  for(const [x,y] of [[-12,-10],[-13,9]]){ctx.fillStyle='#efae67';ctx.fillRect(x,y,4,1);ctx.fillStyle='#1b3046';ctx.fillRect(x+5,y,2,1);}
  for(const [x,y] of [[-5,-9],[-3,10]]){ctx.fillStyle='#293e52';ctx.fillRect(x,y,8,.9);ctx.fillStyle='#ccdfe3';ctx.fillRect(x+6,y,3,.6);}
  for(const side of [-1,1]){const y=side*6;plate([[-17,y-2.5],[-9,y-2.5],[-7,y],[-10,y+2.5],[-17,y+2.5]],'#34485e');ctx.fillStyle='#112036';ctx.fillRect(-18,y-1.8,3,3.6);ctx.save();ctx.shadowBlur=4;ctx.shadowColor='#62e7ff';ctx.fillStyle='#76eaff';ctx.fillRect(-18,y-1.1,1.8,2.2);ctx.fillStyle='#e8ffff';ctx.fillRect(-18,y-.45,1.5,.9);ctx.restore();}
  // Dorsal tail fin has a lit cap and a dark vertical face.
  plate([[-13,-3],[-16,-8],[-10,-7],[-6,-3]],'#d3dfe1');
  plate([[-13,-3],[-6,-3],[-7,0],[-13,0]],'#3c566d');
  ctx.restore();
}
export function beginScan(ship){ship.scanPulse=.9;ship.scanRadius=22;}
export function dockAt(ship,p){if(!p)return false;const d=Math.hypot(ship.x-p.x,ship.y-p.y);if(d<p.r+42){p.claimed=true;return true;}return false;}
