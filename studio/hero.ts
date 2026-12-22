import * as T from "three";
import { compactDevice } from "./model";
import { batchPanels, acquireCar, release, concrete, softboxes } from "./studio-kit";
import type { Room } from "./registry";

export type HeroMotion = { x: number; y: number; approach: number; light: number };

export async function prepareHero(url:string, motion:HeroMotion, signal:AbortSignal) {
  const car=await acquireCar(url,signal);
  return ()=>build(car,motion);
}

function build(car:T.Group, motion:HeroMotion):Room {
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(29,1,.08,65);
  const environment=softboxes(), grain=concrete();
  scene.environment=environment;
  scene.background=new T.Color(0x1f1c18);
  scene.fog=new T.FogExp2(0x42372c,.019);
  const wall=new T.MeshStandardMaterial({color:0x393632,map:grain,roughness:.91,envMapIntensity:.1});
  const dark=new T.MeshStandardMaterial({color:0x201e1c,roughness:.9,envMapIntensity:.06});
  const strip=new T.MeshBasicMaterial({color:0xffe1ab});
  const boxGeometry=new T.BoxGeometry();
  function box(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material) {
    const item=new T.Mesh(boxGeometry,m);
    item.position.set(x,y,z);
    item.scale.set(w,h,d);
    scene.add(item);
    return item;
  }
  // Recessed rear gallery behind a row of cast wall panels.
  box(0,4,-11,48,10,.5,wall);
  for(let i=-9;i<=9;i++){
    if(i===1 || i===2) continue;
    box(i*2.1,3.5,-4.8,2.084,7,.6,wall);
  }
  box(3.15,5,-4.8,4.2,3,.6,wall);
  box(0,4.62,0,46,.3,17,dark);
  const ceiling:T.Mesh[]=[];
  for(const z of [1.7,2,5]) {
    box(0,4.45,z,32,.05,.16,dark);
    ceiling.push(box(0,4.41,z,32,.025,.062,strip));
  }
  const lintel=[
    box(3.15,3.45,-5.15,4.21,.035,.065,strip),
    box(3.15,3.38,-5.3,4.21,.025,.05,strip),
  ];
  box(3.15,.045,-10.5,8,.045,.05,strip);
  // The switchable strips must remain independent of the fixed walls.
  const fixed=new T.Group();
  for(const panel of [...scene.children]){
    if(panel instanceof T.Mesh && panel.material===wall) fixed.add(panel);
  }
  batchPanels(fixed,boxGeometry);
  scene.add(fixed);
  const shaft=new T.SpotLight(0xffcb88,510,18,.6,.8);
  shaft.position.set(3,3.3,-6);
  shaft.target.position.set(3,1,-11);
  const key=new T.DirectionalLight(0xffecd2,1.65);
  key.position.set(-4,6,2);
  const rim=new T.PointLight(0xffc98a,25,9);
  rim.position.set(2.3,2.8,-2.7);
  scene.add(shaft,shaft.target,key,rim,new T.HemisphereLight(0xfff0d9,0x493e33,.23));

  car.rotation.y=-Math.PI/2;
  scene.add(car);
  // A mirrored instance shares the vehicle buffers beneath a translucent satin layer.
  const compact=compactDevice();
  if(!compact){
    const reflection=car.clone();
    reflection.scale.y=-1;
    scene.add(reflection);
  }
  const floor=new T.Mesh(new T.PlaneGeometry(52,48),new T.MeshStandardMaterial({
    color:0x181717,map:grain,metalness:.26,roughness:.51,envMapIntensity:.042,
    transparent:!compact,opacity:compact?1:.937,depthWrite:compact,
  }));
  floor.rotation.x=-Math.PI/2;
  floor.renderOrder=1;
  scene.add(floor);
  const shadow=new T.Mesh(new T.PlaneGeometry(6,2.8),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:"varying vec2 coord; void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec2 coord; void main(){vec2 p=abs(coord*2.-1.);gl_FragColor=vec4(0.,0.,0.,.88*(1.-smoothstep(.18,1.,pow(p.x,4.)+pow(p.y,3.))));}",
  }));
  shadow.rotation.x=-Math.PI/2;
  shadow.position.y=.004;
  shadow.renderOrder=2;
  scene.add(shadow);

  let time=0, angle=0, distance=0, elevation=0;
  return {
    scene,camera,
    resize(aspect) {
      const portrait=aspect<.95;
      // Keep bright strips out of the wordmark and navigation at tablet ratios.
      ceiling.forEach(light=>light.visible=aspect<.5 || aspect>=.95);
      lintel.forEach(light=>light.visible=aspect<.64 || aspect>1.45);
      camera.aspect=aspect;
      angle=portrait ? -.43 : -.26;
      distance=portrait ? 8.7 : 9.4;
      elevation=portrait ? 1.48 : 1.21;
      const frameWidth=portrait ? 5.83 : Math.max(6.95,aspect*4.12);
      camera.fov=T.MathUtils.radToDeg(2*Math.atan(frameWidth/(2*distance*aspect)));
      camera.setViewOffset(aspect,1,0,portrait ? -.036 : -.105,aspect,1);
      camera.updateProjectionMatrix();
    },
    update(dt) {
      time+=dt;
      const theta=angle+motion.x*.05+Math.sin(time*.15)*.014-motion.approach*.24;
      const r=distance-motion.approach*1.32;
      camera.position.set(Math.sin(theta)*r,elevation+motion.y*.12+Math.cos(time*.21)*.026,Math.cos(theta)*r);
      camera.lookAt(0,.65,0);
      key.intensity=.46+motion.light*.52;
      rim.intensity=12+motion.light*16+motion.approach*9;
      scene.environmentIntensity=.75+motion.light*.29;
    },
    dispose() {
      release(scene);
      grain.dispose();
    },
  };
}
