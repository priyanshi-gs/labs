import * as THREE from 'three';
import { GLTFLoader } from './GLTFLoader.module.js';

const canvas = document.getElementById('treeModel');
const status = document.getElementById('treeModelStatus');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#eaf4ec');

const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.set(0, 1.1, 5.4);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor('#eaf4ec', 1);

scene.add(new THREE.HemisphereLight(0xffffff, 0x526b4e, 2));
const sun = new THREE.DirectionalLight(0xfff2cc, 2.4);
sun.position.set(-3, 6, 5);
scene.add(sun);
const fill = new THREE.DirectionalLight(0xffffff, 1.1);
fill.position.set(4, 2, -4);
scene.add(fill);

const turntable = new THREE.Group();
scene.add(turntable);
const atomMaterials = {
  carbon: new THREE.MeshStandardMaterial({ color: 0x34404a, roughness: 0.35 }),
  oxygen: new THREE.MeshStandardMaterial({ color: 0xd94b45, roughness: 0.32 }),
  hydrogen: new THREE.MeshStandardMaterial({ color: 0xf7f8f3, roughness: 0.25 }),
  water: new THREE.MeshStandardMaterial({ color: 0x3294d0, roughness: 0.3 }),
  light: new THREE.MeshStandardMaterial({ color: 0xffcf42, emissive: 0x9a6300, emissiveIntensity: 0.65 }),
  bond: new THREE.MeshStandardMaterial({ color: 0x66766b, roughness: 0.5 })
};
const moleculeGeometry = new THREE.SphereGeometry(0.075, 18, 14);
const bondGeometry = new THREE.CylinderGeometry(0.018, 0.018, 1, 8);
const labels = [];
let loaded = false;
let dragging = false;
let lastX = 0;
let lastY = 0;

new GLTFLoader().load('./stylized_tree.glb', (gltf) => {
  const model = gltf.scene;
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const largest = Math.max(size.x, size.y, size.z) || 1;
  model.position.sub(center);
  model.scale.setScalar(2.65 / largest);
  turntable.add(model);
  addPhotosynthesisMolecules(model, size);
  loaded = true;
  status.hidden = true;
}, undefined, (error) => {
  console.error('Could not load stylized_tree.glb:', error);
  status.textContent = 'Could not load the tree model. Open this lesson through the project web server.';
});

function addAtom(group, position, material, radius = 1) {
  const atom = new THREE.Mesh(moleculeGeometry, material);
  atom.position.copy(position);
  atom.scale.setScalar(radius);
  group.add(atom);
  return atom;
}

function addBond(group, a, b, material = atomMaterials.bond) {
  const direction = new THREE.Vector3().subVectors(b, a);
  const bond = new THREE.Mesh(bondGeometry, material);
  bond.position.copy(a).add(b).multiplyScalar(0.5);
  bond.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  bond.scale.y = direction.length();
  group.add(bond);
}

function addLabel(group, text, color = '#19352b') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffffeb';
  ctx.strokeStyle = '#cbded0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(3, 3, 506, 90, 22);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = '700 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 48, 480);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
  sprite.scale.set(0.95, 0.18, 1);
  sprite.renderOrder = 3;
  group.add(sprite);
  labels.push(sprite);
  return sprite;
}

function addArrow(group, start, end, color) {
  const direction = new THREE.Vector3().subVectors(end, start);
  const length = direction.length();
  const line = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, length - 0.06, 8),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.15 })
  );
  line.position.copy(start).add(end).multiplyScalar(0.5);
  line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  group.add(line);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 12), line.material);
  tip.position.copy(end);
  tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  group.add(tip);
}

function addPhotosynthesisMolecules(model, size) {
  const width = size.x * 2.65 / Math.max(size.x, size.y, size.z);
  const height = size.y * 2.65 / Math.max(size.x, size.y, size.z);
  const modelBox = new THREE.Box3().setFromObject(model);
  const frontZ = modelBox.max.z + 0.035;
  const centerX = (modelBox.min.x + modelBox.max.x) * 0.5;
  function treeSurface(x, y) {
    const ray = new THREE.Raycaster(new THREE.Vector3(x, y, modelBox.max.z + 2), new THREE.Vector3(0, 0, -1), 0, 4);
    const hit = ray.intersectObject(model, true)[0];
    return hit ? hit.point.clone().add(new THREE.Vector3(0, 0, 0.035)) : new THREE.Vector3(x, y, frontZ);
  }
  // Keep gas exchange at canopy height and water input close to the trunk base.
  const leafPoint = treeSurface(centerX, modelBox.min.y + height * 0.72);
  const rootPoint = treeSurface(centerX, modelBox.min.y + height * 0.12);

  // Carbon dioxide approaching the leaf: O=C=O.
  const co2 = new THREE.Group();
  const co2C = new THREE.Vector3(0, 0, 0);
  const co2O1 = new THREE.Vector3(-0.14, 0, 0);
  const co2O2 = new THREE.Vector3(0.14, 0, 0);
  addBond(co2, co2C, co2O1);
  addBond(co2, co2C, co2O2);
  addAtom(co2, co2C, atomMaterials.carbon, 1.08);
  addAtom(co2, co2O1, atomMaterials.oxygen);
  addAtom(co2, co2O2, atomMaterials.oxygen);
  co2.position.set(leafPoint.x - width * 0.55, leafPoint.y + 0.08, leafPoint.z + 0.04);
  turntable.add(co2);
  const co2Label = addLabel(co2, 'CO₂ · carbon dioxide', '#226b9c');
  co2Label.position.set(0, -0.2, 0);
  addArrow(turntable, co2.position.clone().add(new THREE.Vector3(0.12, 0.03, 0)), leafPoint, 0x3294d0);

  // Water supplied from the roots: one oxygen and two hydrogen atoms.
  const water = new THREE.Group();
  const wO = new THREE.Vector3(0, 0, 0);
  const wH1 = new THREE.Vector3(-0.12, 0.08, 0);
  const wH2 = new THREE.Vector3(0.12, 0.08, 0);
  addBond(water, wO, wH1);
  addBond(water, wO, wH2);
  addAtom(water, wO, atomMaterials.oxygen, 1.08);
  addAtom(water, wH1, atomMaterials.hydrogen, 0.78);
  addAtom(water, wH2, atomMaterials.hydrogen, 0.78);
  water.position.set(rootPoint.x - width * 0.18, rootPoint.y - 0.2, rootPoint.z + 0.05);
  turntable.add(water);
  const waterLabel = addLabel(water, 'H₂O · water from roots', '#226b9c');
  waterLabel.position.set(0, -0.2, 0);
  addArrow(turntable, rootPoint, leafPoint, 0x3294d0);

  // Light photons arriving at the canopy.
  const light = new THREE.Group();
  for (let i = 0; i < 3; i++) addAtom(light, new THREE.Vector3((i - 1) * 0.13, 0, 0), atomMaterials.light, 0.72);
  light.position.set(centerX - width * 0.08, modelBox.max.y + 0.38, frontZ + 0.05);
  turntable.add(light);
  const lightLabel = addLabel(light, 'Light energy', '#98690b');
  lightLabel.position.set(0, 0.2, 0);
  addArrow(turntable, new THREE.Vector3(light.position.x, modelBox.max.y + 0.12, frontZ), treeSurface(light.position.x, modelBox.max.y - 0.03), 0xe5aa25);

  // Glucose produced in the leaves: a simplified six-membered ring.
  const glucose = new THREE.Group();
  const ring = [];
  const radius = 0.16;
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI / 3 * i;
    ring.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, (i % 2) * 0.035));
  }
  ring.forEach((point, i) => {
    addBond(glucose, point, ring[(i + 1) % ring.length]);
    addAtom(glucose, point, i === 0 ? atomMaterials.oxygen : atomMaterials.carbon, i === 0 ? 0.9 : 0.78);
    const side = point.clone().add(new THREE.Vector3(Math.cos(Math.PI / 3 * i) * 0.11, Math.sin(Math.PI / 3 * i) * 0.11, 0.03));
    addBond(glucose, point, side);
    addAtom(glucose, side, atomMaterials.oxygen, 0.68);
  });
  glucose.position.set(leafPoint.x + width * 0.48, leafPoint.y + 0.04, leafPoint.z + 0.04);
  turntable.add(glucose);
  const glucoseLabel = addLabel(glucose, 'C₆H₁₂O₆ · glucose', '#26734b');
  glucoseLabel.position.set(0.02, -0.24, 0);
  addArrow(turntable, leafPoint, glucose.position.clone().add(new THREE.Vector3(-0.2, 0, 0)), 0x32945a);

  // Oxygen produced in the leaf diffuses out to the air: O₂.
  const oxygen = new THREE.Group();
  addBond(oxygen, new THREE.Vector3(-0.1, 0, 0), new THREE.Vector3(0.1, 0, 0));
  addAtom(oxygen, new THREE.Vector3(-0.1, 0, 0), atomMaterials.oxygen);
  addAtom(oxygen, new THREE.Vector3(0.1, 0, 0), atomMaterials.oxygen);
  oxygen.position.set(leafPoint.x + width * 0.55, leafPoint.y + height * 0.18, leafPoint.z + 0.06);
  turntable.add(oxygen);
  const oxygenLabel = addLabel(oxygen, 'O₂ · oxygen released', '#a83e39');
  oxygenLabel.position.set(0, -0.2, 0);
  addArrow(turntable, leafPoint, oxygen.position.clone().add(new THREE.Vector3(-0.12, 0, 0)), 0xd94b45);
}

function resize() {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  renderer.setSize(rect.width, rect.height, false);
  camera.aspect = rect.width / rect.height;
  camera.updateProjectionMatrix();
}

canvas.addEventListener('pointerdown', (event) => {
  dragging = true;
  lastX = event.clientX;
  lastY = event.clientY;
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  turntable.rotation.y += (event.clientX - lastX) * 0.008;
  turntable.rotation.x = Math.max(-0.45, Math.min(0.45,
    turntable.rotation.x + (event.clientY - lastY) * 0.005));
  lastX = event.clientX;
  lastY = event.clientY;
});
canvas.addEventListener('pointerup', () => { dragging = false; });
canvas.addEventListener('pointercancel', () => { dragging = false; });
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  camera.position.z = Math.max(2.7, Math.min(8, camera.position.z + event.deltaY * 0.004));
}, { passive: false });

new ResizeObserver(resize).observe(canvas);
window.addEventListener('resize', resize);
resize();

function render() {
  if (loaded && !dragging) turntable.rotation.y += 0.002;
  renderer.render(scene, camera);
  requestAnimationFrame(render);
}
render();
