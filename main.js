import {createFlight} from './flight.js';
import {createRescue} from './rescue.js';
import * as T from 'three';
import * as C from 'cannon-es';
import {vertexShader,fragmentShader} from './space.js';
const $=s=>document.querySelector(s),v=$('#view'),renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});v.prepend(renderer.domElement);renderer.transmissionResolutionScale=.3;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.08,650),world=new C.World({allowSleep:true});camera.position.set(0,1,-18);camera.rotation.order='YXZ';
let seed=7321;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const sky=new T.Mesh(new T.SphereGeometry(450,48,32),new T.ShaderMaterial({side:T.BackSide,vertexShader,fragmentShader,uniforms:{time:{value:0}}}));scene.add(sky);
scene.add(new T.HemisphereLight(0xbacbd9,0x32291f,2));let sun=new T.DirectionalLight(0xffbc80,4);sun.position.set(9,9,-22);scene.add(sun);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;sun.castShadow=true;sun.target.position.set(0,0,-13);scene.add(sun.target);Object.assign(sun.shadow.camera,{left:-14,right:14,top:20,bottom:-20,far:60});sun.shadow.bias=-.001;sun.shadow.mapSize.set(512,512);
const geo=new T.BoxGeometry(),batch=new Map(),dummy=new T.Object3D();
function box(x,y,z,w,h,d,color,angle=0){dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,0,angle);dummy.updateMatrix();if(!batch.has(color))batch.set(color,[]);batch.get(color).push(dummy.matrix.clone())}
function beam(x,y,X,Y,z,w,d,c){box((x+X)/2,(y+Y)/2,z,w,Math.hypot(X-x,Y-y),d,c,-Math.atan2(X-x,Y-y))}
const iron=0x323941,edge=0x606970,dark=0x181d23,light=0xffc68b;
for(let k=0;k<12;k++){let z=18-k*4;
for(let i=-6;i<=6;i++){box(i*1.58,-3.09,z,1.55,.22,3.94,(i+k)%3?iron:edge);box(i*1.58,6.3,z,1.53,.27,3.88,dark);for(let j=0;j<6;j++)box(i*1.58,-2.968,z+j*.19-.6,.96,.015,.055,dark)}
for(const s of [-1,1]){box(s*9,1.5,z,1,8.8,3.92,dark);box(s*8.65,1.5,z,.72,8.9,.5,iron);beam(s*8.6,3.9,s*6.15,6.1,z,.65,.7,edge);beam(s*8.7,-1.1,s*6.65,-3,z,.54,.65,edge);box(s*8.1,1,z,.55,2.7,2.9,iron);for(let j=0;j<8;j++)box(s*7.79,1+j*.14,z,.12,.055,2.25,edge);box(s*6.85,-2.93,z,.12,.06,2.8,light);box(s*8.18,3.5,z,.12,.17,2.2,light);box(s*5.9,5.94,z,.36,.25,3.8,edge)}}
for(let i=0;i<170;i++){let x=(rand()-.5)*62,y=(rand()-.5)*31,z=-37-rand()*29;if(Math.abs(x-5)<10&&Math.abs(y-4)<8)continue;let a=rand()*5,size=.12+rand()**3*2.2;box(x,y,z,size,size*.46,size*.68,iron,a);box(x,y+.14*size,z,size*1.1,.07,size*.75,edge,a)}
for(const [color,ms] of batch){let mat=new T.MeshStandardMaterial({color,roughness:.48,metalness:.39,...(color===light?{emissive:0xffae62,emissiveIntensity:.9}:{})});let m=new T.InstancedMesh(geo,mat,ms.length);m.castShadow=true;m.receiveShadow=true;ms.forEach((a,i)=>m.setMatrixAt(i,a));scene.add(m)}
// Service conduits, broken orbital truss and glass splinters share world space.
const alloy=new T.MeshStandardMaterial({color:0x69717a,metalness:.55,roughness:.34});
for(let side of [-1,1])for(let j=0;j<4;j++){
  const pipe=new T.Mesh(new T.CylinderGeometry(.09+j*.025,.09+j*.025,49,10),alloy);
  pipe.position.set(side*(7.1+j*.28),4.8+j*.16,-6);pipe.rotation.x=Math.PI/2;scene.add(pipe)
}
const wreck=new T.Group();wreck.position.set(-18,4,-48);wreck.rotation.set(.4,.42,-.65);scene.add(wreck);
for(let radius of [7,7.7]){const ring=new T.Mesh(new T.TorusGeometry(radius,.18,6,64,4.6),alloy);wreck.add(ring)}
for(let i=0;i<26;i++){let a=i*.18;const strut=new T.Mesh(geo,alloy);strut.position.set(Math.cos(a)*7.35,Math.sin(a)*7.35,0);strut.scale.set(.85,.17,.8);strut.rotation.z=a+.38;wreck.add(strut)}
const dustGeo=new T.BufferGeometry(),dustPos=new Float32Array(480*3);for(let n=0;n<dustPos.length;n+=3){dustPos[n]=(rand()-.5)*16;dustPos[n+1]=rand()*9-3;dustPos[n+2]=16-rand()*46}dustGeo.setAttribute('position',new T.BufferAttribute(dustPos,3));const dust=new T.Points(dustGeo,new T.PointsMaterial({color:0xe7bb91,size:.019,transparent:true,opacity:.52,depthWrite:false}));scene.add(dust);
const glassShards=[];
const glass=new T.MeshPhysicalMaterial({color:0xc9d8df,transmission:.88,thickness:.12,ior:1.48,roughness:.08,side:T.DoubleSide});
for(let i=0;i<4;i++){let shape=new T.Shape();shape.moveTo(0,0);shape.lineTo(2.1,0);shape.lineTo(.6,.3+rand()*2);shape.closePath();let shard=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.08,bevelEnabled:false}),glass);shard.position.set(-7+i*3,5.8,-26);glassShards.push(shard);shard.rotation.z=Math.PI;scene.add(shard)}
// Integrate optical density along the camera ray through finite cylindrical light shafts.
const shaftGeo=new T.CylinderGeometry(1,1,8,20,1,true);
for(let x of [-6,6]){
let volume=new T.Mesh(shaftGeo,new T.ShaderMaterial({transparent:true,side:T.BackSide,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`varying vec3 local;varying vec3 eye;void main(){local=position;eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 local;varying vec3 eye;void main(){vec3 ray=normalize(local-eye);float b=dot(local.xz,ray.xz),chord=max(0.,2.*b/(dot(ray.xz,ray.xz)+.001));float edge=clamp(1.-abs(local.y)/4.,0.,1.);gl_FragColor=vec4(.75,.47,.24,.022*min(chord,3.)*edge);}`}));
volume.position.set(x,1.3,-24);volume.rotation.z=-.54;scene.add(volume)}
// On slow devices sample the procedural sky along a bent ray, avoiding a second station render.
const economicalGlass=new T.ShaderMaterial({
  uniforms:sky.material.uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:vertexShader.replace('void main(){','varying vec3 faceNormal;void main(){faceNormal=normalize(mat3(modelMatrix)*normal);'),
  fragmentShader:fragmentShader.replace('uniform float time;', 'uniform float time;varying vec3 faceNormal;')
    .replace('vec3 rd=normalize(wp-cameraPosition),','vec3 incident=normalize(wp-cameraPosition);vec3 rd=refract(incident,faceforward(normalize(faceNormal),incident,normalize(faceNormal)),.84),')
    .replace('1.-exp(-col*1.85),1.', 'vec3(.11,.17,.19)+.8*(1.-exp(-col*1.85)),.56')
});
const panels=[];for(let i=0;i<8;i++){let m=new T.Mesh(geo,alloy);m.position.set(7.55,1+i*.25,-7);m.scale.set(.12,.19,1.5);scene.add(m);panels.push(m)}
const bodies=[];function fragment(x,y,z){let size=.15+rand()*.5,m=new T.Mesh(geo,new T.MeshStandardMaterial({color:rand()>.5?iron:edge,metalness:.4,roughness:.5}));m.scale.set(size,size*.45,size*.76);scene.add(m);let b=new C.Body({mass:size,shape:new C.Box(new C.Vec3(m.scale.x/2,m.scale.y/2,m.scale.z/2)),position:new C.Vec3(x,y,z)});b.angularVelocity.set(rand(),rand(),rand());world.addBody(b);bodies.push([b,m])}
for(let i=0;i<23;i++)fragment((rand()-.5)*15,rand()*7-2,-rand()*32);
for(const [x,y,z,w,h,d] of [[0,-3.55,-7,10,.55,27],[0,6.75,-7,10,.55,27],[-9,1,-7,.5,6,27],[9,1,-7,.5,6,27],[0,1,-32,10,6,.3],[0,1,20,10,6,.3]])world.addBody(new C.Body({mass:0,position:new C.Vec3(x,y,z),shape:new C.Box(new C.Vec3(w,h,d))}));
let mode=0,drag=false,clock=0,last=performance.now(),frames=0,mark=last,dpr=Math.min(devicePixelRatio,1.5),keys={},audio,panner;
function resize(){renderer.setPixelRatio(dpr);renderer.setSize(v.clientWidth,v.clientHeight);camera.aspect=v.clientWidth/v.clientHeight;camera.updateProjectionMatrix()}onresize=resize;resize();
function setMode(n){if(!n)rescue.cancel();mode=n;document.body.classList.toggle('playing',n!==0);$('#cam').textContent=['◎　电影镜头','◎　第一人称','◎　自由相机'][n];$('#explore').textContent=n?'↶　返回观景':'▷　进入探索';$('#hint').textContent=n?'WASD 移动　 /　 拖动环视　 /　 Q E 升降':'拖动环视　 /　 滚轮推进';if(!n){camera.position.set(0,1,-18);camera.rotation.set(0,0,0)}}
const rescue=createRescue(scene,camera,setMode,bodies);
const flight=createFlight(scene,camera,setMode,rescue.burst,()=>audio);
$('#explore').onclick=()=>setMode(mode?0:1);$('#cam').onclick=()=>setMode((mode+1)%3);$('#settings').onclick=()=>$('#panel').showModal();$('#close').onclick=()=>$('#panel').close();$('#rupture').onclick=()=>{rescue.burst(panels[0].position);for(const m of panels.splice(0)){const b=new C.Body({mass:.6,position:new C.Vec3(...m.position.toArray()),shape:new C.Box(new C.Vec3(.06,.095,.75))});b.velocity.set(-1-rand(),rand()-.5,rand()-.5);b.angularVelocity.set(rand(),rand(),rand());world.addBody(b);bodies.push([b,m])}$('#rupture').disabled=true;$('#panel').close()};
$('#sound').onclick=async()=>{if(!audio){audio=new AudioContext();panner=audio.createPanner();panner.positionZ.value=-9;let gain=audio.createGain();gain.gain.value=.09;for(let f of [42,43.3,66]){let o=audio.createOscillator();o.frequency.value=f;o.connect(gain);o.start()}gain.connect(panner).connect(audio.destination)}else if(audio.state==='running')await audio.suspend();else await audio.resume();$('#sound').textContent=audio.state==='running'?'◖ 音频开启':'◖ 音频关闭'};
onkeydown=e=>keys[e.code]=true;onkeyup=e=>keys[e.code]=false;onblur=()=>keys={};let el=renderer.domElement,px,py;el.onpointerdown=e=>{drag=true;px=e.clientX;py=e.clientY;el.setPointerCapture(e.pointerId)};el.onpointerup=el.onpointercancel=()=>drag=false;el.onpointermove=e=>{if(drag&&!flight.active){camera.rotation.y-=(e.clientX-px)*.003;camera.rotation.x=T.MathUtils.clamp(camera.rotation.x-(e.clientY-py)*.003,-1.45,1.45);px=e.clientX;py=e.clientY}};el.onwheel=e=>{if(flight.active)return;camera.translateZ(Math.sign(e.deltaY)*.62)};
function frame(now){requestAnimationFrame(frame);let dt=Math.min((now-last)/1000,.06);let realDt=(now-last)/1000;last=now;let t=+$('#speed').value,g=+$('#gravity').value,dir=$('#direction').selectedIndex;clock+=dt*t;sky.material.uniforms.time.value=clock;dust.position.y=Math.sin(clock*.17)*.3;wreck.rotation.z=-.65+clock*.003;sun.intensity=3.7+.3*Math.sin(clock*.5);
world.gravity.set(0,dir===1?-g:dir===2?g:0,dir===0?-g:0);world.step(1/60,dt*t,12);for(let [b,m] of bodies){m.position.copy(b.position);m.quaternion.copy(b.quaternion)}
if(flight.active){flight.update(realDt)}else if(mode){camera.translateX(((keys.KeyD?1:0)-(keys.KeyA?1:0))*dt*5);camera.translateZ(((keys.KeyS?1:0)-(keys.KeyW?1:0))*dt*5);if(matchMedia('(pointer:coarse)').matches&&drag)camera.translateZ(-dt*2);camera.position.y+=((keys.KeyE?1:0)-(keys.KeyQ?1:0))*dt*4;if(mode===1)camera.position.y=1}else if(!drag)camera.position.x=Math.sin(clock*.065)*.45;
if(!flight.active)camera.position.clamp(new T.Vector3(-7.4,-2.4,-31),new T.Vector3(7.4,5.5,17));if(panner&&audio.listener.positionX){audio.listener.positionX.value=camera.position.x;audio.listener.positionZ.value=camera.position.z}rescue.update(dt*t,realDt,g,dir);sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=renderer.info.render.frame===0;renderer.render(scene,camera);frames++;if(now-mark>1000){let fps=frames*1000/(now-mark);$('#fps').textContent=Math.round(fps)+' FPS';if(frames>1&&fps<24&&dpr<1){for(const shard of glassShards)shard.material=economicalGlass}if(fps<27&&dpr>.55){dpr=Math.max(.55,dpr*.8);resize()}mark=now;frames=0}$('#gval').textContent=g.toFixed(2)+' G';$('#tval').textContent=t.toFixed(2)+' ×'}requestAnimationFrame(frame);
window.measure=()=>({camera:camera.position.toArray(),bodies:bodies.length,finite:bodies.every(([b])=>Number.isFinite(b.position.length())),...renderer.info.render,resources:renderer.info.memory,dpr});
