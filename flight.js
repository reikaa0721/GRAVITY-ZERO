import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from 'three';

export function createFlight(scene,camera,setMode,burst,getAudio){
  const $=id=>document.getElementById(id);
  const group=new T.Group();
  scene.add(group);
  group.visible=false;
  const gold=0xffb86d,blue=0x83dff1;
  const gates=[],route=[0,-1,1,0,1,-1];
  const ring=new T.TorusGeometry(1.65,.084,8,56);
  const rail=new T.TorusGeometry(1.85,.045,6,32,Math.PI*.42);
  const vane=new T.BoxGeometry(.18,.45,.22);
  const casing=new T.MeshStandardMaterial({color:0x737b83,roughness:.38,metalness:.52});
  const fields=new T.CircleGeometry(1.63,44);
  function rotorGeometry(source,offset){
    const segments=[];
    for(let n=0;n<4;n++){
      const segment=source.clone();segment.translate(0,offset,0);segment.rotateZ(n*Math.PI/2);segments.push(segment);
    }
    const combined=mergeGeometries(segments);segments.forEach(segment=>segment.dispose());return combined;
  }
  const arcs=rotorGeometry(rail,0),fins=rotorGeometry(vane,1.8);
  for(let i=0;i<route.length;i++){
    const node=new T.Group(),tide=(i===2||i===5);
    const mat=new T.MeshBasicMaterial({color:tide?gold:blue});
    node.add(new T.Mesh(ring,mat));
    const rotor=new T.Group();
    rotor.add(new T.Mesh(arcs,casing),new T.Mesh(fins,mat));
    node.add(rotor);
    const field=new T.Mesh(fields,new T.ShaderMaterial({
      uniforms:{time:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
      vertexShader:'varying vec2 p; void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 p;uniform float time;void main(){float r=length(p),a=atan(p.y,p.x);float wave=sin(24.*r-time*5.+1.8*sin(a*5.+time)+sin(p.x*6.+time));float filament=pow(.5+.5*wave,9.);gl_FragColor=vec4(1.,.35+.43*filament,.12,.06+.58*filament+.16*r/1.63);}`
    }));
    if(tide)node.add(field);
    node.position.set(0,1,9-i*7.2);
    group.add(node);gates.push({node,rotor,field,tide});
  }
  const streaks=new Float32Array(144*6);
  for(let i=0;i<144;i++){
    const a=Math.random()*Math.PI*2,r=2.7+Math.random()*5;
    const x=Math.cos(a)*r,y=1+Math.sin(a)*r*.6,z=-38+Math.random()*60;
    streaks.set([x,y,z,x,y,z+.12+Math.random()*.6],i*6);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(streaks,3));
  const trails=new T.LineSegments(geometry,new T.LineBasicMaterial({color:blue,transparent:true,opacity:.34}));
  group.add(trails);
  const track=$('gateTrack'),brief=$('flightBrief');
  for(const gate of gates){const tick=document.createElement('i');tick.className=gate.tide?'tide':'';track.append(tick)}
  let boost=false,boostDistance=0,energy=100,extraction=false;
  let active=false,index=0,lane=0,integrity=3,score=0,combo=0,hits=0,perfect=0,time=0,cooldown=0,flash=0,escapeTime=0,best=0;
  try{best=Number(localStorage.getItem('gravity-zero-transit-v1'))||0}catch{}
  function tone(frequency,end,duration){
    const ctx=getAudio();if(ctx?.state!=='running')return;
    const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='triangle';
    osc.frequency.setValueAtTime(frequency,ctx.currentTime);osc.frequency.exponentialRampToValueAtTime(end,ctx.currentTime+duration);
    gain.gain.setValueAtTime(.095,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+duration);
    osc.connect(gain).connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+duration);
  }
  function bestText(){$('flightBest').textContent=best?'本机最佳　'+best.toLocaleString()+' 分':''}
  function stop(){
    active=false;group.visible=false;$('flightHud').hidden=true;document.body.classList.remove('inFlight');$('flight').textContent='»　潮汐突围';
    camera.fov=60;camera.updateProjectionMatrix();camera.rotation.z=0;
  }
  function intro(ev){
    extraction=ev?.currentTarget?.id==='evacuate';
    if(active){stop();setMode(0);return}
    $('flightTitle').textContent=extraction?'护送幸存者撤离':'潮汐突围';
    $('flightDesc').textContent='驾驶救援艇穿过六座信标门。用 A / D、方向键或屏幕箭头变轨。琥珀色闸门前 3 米内按空格释放脉冲。Shift 或加力按钮切换推进。加力飞过半段航道并穿门，可多得 150 分。三次失误将耗尽护盾。';
    $('flightResult').textContent='';$('launch').textContent='点火出发';bestText();brief.showModal();
  }
  function launch(){
    brief.close();setMode(0);setMode(2);active=true;group.visible=true;document.body.classList.add('inFlight');$('flight').textContent='退出突围';
    index=lane=score=combo=hits=perfect=time=cooldown=flash=escapeTime=0;integrity=3;
    boost=false;boostDistance=0;energy=100;
    const mirror=Math.random()<.5?-1:1;
    gates.forEach(({node,field,tide},i)=>{node.visible=true;node.position.x=route[i]*mirror*2.9;field.visible=tide;track.children[i].className=tide?'tide':''});
    camera.position.set(0,1,16);camera.rotation.set(0,0,0);$('flightHud').hidden=false;
    $('callout').textContent='引擎上线';tone(110,440,.4);
    $('boost').setAttribute('aria-pressed','false');
  }
  function finish(){
    stop();setMode(0);
    if(score>best){best=score;try{localStorage.setItem('gravity-zero-transit-v1',String(score))}catch{}}
    $('flightTitle').textContent=integrity?'突围成功':'护盾耗尽';
    $('flightDesc').textContent=integrity?(extraction?'三名幸存者已随救援艇安全返航。':'救援艇已脱离潮汐区。'):'救援艇已被回收。提前变轨，待脉冲按钮亮起后解锁潮汐门。';
    $('flightResult').textContent=score+' 分　·　通过 '+hits+'/6　·　完美脉冲 '+perfect;
    $('launch').textContent='再飞一次';bestText();brief.showModal();
  }
  function steer(step){if(active)lane=T.MathUtils.clamp(lane+step,-1,1)}
  function fire(){
    if(!active||escapeTime>0||cooldown>0)return;
    const gate=gates[index],range=camera.position.z-gate.node.position.z;
    const aligned=Math.abs(camera.position.x-gate.node.position.x)<1.3;
    cooldown=1.45;flash=.48;
    const point=new T.Vector3(camera.position.x,1,camera.position.z-1.6);
    burst(point);tone(470,95,.35);
    if(gate.tide&&gate.field.visible&&range<=3.05&&aligned){
      gate.field.visible=false;
      if(range<=1.6){score+=200;perfect++;$('callout').textContent='完美脉冲　+200'}else $('callout').textContent='潮汐已驱散';
    }else $('callout').textContent=aligned?'脉冲已释放':'尚未对准闸门';
  }
  function toggleBoost(){if(active&&!escapeTime&&(boost||energy>=20)){boost=!boost;tone(boost?120:210,boost?280:110,.16)}}
  $('boost').onclick=toggleBoost;$('evacuate').onclick=intro;
  $('flight').onclick=intro;$('launch').onclick=launch;$('dismiss').onclick=()=>brief.close();
  $('leftLane').onclick=()=>steer(-1);$('rightLane').onclick=()=>steer(1);$('pulse').onclick=fire;
  window.addEventListener('keydown',e=>{
    if(!active||!['ArrowLeft','KeyA','ArrowRight','KeyD','Space','Escape','ShiftLeft','ShiftRight'].includes(e.code))return;
    e.preventDefault();if(e.repeat)return;
    if(e.code==='Escape'){stop();setMode(0)}else if(e.code.startsWith('Shift'))toggleBoost();else if(e.code==='Space')fire();else steer(['ArrowLeft','KeyA'].includes(e.code)?-1:1);
  });
  function update(delta){
    if(!active)return;
    const dt=Math.min(.15,delta);
    if(escapeTime>0){
      escapeTime+=dt;camera.position.z-=dt*(4+escapeTime*6);
      camera.position.x*=Math.exp(-dt*1.5);
      camera.rotation.z=T.MathUtils.damp(camera.rotation.z,.07,2,dt);
      camera.fov=68+Math.sin(Math.min(1,escapeTime/2)*Math.PI)*9;camera.updateProjectionMatrix();
      trails.position.z+=dt*9;if(escapeTime>=2)finish();return;
    }
    time+=dt;cooldown=Math.max(0,cooldown-dt);flash=Math.max(0,flash-dt);
    const gap=lane*2.9-camera.position.x;
    camera.position.x+=gap*(1-Math.exp(-5.5*dt));
    camera.rotation.z=T.MathUtils.damp(camera.rotation.z,-gap*.049,7,dt);
    camera.position.y=1+.045*Math.sin(time*4);
    energy=T.MathUtils.clamp(energy+dt*(boost?-18:12),0,100);if(energy===0)boost=false;
    const travel=dt*(2.1+index*.21)*(boost?1.55:1);
    camera.position.z-=travel;if(boost)boostDistance+=travel;
    $('boost').textContent=(boost?'加力中 ':'加力 ')+Math.round(energy)+'%';
    $('boost').setAttribute('aria-pressed',String(boost));
    camera.fov=T.MathUtils.damp(camera.fov,64+index*.65+flash*12+(boost?8:0),5,dt);camera.updateProjectionMatrix();
    trails.position.z=(time*5)%7;trails.material.opacity=.32+flash+(boost?.3:0);
    const gate=gates[index],dist=camera.position.z-gate.node.position.z;
    for(let i=index;i<gates.length;i++){gates[i].node.visible=i<=index+2;gates[i].rotor.rotation.z=time*(i%2?-.55:.55);gates[i].field.material.uniforms.time.value=time}
    if(dist<=0){
      const clean=Math.abs(camera.position.x-gate.node.position.x)<1.25&&!(gate.tide&&gate.field.visible);
      const boostBonus=boostDistance>=3.6?150:0;boostDistance=0;
      if(clean){hits++;combo++;score+=100*combo+boostBonus;tone(320,460+combo*65,.18)}
      else{integrity--;combo=0;flash=.45;burst(gate.node.position);tone(125,40,.35)}
      $('callout').textContent=clean?'连续穿越 ×'+combo+'　+'+(100*combo+boostBonus)+(boostBonus?'　加力奖励':''):'撞击　护盾 −1';
      track.children[index].className=clean?'passed':'missed';gate.node.visible=false;index++;
      if(!integrity){finish();return}
      if(index===6){
        escapeTime=.001;$('callout').textContent='已脱离空间站 · 跃迁点火';
        $('flightScore').textContent=score+' 分';$('gateCount').textContent='6 / 6　航道终点';$('pulse').disabled=true;
        tone(130,850,1);return
      }
    }
    const next=gates[index],range=camera.position.z-next.node.position.z;
    const direction=next.node.position.x<-1?'左轨':next.node.position.x>1?'右轨':'中轨';
    $('gateCount').textContent=(index+1)+' / 6　'+direction+'　'+range.toFixed(1)+' m';
    $('shield').textContent='护盾 '+('◆'.repeat(integrity))+('◇'.repeat(3-integrity));
    $('flightScore').textContent=score+' 分';
    const windowOpen=next.tide&&next.field.visible&&range<=3.05;
    $('pulse').classList.toggle('armed',windowOpen);$('pulse').disabled=cooldown>0;
    $('pulse').textContent=cooldown>0?'充能 '+cooldown.toFixed(1):windowOpen?'现在脉冲':'释放脉冲';
  }
  return {update,get active(){return active}};
}
