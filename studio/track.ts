import * as T from "three";
import { batchStaticWheels } from "./static-wheels";
import { batchPanels, acquireCar, concrete, release, softboxes } from "./studio-kit";
import type { Room } from "./registry";
import { sample, type Sprint } from "./sprint";

export async function prepareTrack(url:string, sprint:Sprint, signal:AbortSignal) {
  const marker=await acquireCar(url,signal);
  return ()=>track(marker,sprint);
}

function track(marker:T.Group,sprint:Sprint):Room {
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,160);
  const sky=softboxes(), asphalt=concrete();
  asphalt.repeat.set(30,8);
  scene.environment=sky;
  const sun=new T.DirectionalLight(0xfff0da,2.3);
  sun.position.set(4,7,-5);
  scene.add(sun,new T.HemisphereLight(0xe2eeff,0x655546,1.1));
  const road=new T.Mesh(new T.PlaneGeometry(180,50),
    new T.MeshStandardMaterial({map:asphalt,color:0x54555a,roughness:.92}));
  road.rotation.x=-Math.PI/2;
  road.position.x=-30;
  scene.add(road);
  const box=new T.BoxGeometry();
  const white=new T.MeshStandardMaterial({color:0xeee6d7});
  const rail=new T.MeshStandardMaterial({color:0x898887,metalness:.5});
  function line(x:number,z:number,length:number,width:number,height=.008,material=white) {
    const mesh=new T.Mesh(box,material);
    mesh.position.set(x,height/2,z);
    mesh.scale.set(length,height,width);
    scene.add(mesh);
  }
  const pitch=3.65, edge=sprint.lanes.length*pitch/2;
  line(-2.65,0,.19,2*edge);
  for(const sign of [-1,1]) {
    line(-30,sign*edge,180,.11);
    line(-30,sign*(edge+.85),180,.4,.65,rail);
    line(-30,sign*(edge+1.2),180,.08,.72);
  }
  for(let i=1;i<sprint.lanes.length;i++)
    for(let x=-100;x<40;x+=5) line(x,i*pitch-edge,2.8,.085);

  batchPanels(scene,box);
  const shadow=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:"varying vec2 p; void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec2 p; void main(){gl_FragColor=vec4(0.,0.,0.,.91*(1.-smoothstep(.5,1.,length(p*p))));}",
  });
  const cars=sprint.lanes.map(({color},i)=>{
    const car=marker.clone();
    car.rotation.y=-Math.PI/2;
    car.traverse(node=>{
      if(node instanceof T.Mesh && node.material.name==="bodyPaint"){
        node.material=node.material.clone();
        node.material.color.set(color);
      }
    });
    batchStaticWheels(car);
    const shade=new T.Mesh(new T.PlaneGeometry(6,2.85),shadow);
    shade.rotation.x=-Math.PI/2;
    shade.position.set(-.12,.02,.14);
    const lane=new T.Group();
    lane.position.z=(i+.5)*pitch-edge;
    lane.add(car,shade);
    scene.add(lane);
    return lane;
  });

  let aspect=1, last=-1;
  return {
    scene,camera,
    needsFrame:()=>last!==sprint.elapsed,
    resize(value){aspect=value;},
    update(){
      last=sprint.elapsed;
      const distances=sprint.lanes.map(l=>sample(sprint.elapsed,l.time).metres);
      cars.forEach((car,i)=>car.position.x=-distances[i]);
      const front=Math.max(...distances), back=Math.min(...distances);
      const center=-(front+back)/2;
      // Look straight down the lanes on portrait screens. Fit the whole field
      // in projected coordinates as the gap opens.
      const angle=T.MathUtils.smoothstep(aspect,1.4,3.2)*.68;
      const elevation=aspect<1.4 ? .69 : .46;
      const s=Math.sin(angle), c=Math.cos(angle);
      const length=front-back+5.7, width=edge*2;
      const height=Math.max((length*s+width*c)/aspect,
        (length*c+width*s)*Math.sin(elevation)+1.45)*.54;
      camera.position.set(center-50*c,50*Math.tan(elevation)+.6,50*s);
      camera.lookAt(center,.6,0);
      camera.top=height; camera.bottom=-height;
      camera.right=height*aspect; camera.left=-camera.right;
      camera.updateProjectionMatrix();
    },
    dispose(){release(scene);asphalt.dispose();},
  };
}
