import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const status = document.getElementById('status');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 100);
scene.add(new THREE.HemisphereLight(0xffffff, 0x665544, 2));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(2, 3, 2);
scene.add(sun);

// 1本指で回転、2本指で拡大・縮小
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enablePan = false;

function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', resize);
resize();

new GLTFLoader().load('models/spino.glb', (gltf) => {
  const model = gltf.scene;
  const sphere = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere());
  model.position.sub(sphere.center);
  scene.add(model);
  // 縦画面でも全体が入る距離にする
  const half = THREE.MathUtils.degToRad(camera.fov / 2);
  const halfMin = Math.min(half, Math.atan(Math.tan(half) * camera.aspect));
  const dist = sphere.radius / Math.sin(halfMin);
  camera.position.set(1, 0.35, 0.8).setLength(dist);
  controls.minDistance = dist * 0.4;
  controls.maxDistance = dist * 2;
  status.textContent = '指で回転・2本指で拡大';
}, undefined, (err) => {
  console.error(err);
  status.textContent = 'モデルを読み込めませんでした';
});

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
