// Original exterior study. Author in side elevation, then turn the nose toward +Z.
import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { writeFile } from "node:fs/promises";

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const low=process.argv.includes("--low");
const body = new T.Group();
body.name = "Monolith_GT";
body.rotation.y = Math.PI/2;
const finish = (name,color,metalness,roughness,emissive=0) =>
  new T.MeshStandardMaterial({name,color,metalness,roughness,emissive,side:T.DoubleSide});
const paint = finish("bodyPaint",0x967e69,.81,.205);
const glass = finish("glass",0x090d12,.58,.115);
const rubber = finish("tyres",0x111112,.08,.64);
const alloy = finish("wheels",0x706861,.88,.24);
const carbon = finish("trim",0x151413,.45,.34);
const white = finish("lights_front",0xfff9ee,0,.25,0xfff6da);
const red = finish("lights_rear",0x880400,0,.24,0xff1203);
const V = T.Vector3;
function add(parent,g,m) {
  g.deleteAttribute("uv");
  const mesh = new T.Mesh(g,m);
  parent.add(mesh);
  return mesh;
}
function line(parent,points,r,m) {
  const curve = new T.CatmullRomCurve3(points.map(p=>new V(...p)));
  add(parent,new T.TubeGeometry(curve,points.length*(low?1:3),r,low?4:6,false),m);
}
function skin(rows,m,reverse=false) {
  const vertices = rows.flat(2), indices = [], n = rows[0].length;
  for(let i=0;i<rows.length-1;i++) for(let j=0;j<n-1;j++){
    const a=i*n+j,b=a+n;
    indices.push(a,a+1,b,b,a+1,b+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  g.setIndex(reverse ? indices.reverse() : indices);
  g.computeVertexNormals();
  add(body,g,m);
}
const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const bell=(x,w)=>Math.exp(-((x/w)**2));
const width=x=>.898+.088*bell(x+1.49,.56)+.122*bell(x-1.42,.63)-.24*(Math.abs(x)/2.48)**10;
const shoulder=x=>.784+.122*bell(x+1.5,.75)+.149*bell(x-1.47,.79)-.18*bell(x+2.44,.43);
const deck=x=>.8+.028*x-.116*bell(x+2.44,.42);
const axle=[-1.48,1.46];
for(const s of [-1,1]){
  skin(sample(low?132:216,t=>{
    const x=t*4.84-2.42,w=width(x),y=shoulder(x);
    const d=Math.min(...axle.map(a=>Math.abs(x-a)));
    const cut=d<.445 ? .405+Math.sqrt(.445**2-d*d) : .125;
    const bottom=Math.min(y-.028,cut);
    const flare=bell(d,.65);
    const point=(z,h)=>[x+.24*bell(x+2.42,.24)*Math.max(0,.55-h),h,z*s];
    return [
      point(0,deck(x)),point(.33*w,deck(x)-.008),
      point(.62*w,.65*deck(x)+.35*y),point(.8*w,y+.015),
      point(.92*w,y),point(.978*w,y-.022),
      point(w,T.MathUtils.lerp(y-.022,bottom,.14)),
      point(w-.007,T.MathUtils.lerp(y-.022,bottom,.21)),
      point(w-.075+.075*flare,T.MathUtils.lerp(y-.022,bottom,.54)),
      point(w-.09+.09*flare,T.MathUtils.lerp(y-.022,bottom,.83)),
      point(w-.013,bottom),point(w-.12,bottom-.006),point(.52,bottom-.045)
    ];
  }),paint,s<0);
  // Glazed canopy, floating roof and polished perimeter.
  const canopy=(t,u)=>{
    const x=-1.045+2.86*t, arch=Math.sin(Math.PI*t);
    const height=.468*arch**1.26*(1.24-.48*t);
    return [x,deck(x)+.004+height*(1-u**6)+.085*arch*u**4,
      s*u*(.69+.087*arch-.095*height)];
  };
  skin(sample(low?36:64,t=>sample(low?10:18,u=>canopy(t,u))),glass,s<0);
  skin(sample(low?24:44,v=>sample(low?8:12,u=>{
    const t=.32+.36*v-.04*u*u*(1-2*v);
    const [x,y,z]=canopy(t,u*.79);
    return [x,y+.007,z];
  })),paint,s<0);
  for(const t of [.28,.72]) line(body,sample(10,u=>canopy(t+(t<.4?-.136:.114)*u,.79+.21*u)),.019,paint);
  line(body,sample(22,t=>canopy(.28+.44*t,.79)),.014,paint);
  line(body,sample(24,t=>canopy(t,1)),.016,paint);
  line(body,[[-1.02,.134,s*.88],[-.38,.135,s*.925],[.95,.156,s*.95]],.029,carbon);
  
  line(body,[[.42,.729,s*.909],[.6,.735,s*.925]],.012,carbon);
  const mirror=add(body,new T.SphereGeometry(1,16,8),paint);
  mirror.scale.set(.148,.044,.09);
  mirror.position.set(-.638,.859,s*.958);
  line(body,[[-.61,.79,s*.77],[-.59,.847,s*.951]],.017,carbon);
  for(const a of axle){
    const arch=sample(low?24:40,t=>{
      const x=a-.443*Math.cos(t*Math.PI);
      return [x,.405+.443*Math.sin(t*Math.PI),s*(width(x)-.011)];
    });
    line(body,arch,.014,paint);
  }
  line(body,[[-2.427,.533,s*.44],[-2.429,.551,s*.646],[-2.331,.592,s*.776],[-2.067,.65,s*.888]],.024,carbon);
  line(body,[[-2.448,.55,s*.44],[-2.448,.567,s*.646],[-2.346,.61,s*.792],[-2.08,.661,s*.905]],.011,white);
  line(body,[[2.43,.618,0],[2.43,.62,s*.68],[2.22,.656,s*.83],[2.027,.684,s*.897]],.016,red);
}
for(const s of [-1,1]){
  const x=2.42*s;
  skin(sample(low?22:36,t=>{
    const u=t*2-1,z=u*width(x);
    return [[x,deck(x)+(shoulder(x)-deck(x))*u*u,z],[x+.01*s,.52,z],
      [x-.064*s,.38,z*.98],[x-.096*s,.15,z*.95],[x-.1*s,.115,z*.89]];
  }),paint,s>0);
  line(body,[[x-.09*s,.122,-.665],[x-.078*s,.117,0],[x-.09*s,.122,.665]],.022,carbon);
  const vent=add(body,new T.SphereGeometry(1,24,8),carbon);
  vent.scale.set(.018,.074,.551);
  vent.position.set(x-.048*s,.295,0);
}
add(body,new T.BoxGeometry(4.54,.26,1.46),carbon).position.y=.273;
function batch(group) {
  for(const mat of new Set(group.children.map(c=>c.material))){
    const meshes=group.children.filter(c=>c.material===mat);
    const pieces=meshes.map(c=>{c.updateMatrix();return c.geometry.applyMatrix4(c.matrix)});
    group.remove(...meshes);
    add(group,mergeGeometries(pieces),mat).name=mat.name;
  }
}
batch(body);
const wheel=new T.Group();
const ring=(r,t,z,m)=>add(wheel,new T.TorusGeometry(r,t,low?6:10,low?36:64),m).position.z=z;
const disc=(r,h,z,m)=>{
  const part=add(wheel,new T.CylinderGeometry(r,r,h,low?36:64),m);
  part.rotation.x=Math.PI/2;
  part.position.z=z;
};
disc(.405,.195,0,rubber);
ring(.366,.046,.075,rubber);
ring(.352,.006,.12,rubber);
disc(.326,.04,.108,carbon);
ring(.319,.009,.132,alloy);
disc(.244,.014,.131,alloy);
disc(.225,.015,.132,carbon);
for(let i=0;i<20;i++){
  const a=i*Math.PI/10;
  const spoke=add(wheel,new T.BoxGeometry(.018,.275,.024),alloy);
  spoke.position.set(-Math.sin(a)*.174,Math.cos(a)*.174,.15);
  spoke.rotation.set(0,.48,a+.155,"ZXY");
}
disc(.076,.035,.15,carbon);
ring(.065,.004,.168,alloy);
disc(.043,.011,.169,alloy);
batch(wheel);
for(const x of axle) for(const s of [-1,1]){
  const instance=wheel.clone();
  instance.name=(x<0?"Front":"Rear")+(s>0?"Left":"Right");
  instance.position.set(x,.411,s*(width(x)-.153));
  instance.rotation.y=s>0?0:Math.PI;
  body.add(instance);
}
const glb=await new GLTFExporter().parseAsync(body,{binary:true});
await writeFile("public/assets/models/"+(low?"low":"optimized")+"/monolith-gt.glb",Buffer.from(glb));
console.log(glb.byteLength,"bytes");
