// Studio photo : fond blanc, lumière chaude, ombres douces. Sert aux fiches personnages.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function makeRenderer(w, h) {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false, logarithmicDepthBuffer: true });
  r.setPixelRatio(1); r.setSize(w, h);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.VSMShadowMap;
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.95;
  r.outputColorSpace = THREE.SRGBColorSpace;
  return r;
}

export function studioScene(renderer, { bg = '#ffffff' } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  scene.add(new THREE.HemisphereLight('#fff4e6', '#d9c7b5', 0.7));
  const key = new THREE.DirectionalLight('#ffe7cc', 2.2);
  key.position.set(4, 9, 7); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 10; key.shadow.blurSamples = 16; key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 9, bottom: -1, near: 1, far: 30 });
  scene.add(key);
  const fill = new THREE.DirectionalLight('#e9f0ff', 0.7); fill.position.set(-6, 4, 5); scene.add(fill);
  const rim = new THREE.DirectionalLight('#fff2dd', 1.2); rim.position.set(-3, 6, -8); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.18 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  return scene;
}

// Caméra qui cadre une boîte (le personnage) avec une marge.
export function frameCam(aspect, target, height, azimuthDeg, { fov = 24, elev = 6, margin = 1.12 } = {}) {
  const cam = new THREE.PerspectiveCamera(fov, aspect, 0.1, 200);
  const dist = (height * margin) / 2 / Math.tan(THREE.MathUtils.degToRad(fov / 2));
  const a = THREE.MathUtils.degToRad(azimuthDeg), e = THREE.MathUtils.degToRad(elev);
  cam.position.set(target.x + Math.sin(a) * Math.cos(e) * dist, target.y + Math.sin(e) * dist, target.z + Math.cos(a) * Math.cos(e) * dist);
  cam.lookAt(target);
  return cam;
}
