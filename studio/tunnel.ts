import * as T from "three";
import { batchStaticWheels } from "./static-wheels";
import { batchPanels, acquireCar, release, softboxes } from "./studio-kit";
import { isolate } from "./configurator";
import { paints, tourer, type Configuration } from "./finishes";
import type { Room } from "./registry";

export type TunnelState = {
  config:Configuration; intensity:number; angle:number; x:number; y:number;
};

// Art-directed paths in GT coordinates. Each strip is a camera-facing ribbon.
// All strips share a draw call and only uniforms change during playback.
function ribbons(small:boolean) {
  const points:number[]=[], directions:number[]=[], attributes:number[]=[], indices:number[]=[];
  const steps=small?56:112;
  function strip(path:number[][],seed:number,strength:number) {
    const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
    for(let i=0;i<=steps;i++){
      const t=i/steps, p=curve.getPoint(t), d=curve.getTangent(t);
      const n=points.length/3;
      for(const side of [-1,1]){
        points.push(p.x,p.y,p.z);
        directions.push(d.x,d.y,d.z);
        attributes.push(side,seed,strength);
      }
      if(i) indices.push(n-2,n-1,n,n,n-1,n+1);
    }
  }
  for(let i=0;i<(small?5:9);i++){
    const z=(i/(small?4:8)-.5)*1.65, h=.54*z*z+.08*(i%2);
    strip([[-10,.75+h,z],[-4,.78+h,z],[-2.5,.92+h,z],[-1.42,1.11+h,z],
      [-.18,1.63+h,z],[.65,1.65+h,z],[2.3,1.18+h,z],[4,.98+h,z],[10,1+h,z]],i*.37,.9);
  }
  for(const sign of [-1,1]) for(let i=0;i<(small?2:4);i++){
    const h=.19+i*.155,z=sign*(1.18+i*.085);
    strip([[-10,h,z*.45],[-3.8,h,z*.53],[-2.8,h,z*.71],[-2,h,z],
      [0,h,z*1.04],[2,h,z],[3.5,h,z*.78],[10,h,z*.6]],.33*i+sign*.24,.39);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(points,3));
  geometry.setAttribute("direction",new T.Float32BufferAttribute(directions,3));
  geometry.setAttribute("line",new T.Float32BufferAttribute(attributes,3));
  geometry.setIndex(indices);
  return geometry;
}

export async function prepareTunnel(url:string,signal:AbortSignal,state:TunnelState) {
  const car=await acquireCar(url,signal);
  return ():Room=>{
    const scene=new T.Scene(), camera=new T.PerspectiveCamera(30,1,.05,70);
    const env=softboxes();
    scene.environment=env;
    scene.background=new T.Color(0x0b1016);
    scene.fog=new T.FogExp2(0x101820,.032);
    const paint=isolate(car,tourer.paint), lamps=isolate(car,tourer.headlights);
    batchStaticWheels(car);
    car.rotation.y=-Math.PI/2;
    const key=new T.DirectionalLight(0xfff5e6);
    key.position.set(-3,6,4);
    const rim=new T.DirectionalLight(0xbce5ff);
    rim.position.set(3,3,-4);
    scene.add(car,key,rim,new T.HemisphereLight(0xbcdcff,0x323031,.38));

    const shell=new T.MeshStandardMaterial({color:0x1c252c,roughness:.65});
    const light=new T.MeshBasicMaterial({color:0xd2edff});
    const block=new T.BoxGeometry();
    function panel(x:number,y:number,z:number,w:number,h:number,d:number,material:T.Material){
      const m=new T.Mesh(block,material);
      m.scale.set(w,h,d);m.position.set(x,y,z);scene.add(m);
    }
    for(let i=-7;i<=7;i++){
      panel(i*2,2.5,-4,1.98,5,.14,shell);
      panel(9,2.5,i*2,.14,5,1.98,shell);
    }
    for(const y of [.14,3.2]){
      panel(0,y,-3.9,28,.025,.04,light);
      panel(8.9,y,0,.04,.025,28,light);
    }
    batchPanels(scene,block);
    const floor=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShaderMaterial({
      uniforms:{power:{value:0}},
      vertexShader:`varying vec2 p;
        void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 p; uniform float power;
        void main(){
          float pool=exp(-dot(p,p)*.08);
          float shadow=smoothstep(.55,1.18,length(p/vec2(2.98,1.39)));
          float contact=smoothstep(.0,.54,length(abs(p)-vec2(1.47,.84)));
          float rail=1.-smoothstep(.008,.026,abs(abs(p.y)-1.94));
          gl_FragColor=vec4(vec3(.009,.013,.019)+power*vec3(.14,.19,.23)*
            (pool*shadow*contact+rail*.47),1.);
          #include <colorspace_fragment>
        }`,
    }));
    floor.rotation.x=-Math.PI/2;
    scene.add(floor);
    const uniforms={phase:{value:0},gain:{value:0},cursor:{value:new T.Vector2()}};
    const flow=new T.Mesh(ribbons(true),new T.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      blending:T.AdditiveBlending,
      vertexShader:`attribute vec3 direction,line;
        uniform vec2 cursor; varying vec4 v;
        void main(){
          vec3 p=position;
          float falloff=exp(-.48*(p.x-cursor.x)*(p.x-cursor.x));
          p.y+=cursor.y*falloff;
          vec4 view=modelViewMatrix*vec4(p,1.);
          vec3 d=mat3(modelViewMatrix)*direction;
          view.xyz+=normalize(cross(d,view.xyz)+vec3(.00001))*line.x*.039;
          v=vec4(line.x,p.x,line.y,line.z);
          gl_Position=projectionMatrix*view;
        }`,
      fragmentShader:`varying vec4 v; uniform float phase,gain;
        void main(){
          float pulse=fract(v.y*.31+v.z-phase);
          float beam=smoothstep(.0,.86,pulse)*(1.-smoothstep(.86,1.,pulse));
          float edge=1.-abs(v.x);
          float fade=1.-smoothstep(3.,7.,abs(v.y));
          gl_FragColor=vec4(.46,.74,.92,gain*v.w*fade*(.28+.82*beam)*edge*edge);
        }`,
    }));
    scene.add(flow);
    let previous:Configuration|undefined;
    let small=true,yaw=state.angle,reveal=0;
    return {
      scene,camera,
      needsFrame:()=>state.intensity>0 || reveal<1 || uniforms.gain.value>.001 ||
        previous!==state.config || Math.abs(state.angle-yaw)>.0001,
      resize(aspect){
        camera.aspect=aspect;
        const compact=aspect<1.55 || matchMedia("(pointer: coarse)").matches;
        if(small!==compact){
          small=compact;flow.geometry.dispose();flow.geometry=ribbons(small);
        }
      },
      update(dt){
        const blend=1-Math.exp(-6*dt);
        reveal=Math.min(1,reveal+dt*.73);
        const power=T.MathUtils.smoothstep(reveal,0,1);
        scene.environmentIntensity=.12+.84*power;
        key.intensity=power*1.54;rim.intensity=.3+power*2.2;
        floor.material.uniforms.power.value=power;
        const {config,intensity}=state;
        previous=config;
        if(paint){
          paint.color.setHex(paints[config.paint].paint);
          paint.roughness=config.roughness;paint.metalness=config.metallic;
        }
        if(lamps) lamps.emissiveIntensity=config.lights?power:0;
        uniforms.phase.value+=dt*intensity*1.65;
        uniforms.gain.value=T.MathUtils.lerp(uniforms.gain.value,power*Math.sqrt(intensity)*1.18,blend);
        uniforms.cursor.value.x+=blend*(state.x-uniforms.cursor.value.x);
        uniforms.cursor.value.y+=blend*(state.y-uniforms.cursor.value.y);
        yaw+=blend*(state.angle-yaw);
        const width=Math.max(6.6-2.5*Math.sin(yaw)**4,camera.aspect*(3.22+.35*Math.sin(yaw)**4));
        camera.fov=T.MathUtils.radToDeg(2*Math.atan(width/(18*camera.aspect)));
        camera.position.set(9*Math.sin(yaw),2.34,9*Math.cos(yaw));
        camera.lookAt(0,.96-.22*Math.sin(yaw)**4,0);camera.updateProjectionMatrix();
      },
      dispose(){release(scene);},
    };
  };
}
