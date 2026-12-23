import * as T from "three";

const pivots = ["FrontLeft", "FrontRight", "RearLeft", "RearRight"] as const;

// Only use this on a scene-local clone whose wheels do not animate. Keep the
// shared source and the finale's individual wheel pivots unchanged.
export function batchStaticWheels(car:T.Group) {
  const wheels=pivots.map(name=>car.getObjectByName(name));
  if(wheels.some(wheel=>!wheel)) return 0;

  car.updateWorldMatrix(true,true);
  const inverse=car.matrixWorld.clone().invert();
  const groups=new Map<T.BufferGeometry,Map<T.Material,{mesh:T.Mesh;matrix:T.Matrix4}[]>>();
  for(const wheel of wheels){
    if(!wheel!.visible) continue;
    for(const child of wheel!.children){
      if(!(child instanceof T.Mesh) || child instanceof T.InstancedMesh ||
        child.children.length || !child.visible || !child.frustumCulled || Array.isArray(child.material) ||
        child.material.transparent ||
        child.layers.mask!==car.layers.mask || child.renderOrder!==0 ||
        child.castShadow || child.receiveShadow) continue;
      const matrix=new T.Matrix4().multiplyMatrices(inverse,child.matrixWorld);
      // Three's instanced transform supports positive determinant matrices only.
      if(matrix.determinant()<=0) continue;
      const materials=groups.get(child.geometry)??new Map();
      const entries=materials.get(child.material)??[];
      entries.push({mesh:child,matrix});
      materials.set(child.material,entries);
      groups.set(child.geometry,materials);
    }
  }
  let saved=0;
  for(const [geometry,materials] of groups){
    for(const [material,entries] of materials){
      if(entries.length<2) continue;
      const batch=new T.InstancedMesh(geometry,material,entries.length);
      batch.name="static-wheel-"+material.name;
      batch.layers.mask=car.layers.mask;
      entries.forEach(({mesh,matrix},i)=>{
        batch.setMatrixAt(i,matrix);
        mesh.removeFromParent();
      });
      batch.instanceMatrix.needsUpdate=true;
      batch.computeBoundingBox();
      batch.computeBoundingSphere();
      car.add(batch);
      saved+=entries.length-1;
    }
  }
  return saved;
}
