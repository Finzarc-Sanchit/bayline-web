import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// Studio softboxes in linear radiance. Three prefilters these for rough paint and glass.
let environment:T.DataTexture|undefined;
let leases=0;

export function softboxes() {
  leases++;
  if(environment)return environment;
  const w=256,h=128, data=new Float32Array(w*h*4);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const u=x/w,v=y/h;
    let value=v>.5 ? .23 : .028;
    if (v>.54 && v<.585 && u>.18 && u<.82) value=2.1;
    if (v>.7 && v<.82 && Math.cos(u*12*Math.PI)>.15) value=4.8;
    if (v>.49 && v<.75 && (u<.028 || u>.975 || Math.abs(u-.49)<.024)) value=3.6;
    data.set([value,value*.91,value*.78,1],4*(y*w+x));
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
