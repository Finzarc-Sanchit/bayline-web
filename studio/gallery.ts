import * as T from "three";
import { compactDevice } from "./model";
import { batchPanels, acquireCar, concrete, release, softboxes } from "./studio-kit";
import { cameraStop, spacing, studies, type Tour } from "./exhibition";
import type { Room } from "./registry";

export async function prepareGallery(url:string, tour:Tour, signal:AbortSignal) {
  const car=await acquireCar(url,signal);
  return ()=>build(car,tour);
}

function build(car:T.Group, tour:Tour):Room {
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(32,1,.1,55);
  const environment=softboxes(), grain=concrete();
  scene.background=new T.Color(0x121110);
  scene.environment=environment;
  scene.fog=new T.Fog(0x1d1918,11,32);
  const shell=new T.MeshStandardMaterial({color:0x292623,map:grain,envMapIntensity:.1});
  const block=new T.BoxGeometry();
  function panel(parent:T.Object3D, material:T.Material,x:number,y:number,z:number,w:number,h:number,d:number) {
    const mesh=new T.Mesh(block,material);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    parent.add(mesh);
    return mesh;
  }
  panel(scene,shell,10,5.1,2,48,.2,22);
  panel(scene,shell,10,3,-5.6,48,9,.2);
  const compact=compactDevice();
  const satin=new T.MeshStandardMaterial({
    color:0x252323,map:grain,transparent:!compact,opacity:compact?1:.94,depthWrite:compact,
    roughness:.5,metalness:.28,envMapIntensity:.06,side:T.FrontSide,
  });
  const floor=new T.Mesh(new T.PlaneGeometry(50,30),satin);
  floor.position.set(10,0,3);
  floor.rotation.x=-Math.PI/2;
  floor.renderOrder=1;
  scene.add(floor,new T.HemisphereLight(0xfff4eb,0x534339,.46));
  const key=new T.DirectionalLight(0xfff6ed,1.05);
  key.position.set(-4,7,4);
  scene.add(key);

  const bays=studies.map((study,i)=>{
    const bay=new T.Group();
    bay.position.x=spacing*i;
    scene.add(bay);
    const wall=new T.MeshStandardMaterial({color:study.wall,map:grain,envMapIntensity:.12});
    const tube=new T.MeshBasicMaterial({color:study.light});
    panel(bay,wall,0,2.5,-3.85,9.95,5,.18);
    panel(bay,shell,-4.96,2.5,-.7,.24,5,6.8);
    panel(bay,tube,0,.12,-3.7,9.8,.025,.03);
    // Light portals, vertical fins and a suspended halo distinguish the three rooms.
    if (i===0) {
      for (const z of [-3.42,-2.75]) {
        for (const x of [-3.7,3.7]) panel(bay,tube,x,1.7,z,.035,3.4,.035);
        panel(bay,tube,0,3.4,z,7.43,.035,.035);
      }
    } else if (i===1) {
      for (let n=-8;n<=8;n++) {
        panel(bay,shell,n*.55,2.5,-3.55,.13,5,.28);
        panel(bay,tube,n*.55+.08,2.5,-3.55,.026,5,.035);
      }
    } else {
      const halo=new T.Mesh(new T.TorusGeometry(2.4,.036,8,96),tube);
      halo.position.set(0,1.14,-3.26);
      bay.add(halo);
    }
    const light=new T.PointLight(study.light,38,9);
    light.position.set(0,2.6,-1.85);
    bay.add(light);
    const display=new T.Group();
    const vehicle=car.clone();
    vehicle.rotation.y=[-1.24,-1.76,-2.1][i];
    vehicle.traverse(node=>{
      if(node instanceof T.Mesh && node.material.name==="bodyPaint") {
        node.material=node.material.clone();
        node.material.color.setHex(study.paint);
      }
    });
    batchPanels(bay,block);
    if(!compact){
      const mirror=vehicle.clone();
      mirror.scale.y=-1;
      display.add(mirror);
    }
    const shadow=new T.Mesh(new T.CircleGeometry(1,48),new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:"varying vec2 coord; void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:"varying vec2 coord; void main(){gl_FragColor=vec4(0.,0.,0.,.95*(1.-smoothstep(.57,1.,length(coord*2.-1.))));}",
    }));
    shadow.scale.set(3.12,1.48,1);
    shadow.rotation.order="YXZ";
    shadow.rotation.set(-Math.PI/2,vehicle.rotation.y+Math.PI/2,0);
    shadow.position.y=.003;
    shadow.renderOrder=2;
    display.add(vehicle,shadow);
    bay.add(display);
    return {light,display,tube};
  });

  let narrow=false, last=-1, profiles=false;
  return {
    scene,camera,
    needsFrame:()=>last!==tour.position || profiles!==tour.profiles,
    resize(aspect) {
      camera.aspect=aspect;
      narrow=aspect<1.45;
      camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(narrow?6.68:7.22,aspect*3.45)/(2*aspect*(narrow?9.3:10.1))));
      camera.updateProjectionMatrix();
    },
    update() {
      last=tour.position;
      profiles=tour.profiles;
      const point=cameraStop(tour.position,narrow);
      camera.position.set(point.x,point.y,point.z);
      camera.lookAt(point.target,1.02,0);
      bays.forEach(({display,light,tube},index)=>{
        const weight=Math.max(0,1-Math.abs(index-tour.position));
        display.visible=!tour.profiles && weight>0;
        light.intensity=5+weight*28;
        tube.color.setHex(studies[index].light).multiplyScalar(.22+.85*weight);
      });
    },
    dispose() {
      release(scene);
      grain.dispose();
    },
  };
}
