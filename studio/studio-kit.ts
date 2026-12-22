import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";




// Studio softboxes in linear radiance. Three prefilters these for rough paint and glass.
export function softboxes() {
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
  return map;
}

export function concrete() {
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
  return map;
}

export function release(root:T.Object3D, owner=false) {
  const geometry=new Set<T.BufferGeometry>(), materials=new Set<T.Material>();
  root.traverse(node=>{
    if (!(node instanceof T.Mesh)) return;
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
