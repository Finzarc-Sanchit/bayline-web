import * as T from "three";
import { acquireCar, release, softboxes } from "./studio-kit";
import { isolate } from "./configurator";
import { paints, tourer, type Configuration } from "./finishes";
import type { Room } from "./registry";

export type FinaleState={position:number;choice:Configuration};

export async function prepareFinale(url:string,signal:AbortSignal,state:FinaleState){
  const car=await acquireCar(url,signal);
  return ():Room=>{
    const scene=new T.Scene();
    // Leave the canvas transparent so the illuminated lettering remains visible behind the model.
    const camera=new T.OrthographicCamera(-10,10,2,-2,.1,40);
    camera.position.set(0,1.45,12);
    camera.lookAt(0,.58,0);
    car.rotation.y=-Math.PI/2;
    const environment=softboxes();
    scene.environment=environment;
    scene.environmentIntensity=.68;
    const paint=isolate(car,tourer.paint),lamp=isolate(car,tourer.headlights);
    const wheels=["FrontLeft","RearLeft","FrontRight","RearRight"].map(name=>car.getObjectByName(name));
    const edge=new T.DirectionalLight(0xffebc7,2.7);
    edge.position.set(-1,4,-3);
    const pool=new T.PointLight(0xffe3bf,18,10);
    pool.position.set(0,3.2,1.9);
    const shadow=new T.Mesh(new T.PlaneGeometry(6.4,.6),new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`varying vec2 p;
        void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 p;
        void main(){gl_FragColor=vec4(0.,0.,0.,.92*(1.-smoothstep(.44,1.,length(p))));}`,
    }));
    const display=new T.Group();
    display.add(car,shadow);
    scene.add(display,edge,pool);
    let x=0,last:Configuration|undefined;
    return {
      scene,camera,
      needsFrame:()=>last!==state.choice || Math.abs(x-(state.position-50)*.144)>.0001,
      resize(aspect){
        camera.top=10/aspect;camera.bottom=-camera.top;
        camera.updateProjectionMatrix();
      },
      update(dt){
        const {choice,position}=state;
        last=choice;
        const target=(position-50)*.144;
        x=dt?T.MathUtils.lerp(x,target,1-Math.exp(-12*dt)):target;
        display.position.x=x;
        // Local wheel pivots on the far side are mirrored by the GLB exporter.
        wheels.forEach((wheel,i)=>{
          if(wheel) wheel.rotation.z=(i<2?-x:x)/.411;
        });
        if(paint){
          paint.color.setHex(paints[choice.paint].paint);
          paint.metalness=choice.metallic;
          paint.roughness=choice.roughness;
        }
        if(lamp) lamp.emissiveIntensity=choice.lights?1.6:0;
      },
      dispose(){release(scene);},
    };
  };
}
