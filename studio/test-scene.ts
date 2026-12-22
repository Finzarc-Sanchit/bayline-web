import { BoxGeometry, Mesh, MeshNormalMaterial, PerspectiveCamera, Scene } from "three";
import type { Room } from "./registry";

export function testScene(elevation: number): Room {
  const camera = new PerspectiveCamera(42, 1, 0.1, 50);
  camera.position.set(0, elevation, 4);
  camera.lookAt(0, 0, 0);
  const scene = new Scene();
  const mesh = new Mesh(new BoxGeometry(1.5, 1.5, 1.5), new MeshNormalMaterial());
  scene.add(mesh);
  return {
    scene, camera,
    resize(aspect) {
      camera.aspect = aspect;
      camera.zoom = Math.min(1, aspect);
      camera.updateProjectionMatrix();
    },
    update(dt, progress) {
      mesh.rotation.y += dt * 0.55;
      mesh.rotation.x = progress * 0.6;
    },
    dispose() {
      mesh.geometry.dispose();
      mesh.material.dispose();
      scene.clear();
    },
  };
}
