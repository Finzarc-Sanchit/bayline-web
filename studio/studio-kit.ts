import * as T from "three";
import { compactDevice } from "./model";
import { tourer } from "./finishes";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// Studio softboxes in linear radiance. Three prefilters these for rough paint and glass.
let environment:T.DataTexture|undefined;
let leases=0;

export function softboxes() {
  leases++;
  if(environment)return environment;
  const w=256,h=128, data=new Float32Array(w*h*4);
  for(let x=0;x<w;x++) {
    const azimuth=2*Math.PI*x/w;
    const side=Math.sin(azimuth)**2;
    const returnLight=Math.pow(Math.abs(Math.cos(azimuth+.36)),48)*3;
    for(let y=0;y<h;y++) {
    const v=y/h;
    // Broad roof diffusers and vertical returns break up the continuous horizon.
    const band=(center:number,width:number)=>Math.exp(-(((v-center)/width)**2));
    const key=band(.635+.025*Math.cos(azimuth),.038)*3.8*(.35+.65*side);
    const edge=band(.79,.019)*3.9;
    const panel=band(.58,.13)*returnLight;
    const base=v>.5 ? .135+.1*side : .038;
    data.set([base+key+edge+panel,base+key*.94+edge*.97+panel*.9,
      base+key*.86+edge+panel*.75,1],4*(y*w+x));
    }
  }
  const map=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);
  map.mapping=T.EquirectangularReflectionMapping;
  map.needsUpdate=true;
  environment=map;
  return map;
}

// Clones need independent UV repeats. Three shares the underlying source.
let grainSource:T.DataTexture|undefined;
export function concrete() {
  if(grainSource)return grainSource.clone();
  const size=256, bytes=new Uint8Array(size*size*4);
  let seed=19;
  const noise=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<size*size;i++){
    const k=130+noise()*74+18*Math.sin(i%size*.13)+10*Math.sin(i%size*.53);
    bytes.set([k,k,k,255],i*4);
  }
  const map=new T.DataTexture(bytes,size,size);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(1,2);
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  grainSource=map;
  return map;
}

// One transparent pass combines a diffuse chassis shadow with four tyre patches.
export function contactShadow(yaw=0){
  const shadow=new T.Mesh(new T.PlaneGeometry(6.4,3.4),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      void main(){
        vec2 q=abs(p)/vec2(3.,1.5);
        vec2 contact=(abs(p)-vec2(1.47,.84))/vec2(.47,.31);
        float shade=.81*(1.-smoothstep(.045,1.,dot(q*q,q*q)));
        float tyre=1.-smoothstep(.04,1.,dot(contact,contact));
        gl_FragColor=vec4(0.,0.,0.,mix(shade,.99,tyre));
      }`,
  }));
  shadow.rotation.set(-Math.PI/2,yaw,0,"YXZ");
  shadow.position.y=.004;
  shadow.renderOrder=2;
  return shadow;
}

// Group only fixed boxes with identical geometry and material, never moving parts.
export function batchPanels(parent:T.Object3D,box:T.BoxGeometry){
  const groups=new Map<T.Material,T.Mesh[]>();
  for(const child of parent.children){
    if(!(child instanceof T.Mesh) || child.geometry!==box || Array.isArray(child.material))continue;
    const group=groups.get(child.material)??[];
    group.push(child);
    groups.set(child.material,group);
  }
  for(const [material,meshes] of groups){
    if(meshes.length<3)continue;
    const batch=new T.InstancedMesh(box,material,meshes.length);
    meshes.forEach((mesh,index)=>{
      mesh.updateMatrix();
      batch.setMatrixAt(index,mesh.matrix);
    });
    parent.remove(...meshes);
    parent.add(batch);
  }
}

export function release(root:T.Object3D, owner=false) {
  if(root instanceof T.Scene && environment && root.environment===environment){
    root.environment=null;
    if(--leases===0){
      environment.dispose();
      environment=undefined;
      grainSource=undefined;
    }
  }
  const geometry=new Set<T.BufferGeometry>(), materials=new Set<T.Material>();
  root.traverse(node=>{
    if (!(node instanceof T.Mesh)) return;
    if(node instanceof T.InstancedMesh)node.dispose();
    geometry.add(node.geometry);
    for(const m of [node.material].flat()) materials.add(m);
  });
  geometry.forEach(g=>{ if(owner || !shared.has(g)) g.dispose(); });
  materials.forEach(m=>{ if(owner || !shared.has(m)) m.dispose(); });
  root.clear();
}



const shared = new WeakSet<object>();
async function fetchCar(url:string, signal:AbortSignal) {
  const response=await fetch(url,{signal});
  if(!response.ok) throw new Error("Cannot load Grand Tourer");
  const {scene}=await new GLTFLoader().parseAsync(await response.arrayBuffer(),"");
  scene.traverse(node=>{
    if (!(node instanceof T.Mesh)) return;
    // Prepare these authored slots once, before cloning the concept for each room.
    const m=node.material;
    if(m instanceof T.MeshStandardMaterial){
      if(node.name===tourer.paint.mesh && m.name===tourer.paint.material && !compactDevice()){
        node.material=new T.MeshPhysicalMaterial({
          name:m.name,side:m.side,color:m.color,metalness:m.metalness,roughness:m.roughness,
          clearcoat:.48,clearcoatRoughness:.145,
        });
        m.dispose();
      }else if(m.name==="glass"){
        // Opaque tint hides the exterior study's unmodelled interior.
        m.color.setHex(0x080e16);
        m.metalness=.16;
        m.roughness=.155;
        m.envMapIntensity=.65;
      }else if(m.name==="wheels"){
        m.color.setHex(0x948d83);
        m.roughness=.26;
        m.metalness=.91;
      }else if(m.name==="tyres"){
        m.metalness=0;
        m.roughness=.8;
      }
    }
    shared.add(node.geometry);
    for(const material of [node.material].flat()) shared.add(material);
  });
  return scene;
}

type Rental = { users:number; controller:AbortController; source:Promise<T.Group> };
const models=new Map<string,Rental>();

// The pane aborts its signal on unmount, including during decoding and failed setup.
export async function acquireCar(url:string, signal:AbortSignal) {
  signal.throwIfAborted();
  let entry=models.get(url);
  if(!entry) {
    const controller=new AbortController();
    entry={users:0,controller,source:fetchCar(url,controller.signal)};
    models.set(url,entry);
  }
  const asset=entry;
  asset.users++;
  signal.addEventListener("abort",()=>{
    if(--asset.users) return;
    models.delete(url);
    asset.controller.abort();
    void asset.source.then(scene=>release(scene,true),()=>{});
  },{once:true});
  const scene=await asset.source;
  signal.throwIfAborted();
  return scene.clone();
}
