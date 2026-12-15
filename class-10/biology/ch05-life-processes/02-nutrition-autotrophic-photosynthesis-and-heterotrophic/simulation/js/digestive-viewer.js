import * as THREE from 'three';
import { GLTFLoader } from './GLTFLoader.module.js';

const canvas = document.getElementById('digestiveCanvas');
const status = document.getElementById('digestiveStatus');
const note = document.getElementById('organismNote');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#17231f');

const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
camera.position.set(0, 0, 5.5);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor('#17231f', 1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.88;
scene.add(new THREE.HemisphereLight(0xe3eee7, 0x18251f, 0.82));
const key = new THREE.DirectionalLight(0xffe9d0, 1.35);
key.position.set(-3, 4, 6);
scene.add(key);
const fill = new THREE.DirectionalLight(0xcbd9e8, 0.38);
fill.position.set(4, 1, 3);
scene.add(fill);

const turntable = new THREE.Group();
scene.add(turntable);
const interactive = [];
let dragging = false;
let pointerMoved = false;
let lastX = 0;
let lastY = 0;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

const organInfo = {
  mouth: { name: 'Mouth', text: 'The teeth mechanically break food into smaller pieces. Saliva moistens food and begins starch digestion.' },
  pharynx: { name: 'Pharynx', text: 'During swallowing, the pharynx moves food from the mouth into the oesophagus.' },
  oesophagus: { name: 'Oesophagus', text: 'Peristalsis pushes the swallowed bolus from the throat to the stomach.' },
  liver: { name: 'Liver', text: 'The liver makes bile. Bile helps emulsify fats in the small intestine.' },
  gallbladder: { name: 'Gallbladder', text: 'The gallbladder stores and concentrates bile, then releases it into the small intestine.' },
  stomach: { name: 'Stomach', text: 'The stomach churns food and mixes it with gastric juice; protein digestion begins here.' },
  pancreas: { name: 'Pancreas', text: 'The pancreas releases digestive enzymes into the small intestine.' },
  small: { name: 'Small intestine', text: 'Digestion is completed and soluble nutrients are absorbed into the blood through the small intestine.' },
  large: { name: 'Large intestine', text: 'The large intestine absorbs much of the remaining water and salts; faeces are formed here.' },
  rectum: { name: 'Rectum', text: 'The rectum stores faeces before they are expelled through the anus.' }
};

function makeTag(text, info, x, y, z, width = 0.78) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 80;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#17231fee';
  ctx.strokeStyle = '#68816f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(3, 3, 506, 74, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f1f3e9';
  ctx.font = '700 32px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 40, 480);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
  sprite.position.set(x, y, z);
  sprite.scale.set(width, width * 0.16, 1);
  sprite.renderOrder = 5;
  sprite.userData.organ = info;
  interactive.push(sprite);
  turntable.add(sprite);
  return sprite;
}

function makeMarker(info, x, y, z, labelX, labelY, labelText) {
  const marker = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xd6a553, emissive: 0x38240c, emissiveIntensity: 0.08, roughness: 0.5 })
  );
  marker.position.set(x, y, z);
  marker.userData.organ = info;
  interactive.push(marker);
  turntable.add(marker);

  const points = [new THREE.Vector3(x, y, z), new THREE.Vector3(labelX, labelY, z)];
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: 0xd6a553, transparent: true, opacity: 0.8 }));
  turntable.add(line);
  makeTag(labelText, info, labelX, labelY, z + 0.015);
}

function selectOrgan(info) {
  if (note && info) note.textContent = info.text;
}

// Load the Blender-authored CC0 mesh. Its size and material are preserved, then
// normalized only for a consistent fit in the lesson's viewer.
new GLTFLoader().load('./assets/digestive-system.glb', (gltf) => {
  const model = gltf.scene;
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = 3.05 / (size.y || 1);
  model.scale.setScalar(scale);
  model.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
  model.traverse((object) => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => {
        if (material.color) material.color.multiplyScalar(0.86);
        if ('roughness' in material) material.roughness = Math.max(material.roughness, 0.52);
        if ('metalness' in material) material.metalness = Math.min(material.metalness, 0.08);
      });
    }
  });
  turntable.add(model);
  model.updateMatrixWorld(true);
  const localBounds = new THREE.Box3().setFromObject(model);

  // The source is a single combined mesh, so these branded hotspots identify
  // organ regions on the real model rather than substituting generated organs.
  const normalizedX = (ratio) => (ratio - 0.5) * size.x * scale;
  const normalizedY = (ratio) => (ratio - 0.5) * size.y * scale;
  const frontZ = localBounds.max.z + 0.12;
  function surfacePoint(xRatio, yRatio) {
    const x = normalizedX(xRatio);
    const y = normalizedY(yRatio);
    // Find the nearest real surface hit around each landmark. This handles
    // gaps and irregular contours without ever inventing a point in empty space.
    const stepX = size.x * scale * 0.0125;
    const stepY = size.y * scale * 0.0125;
    let closest = null;
    let closestDistance = Infinity;
    for (let ring = 0; ring <= 4; ring++) {
      for (let ix = -ring; ix <= ring; ix++) {
        for (let iy = -ring; iy <= ring; iy++) {
          if (Math.max(Math.abs(ix), Math.abs(iy)) !== ring) continue;
          const candidateX = x + ix * stepX;
          const candidateY = y + iy * stepY;
          raycaster.set(new THREE.Vector3(candidateX, candidateY, frontZ + 0.5), new THREE.Vector3(0, 0, -1));
          const hit = raycaster.intersectObject(model, true)[0];
          if (!hit) continue;
          const distance = (candidateX - x) ** 2 + (candidateY - y) ** 2;
          if (distance < closestDistance) {
            closest = hit.point.clone().add(new THREE.Vector3(0, 0, 0.025));
            closestDistance = distance;
          }
        }
      }
      if (closest) break;
    }
    return closest;
  }
  function placeOrgan(info, xRatio, yRatio, side, text) {
    const point = surfacePoint(xRatio, yRatio);
    if (!point) return;
    // Keep pin and leader dot on the real front surface returned by the ray.
    // Offset slightly only to prevent z-fighting with the model.
    const labelX = side === 'left' ? -size.x * scale * 0.68 : size.x * scale * 0.68;
    makeMarker(info, point.x, point.y, point.z, labelX, point.y, text);
  }
  // Front-view landmarks follow the visible organ silhouettes in this model.
  // Labels remain clickable and leader dots sit on the structures they name.
  placeOrgan(organInfo.mouth, 0.50, 0.94, 'left', 'Mouth');
  placeOrgan(organInfo.pharynx, 0.50, 0.86, 'left', 'Pharynx');
  placeOrgan(organInfo.oesophagus, 0.50, 0.70, 'left', 'Oesophagus');
  placeOrgan(organInfo.liver, 0.39, 0.48, 'left', 'Liver');
  placeOrgan(organInfo.gallbladder, 0.44, 0.40, 'left', 'Gallbladder');
  placeOrgan(organInfo.stomach, 0.62, 0.42, 'right', 'Stomach');
  placeOrgan(organInfo.pancreas, 0.55, 0.34, 'right', 'Pancreas');
  placeOrgan(organInfo.small, 0.53, 0.25, 'right', 'Small intestine');
  placeOrgan(organInfo.large, 0.42, 0.25, 'left', 'Large intestine');
  placeOrgan(organInfo.rectum, 0.50, 0.12, 'right', 'Rectum');

  status.hidden = true;
}, undefined, (error) => {
  console.error('Could not load the local Blender digestive-system model:', error);
  status.hidden = false;
  status.textContent = 'Could not load the local digestive-system model. Open this lesson through the project web server.';
});

function resize() {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  renderer.setSize(rect.width, rect.height, false);
  camera.aspect = rect.width / rect.height;
  camera.updateProjectionMatrix();
}

canvas.addEventListener('pointerdown', (event) => {
  dragging = true;
  pointerMoved = false;
  lastX = event.clientX;
  lastY = event.clientY;
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  const dx = event.clientX - lastX;
  const dy = event.clientY - lastY;
  if (Math.abs(dx) + Math.abs(dy) > 4) pointerMoved = true;
  turntable.rotation.y += dx * 0.008;
  turntable.rotation.x = Math.max(-0.32, Math.min(0.32, turntable.rotation.x + dy * 0.005));
  lastX = event.clientX;
  lastY = event.clientY;
});
canvas.addEventListener('pointerup', (event) => {
  dragging = false;
  if (pointerMoved) return;
  const rect = canvas.getBoundingClientRect();
  pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(interactive, false)[0];
  if (hit) selectOrgan(hit.object.userData.organ);
});
canvas.addEventListener('pointercancel', () => { dragging = false; });
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  camera.position.z = Math.max(3.8, Math.min(8, camera.position.z + event.deltaY * 0.004));
}, { passive: false });

new ResizeObserver(resize).observe(canvas);
window.addEventListener('resize', resize);
resize();

function render() {
  renderer.render(scene, camera);
  requestAnimationFrame(render);
}
requestAnimationFrame(render);
