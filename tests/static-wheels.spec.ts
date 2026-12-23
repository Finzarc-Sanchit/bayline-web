import {test,expect} from "@playwright/test";
import * as T from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {readFile} from "node:fs/promises";
import {batchStaticWheels} from "../studio/static-wheels";

for(const detail of ["optimized","low"]){
  test("stationary "+detail+" GT wheels batch without changing transforms or shared source",async()=>{
    const file=await readFile("public/assets/models/"+detail+"/monolith-gt.glb");
    const {scene:source}=await new GLTFLoader().parseAsync(Uint8Array.from(file).buffer,"");
    const car=source.clone();
    car.rotation.y=.37;
    car.position.set(4,0,2);
    car.updateWorldMatrix(true,true);
    const before=new Map<T.BufferGeometry,T.Matrix4[]>();
    for(const pivot of ["FrontLeft","FrontRight","RearLeft","RearRight"]){
      const wheel=car.getObjectByName(pivot)!;
      for(const child of wheel.children){
        if(!(child instanceof T.Mesh)) continue;
        const matrices=before.get(child.geometry)??[];
        matrices.push(child.matrixWorld.clone());
        before.set(child.geometry,matrices);
      }
    }
    expect(batchStaticWheels(car)).toBe(9);
    expect(batchStaticWheels(car)).toBe(0);
    car.updateWorldMatrix(true,true);
    const batches=car.children.filter((child):child is T.InstancedMesh=>child instanceof T.InstancedMesh);
    expect(batches).toHaveLength(3);
    for(const batch of batches){
      expect(batch.count).toBe(4);
      const original=before.get(batch.geometry)!;
      expect(original).toHaveLength(4);
      for(let i=0;i<batch.count;i++){
        const matrix=new T.Matrix4();
        batch.getMatrixAt(i,matrix);
        matrix.premultiply(batch.matrixWorld);
        expect(original.some(orig=>orig.elements.every((v,j)=>Math.abs(v-matrix.elements[j])<1e-6))).toBe(true);
      }
      expect(batch.boundingSphere?.radius).toBeGreaterThan(0);
    }
    const mirror=car.clone();
    mirror.scale.y=-1;
    expect(mirror.children.filter(child=>child instanceof T.InstancedMesh)).toHaveLength(3);
    for(const pivot of ["FrontLeft","FrontRight","RearLeft","RearRight"]){
      expect(source.getObjectByName(pivot)?.children).toHaveLength(3);
    }
  });
}

test("unknown wheel naming leaves an untouched car",()=>{
  const car=new T.Group();
  const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());
  car.add(mesh);
  expect(batchStaticWheels(car)).toBe(0);
  expect(car.children).toEqual([mesh]);
});

test("hidden wheel pivots retain their original children",async()=>{
  const file=await readFile("public/assets/models/low/monolith-gt.glb");
  const {scene:car}=await new GLTFLoader().parseAsync(Uint8Array.from(file).buffer,"");
  const wheel=car.getObjectByName("FrontLeft")!;
  wheel.visible=false;
  const original=wheel.children.slice();
  expect(batchStaticWheels(car)).toBe(6);
  expect(wheel.children).toEqual(original);
  expect(wheel.visible).toBe(false);
});
