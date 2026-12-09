import * as THREE from 'three';

export function createRescue(scene, camera, setMode, bodies) {
  const button = document.querySelector('#mission');
  const hud = document.querySelector('#rescue');
  const status = document.querySelector('#missionStatus');
  const action = document.querySelector('#tractor');
  const signal = document.querySelector('#signal');
  const meter = document.querySelector('#range');
  const root = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({color:0x474e54, metalness:.68, roughness:.27});
  const ceramic = new THREE.MeshStandardMaterial({color:0xd1ac78, metalness:.48, roughness:.4});
  const beacon = new THREE.MeshBasicMaterial({color:0xffbf64});
  function part(geometry, material, y) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = y;
    root.add(mesh);
    return mesh;
  }
  part(new THREE.CapsuleGeometry(.35,.67,5,12),shell,0);
  for (const y of [-.37,.37]) {
    part(new THREE.CylinderGeometry(.39,.39,.16,12),ceramic,y);
    part(new THREE.TorusGeometry(.391,.018,5,24),beacon,y).rotation.x=Math.PI/2;
  }
  part(new THREE.BoxGeometry(.25,.34,.05),beacon,0).position.z=.34;
  scene.add(root);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,opacity:.65,depthWrite:false,blending:THREE.AdditiveBlending}));
  const pixels = new Uint8Array(32*32*4);
  for(let i=0;i<1024;i++) {
    const r=Math.hypot(i%32-15.5,Math.floor(i/32)-15.5)/16;
    pixels.set([255,162,70,Math.round(160*Math.pow(Math.max(0,1-r),3))],i*4);
  }
  glow.material.map=new THREE.DataTexture(pixels,32,32);
  glow.material.map.needsUpdate=true;
  glow.scale.setScalar(3.6);
  root.add(glow);
  const beamGeo=new THREE.BufferGeometry();
  const beamPos=new THREE.Float32BufferAttribute(new Float32Array(6),3);
  beamGeo.setAttribute('position',beamPos);
  const beam=new THREE.Line(beamGeo,new THREE.LineBasicMaterial({color:0xffc67a}));
  beam.frustumCulled=false;scene.add(beam);
  const shock=new THREE.Mesh(new THREE.TorusGeometry(1,.024,6,72),new THREE.MeshBasicMaterial({color:0xffc982,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  scene.add(shock);
  const count=64, coords=new THREE.Float32BufferAttribute(new Float32Array(count*3),3);
  const sparksGeo=new THREE.BufferGeometry();sparksGeo.setAttribute('position',coords);
  const sparks=new THREE.Points(sparksGeo,new THREE.PointsMaterial({color:0xffb462,size:.06,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  sparks.frustumCulled=false;scene.add(sparks);
  const rays=Array.from({length:count},()=>new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().multiplyScalar(1+Math.random()*3));
  const anchor=new THREE.Vector3(),socket=new THREE.Vector3(),velocity=new THREE.Vector3(),projected=new THREE.Vector3();
  let active=false,towing=false,total=0,elapsed=0,age=2,distance=0;
  function spawn() {
    root.position.set([-1,2,-2][total],1+Math.random()*.7,[-23,-26,-29][total]);
    anchor.copy(root.position);velocity.set(0,0,0);root.visible=true;towing=false;
  }
  function finish(cancelled) {
    active=false;towing=false;root.visible=beam.visible=false;signal.hidden=true;
    action.hidden=true;meter.hidden=true;button.textContent='↻　再试救援';
    document.querySelector('#evacuate').hidden=cancelled;
    status.textContent=cancelled?'任务已撤离':'全员获救 · 3 / 3';
    document.querySelector('#missionInfo').textContent=cancelled?'可随时重新出发':('用时 '+elapsed.toFixed(1)+' 秒');
  }
  function start() {
    if(active){finish(true);return}
    setMode(1);camera.position.set(0,1,-18);camera.rotation.set(0,0,0);
    document.querySelector('#evacuate').hidden=true;active=true;elapsed=total=0;hud.hidden=action.hidden=meter.hidden=signal.hidden=false;
    button.textContent='×　撤离任务';spawn();
  }
  function toggle(){
    if(!active||(!towing&&distance>7))return;
    towing=!towing;
  }
  function burst(position) {
    age=0;shock.position.copy(position);shock.quaternion.copy(camera.quaternion);sparks.position.copy(position);
    for(const [body] of bodies){const d=new THREE.Vector3().subVectors(body.position,position),r=d.length();if(r<7&&r>.01){d.multiplyScalar((7-r)*.48/r);body.wakeUp();body.velocity.x+=d.x;body.velocity.y+=d.y;body.velocity.z+=d.z}}
  }
  button.onclick=start;action.onclick=toggle;
  window.addEventListener('keydown',e=>{if(e.code==='KeyF'&&!e.repeat&&!document.querySelector('dialog[open]'))toggle()});
  root.visible=beam.visible=shock.visible=sparks.visible=false;
  function update(dt,realDt,gravity,dir) {
    age+=dt;shock.visible=sparks.visible=age<1;
    if(age<1){shock.scale.setScalar(.18+age*4);shock.material.opacity=1-age;sparks.material.opacity=1-age;
      rays.forEach((r,i)=>coords.setXYZ(i,r.x*age,r.y*age,r.z*age));coords.needsUpdate=true;}
    if(!active)return;
    elapsed+=realDt;
    socket.set(.29,-.2,-.6).applyQuaternion(camera.quaternion).add(camera.position);
    if(towing){velocity.addScaledVector(projected.subVectors(socket,root.position),dt*5);velocity.multiplyScalar(Math.exp(-3*dt))}
    else {velocity.addScaledVector(projected.subVectors(anchor,root.position),dt*.8);velocity.multiplyScalar(Math.exp(-dt*.8))}
    velocity.y+=(dir===1?-gravity:dir===2?gravity:0)*dt;
    if(dir===0)velocity.z-=gravity*dt;
    root.position.addScaledVector(velocity,dt);root.position.y=THREE.MathUtils.clamp(root.position.y,-2.3,5);
    root.rotation.z=.24*Math.sin(elapsed*.75);root.rotation.y+=dt*.65;
    distance=root.position.distanceTo(camera.position);
    if(towing&&distance>9)towing=false;
    beam.visible=towing;
    beamPos.setXYZ(0,socket.x,socket.y,socket.z);beamPos.setXYZ(1,root.position.x,root.position.y,root.position.z);beamPos.needsUpdate=true;
    if(towing&&root.position.distanceTo(socket)<.8){
      burst(root.position);total++;if(total===3){finish(false);return}spawn();
    }
    projected.copy(root.position).project(camera);
    signal.style.left=THREE.MathUtils.clamp(50+projected.x*50,6,94)+'%';
    signal.style.top=THREE.MathUtils.clamp(50-projected.y*50,12,78)+'%';
    signal.textContent=projected.z>1?'↶ 转身':'◇';
    status.textContent='搜救行动　'+total+' / 3';
    document.querySelector('#missionInfo').textContent='救生舱 0'+(total+1)+'　·　'+distance.toFixed(1)+' m';
    action.disabled=!towing&&distance>7;action.textContent=towing?'断开牵引 [F]':distance>7?'接近至 7 m':'牵引救生舱 [F]';
    meter.value=Math.max(0,1-distance/9);
  }
  return {update,burst,cancel(){if(active)finish(true)}};
}
