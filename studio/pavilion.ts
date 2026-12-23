import * as T from "three";
import { batchStaticWheels } from "./static-wheels";
import { batchPanels, acquireCar, concrete, release, softboxes } from "./studio-kit";
import { isolate } from "./configurator";
import { paints, tourer, type Configuration } from "./finishes";
import type { Room } from "./registry";

// The registry supplies normalized progress as the bay crosses the viewport.
export function dusk(progress:number,aspect:number) {
  const narrow=T.MathUtils.smoothstep(aspect,1.4,2.4);
  return T.MathUtils.smoothstep(progress,.52-.08*narrow,.69-.07*narrow);
}

export async function preparePavilion(url:string,signal:AbortSignal,settings:()=>Configuration) {
  const car=await acquireCar(url,signal);
  return ():Room=>{
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.1,65);
    const paint=isolate(car,tourer.paint),lamps=isolate(car,tourer.headlights);
    const original=lamps?.color.clone(),dim=new T.Color(0x393735);
    const env=softboxes();
    scene.environment=env;
    batchStaticWheels(car);
    car.rotation.y=-Math.PI/2;
    const sun=new T.DirectionalLight(0xffecd6);
    sun.position.set(-5,8,6);
    const rim=new T.DirectionalLight(0xc8d9ff);
    rim.position.set(1,5,-5);
    scene.add(car,sun,rim);
    const box=new T.BoxGeometry();
    const grain=concrete();
    grain.repeat.set(4,3);
    const stone=new T.MeshStandardMaterial({color:0xada699,map:grain,roughness:.83});
    const bronze=new T.MeshStandardMaterial({color:0x584332,metalness:.57,roughness:.37});
    const sky=new T.ShaderMaterial({
      uniforms:{evening:{value:0}},
      vertexShader:`varying float height;
        void main(){
          height=(modelMatrix*vec4(position,1.)).y;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`uniform float evening; varying float height;
        void main(){
          float rise=smoothstep(.0,3.,height);
          vec3 day=mix(vec3(1.,.88,.68),vec3(.51,.58,.64),rise);
          vec3 dusk=mix(vec3(.24,.104,.065),vec3(.009,.019,.047),rise);
          gl_FragColor=vec4(mix(day,dusk,evening),1.);
          #include <colorspace_fragment>
        }`,
    });
    const strip=new T.MeshBasicMaterial();
    const day=new T.Color(0xfff2d9);
    const amber=new T.Color(0xffc381);
    function panel(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material){
      const mesh=new T.Mesh(box,m);
      mesh.position.set(x,y,z);mesh.scale.set(w,h,d);
      scene.add(mesh);
    }
    // A recessed luminous aperture between concrete piers and brass fins.
    panel(0,4,-6,80,10,.1,sky);
    panel(0,6.55,-4.4,60,8,1.4,stone);
    panel(0,2.54,-3.85,60,.026,.08,strip);
    panel(0,.15,-4.5,60,.3,1.6,stone);
    panel(0,.31,-3.8,60,.02,.06,strip);
    for(const side of [-1,1]){
      panel(2+side*10,2,-4.5,12,8,1.4,stone);
      for(let i=0;i<9;i++) panel(2+side*(4+i*.17),1.6,-3.55,.07,3.2,.4,bronze);
      for(let i=0;i<6;i++) panel(2+side*(6+i*2),2,-3.79,.02,5,.02,bronze);
    }
    batchPanels(scene,box);
    const floor=new T.Mesh(new T.PlaneGeometry(65,65),new T.ShaderMaterial({
      uniforms:{evening:{value:0},lamps:{value:0}},
      vertexShader:`varying vec2 p;
        void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 p; uniform float evening,lamps;
        void main(){
          float shadow=smoothstep(.55,1.18,length(p/vec2(2.97,1.4)));
          float contact=smoothstep(.02,.53,length(abs(p)-vec2(1.47,.84)));
          float seam=smoothstep(.002,.008,min(abs(fract(p.x*.45)-.5),abs(fract(p.y*.45)-.5)));
          vec2 beam=vec2((p.x+3.6)*.64,(abs(p.y)-.72)*2.);
          float pool=exp(-dot(beam,beam))*smoothstep(2.25,2.75,-p.x);
          vec3 c=mix(vec3(.49,.445,.386),vec3(.018,.023,.036),evening);
          c+=vec3(.25,.21,.17)*exp(-abs(p.y-3.75)*2.);
          c*=mix(.84,1.,seam)*(.065+.935*shadow)*(.1+.9*contact);
          gl_FragColor=vec4(c+vec3(.59,.48,.34)*pool*lamps,1.);
          #include <colorspace_fragment>
        }`,
    }));
    floor.rotation.x=-Math.PI/2;scene.add(floor);
    const tint=new T.Color();
    let last:Configuration|undefined,settling=0;
    return {
      scene,camera,
      needsFrame:()=>last!==settings() || settling>0,
      resize(aspect){
        camera.aspect=aspect;
        camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(6.65/aspect,2.78)/20));
        camera.position.set(-4.8,2.02,8.75);
        camera.lookAt(0,.8,0);
        camera.updateProjectionMatrix();
      },
      update(dt,progress){
        const t=dusk(progress,camera.aspect),config=settings();
        settling=last!==config && dt ? 1 : Math.max(0,settling-dt);
        last=config;
        const beam=config.lights?T.MathUtils.smoothstep(t,.28,.88):0;
        sky.uniforms.evening.value=t;
        strip.color.copy(day).lerp(amber,t);
        scene.environmentIntensity=1.08-.72*t;
        sun.intensity=2.35-2.13*t;
        rim.intensity=.45+t*1.48;
        floor.material.uniforms.evening.value=t;
        floor.material.uniforms.lamps.value=lamps?beam:0;
        if(lamps && original){
          lamps.color.copy(dim).lerp(original,beam);
          lamps.emissiveIntensity=beam*2.6;
        }
        if(paint){
          paint.color.lerp(tint.setHex(paints[config.paint].paint),dt?1-Math.exp(-9*dt):1);
          paint.metalness=config.metallic;
          paint.roughness=config.roughness;
        }
      },
      dispose(){release(scene);grain.dispose();},
    };
  };
}
