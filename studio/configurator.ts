import * as T from "three";
import { acquireCar, release, softboxes } from "./studio-kit";
import { paints, tourer, type Configuration, type CameraState } from "./finishes";
import type { Room } from "./registry";

export function isolate(car:T.Group, slot:{mesh:string;material:string}) {
  const part=car.getObjectByName(slot.mesh);
  if (!(part instanceof T.Mesh) || !(part.material instanceof T.MeshStandardMaterial) ||
      part.material.name!==slot.material) return null;
  const copy=part.material.clone();
  part.material=copy;
  return copy;
}

export async function prepareStudio(url:string, signal:AbortSignal, target:CameraState,
  settings:()=>Configuration, headlights:(available:boolean)=>void) {
  const car=await acquireCar(url,signal);
  return ():Room=>{
    const paint=isolate(car,tourer.paint);
    if(!paint) throw new Error("Unrecognized paint slot");
    const lamps=isolate(car,tourer.headlights);
    // Broaden the softbox highlight across the windscreen without affecting shared glass.
    const glass=isolate(car,{mesh:"glass",material:"glass"});
    if(glass){glass.roughness=.24;glass.envMapIntensity=.44;}
    headlights(!!lamps);
    const scene=new T.Scene(), camera=new T.PerspectiveCamera(28,1,.05,120);
    const environment=softboxes();
    scene.environment=environment;
    scene.environmentIntensity=.77;
    scene.background=new T.Color(0x161617);
    car.rotation.y=-Math.PI/2;
    scene.add(car);
    const fill=new T.HemisphereLight(0xfff8ed,0x615851,.58);
    const key=new T.DirectionalLight(0xfff7ec,1.05);
    key.position.set(-4,7,5);
    const rim=new T.DirectionalLight(0xcfdfff,.82);
    rim.position.set(5,3,-3);
    const beam=new T.SpotLight(0xffe0b4,0,5,.63,.8);
    beam.position.set(-2.35,.54,0);
    beam.target.position.set(-4.3,0,0);
    scene.add(fill,key,rim,beam,beam.target);

    // A continuous grey sweep and two soft contact shadows, independent of orbit.
    const floor=new T.Mesh(new T.PlaneGeometry(150,150),new T.ShaderMaterial({
      vertexShader:`varying vec2 coord;
        void main(){coord=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 coord;
        uniform float headlights;
        void main(){
          vec2 p=coord;
          float pool=exp(-dot(p,p)*.064);
          float under=length(p/vec2(2.94,1.36));
          float shadow=smoothstep(.56,1.23,under);
          float contact=length((abs(p)-vec2(1.47,.84))/vec2(.56,.36));
          vec2 spill=vec2((p.x+3.36)*.76,(abs(p.y)-.67)*2.5);
          float light=exp(-dot(spill,spill))*headlights*smoothstep(2.35,3.1,-p.x);
          vec3 base=vec3(.008,.008,.00857)+vec3(.136,.125,.112)*pool;
          gl_FragColor=vec4(base*(.045+.955*shadow)*(.09+.91*smoothstep(0.,1.,contact))
            +vec3(.17,.145,.093)*light,1.);
          #include <colorspace_fragment>
        }`,
      uniforms:{headlights:{value:0}},
    }));
    floor.rotation.x=-Math.PI/2;
    scene.add(floor);

    const pose={...target}, tint=new T.Color();
    const original=lamps?.color.clone();
    const off=new T.Color(0x28272a);
    let width=7, initial=true, last:Configuration|undefined, settling=0;
    return {
      scene,camera,
      needsFrame:()=>last!==settings() || settling>0 ||
        Math.abs(Math.sin((target.yaw-pose.yaw)/2))>.00005 ||
        Math.abs(target.pitch-pose.pitch)>.0001 || Math.abs(target.zoom-pose.zoom)>.0001,
      resize(aspect) {
        camera.aspect=aspect;
        width=Math.max(aspect<1.25 ? 6.35 : 7,aspect*2.83);
      },
      update(dt) {
        const amount=initial?1:1-Math.exp(-10*dt);
        initial=false;
        const config=settings();
        settling=last!==config ? .95 : Math.max(0,settling-dt);
        last=config;
        paint.color.lerp(tint.setHex(paints[config.paint].paint),amount);
        paint.metalness=T.MathUtils.lerp(paint.metalness,config.metallic,amount);
        paint.roughness=T.MathUtils.lerp(paint.roughness,config.roughness,amount);
        if(lamps && original) {
          lamps.color.lerp(config.lights?original:off,amount);
          lamps.emissiveIntensity=T.MathUtils.lerp(lamps.emissiveIntensity,config.lights?1:0,amount);
          floor.material.uniforms.headlights.value=lamps.emissiveIntensity;
          beam.intensity=lamps.emissiveIntensity*4;
        }
        const difference=target.yaw-pose.yaw;
        pose.yaw+=Math.atan2(Math.sin(difference),Math.cos(difference))*amount;
        pose.pitch=T.MathUtils.lerp(pose.pitch,target.pitch,amount);
        pose.zoom=T.MathUtils.lerp(pose.zoom,target.zoom,amount);
        // Back up for overhead views so both axles fit on wide screens.
        const overhead=Math.sin(pose.pitch)**2;
        const cross=Math.abs(Math.sin(pose.yaw));
        const front=cross**6*(1-overhead);
        const span=Math.max(width*(1-.25*front),camera.aspect*(2.7+overhead*(.35+cross*3.3)));
        const radius=9/pose.zoom;
        camera.fov=T.MathUtils.radToDeg(2*Math.atan(span/(18*camera.aspect)));
        camera.updateProjectionMatrix();
        const horizontal=radius*Math.cos(pose.pitch);
        camera.position.set(horizontal*Math.sin(pose.yaw),.66+radius*Math.sin(pose.pitch),horizontal*Math.cos(pose.yaw));
        camera.lookAt(0,.59,0);
      },
      dispose(){ release(scene); },
    };
  };
}
