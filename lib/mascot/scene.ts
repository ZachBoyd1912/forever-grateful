import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createMascot } from './create-mascot';
import { shouldAnimate } from './motion-policy.mjs';

export type MascotScene = {
  setPlaying: (playing: boolean, reducedMotion: boolean) => void;
  reset: () => void;
  exportModel: () => Promise<ArrayBuffer>;
  dispose: () => void;
};

/** Imperative scene boundary: React never rerenders on animation frames. */
export function createScene(host: HTMLDivElement, onError: () => void): MascotScene {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Rotatable cream vinyl mascot. Drag or use arrow keys to rotate; Home resets the view.');
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-3, 3, 3, -3, .1, 100);
  camera.position.set(0, 0, 12);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = false;
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.rotateSpeed = .55;
  controls.minPolarAngle = Math.PI * .18;
  controls.maxPolarAngle = Math.PI * .82;
  controls.target.set(0, 0, 0);
  controls.saveState();

  const mascot = createMascot();
  scene.add(mascot.group);
  scene.add(new THREE.HemisphereLight('#fff4de', '#446a53', 1.4));
  const key = new THREE.DirectionalLight('#fff4e4', 3);
  key.position.set(-3, 5, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -4;
  key.shadow.camera.right = 4;
  key.shadow.camera.top = 4;
  key.shadow.camera.bottom = -4;
  key.shadow.normalBias = .025;
  key.shadow.bias = -.0002;
  scene.add(key);
  const fill = new THREE.DirectionalLight('#c9dbd7', 1);
  fill.position.set(5, 1, 3);
  scene.add(fill);
  const rim = new THREE.DirectionalLight('#f8e9c9', 2.2);
  rim.position.set(1, 4, -4);
  scene.add(rim);

  let playing = false;
  let reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let inViewport = true;
  let disposed = false;
  let frame = 0;
  let previous = 0;
  let elapsed = 0;
  const active = () => shouldAnimate({ playing, reducedMotion, documentVisible: !document.hidden, inViewport });
  const render = () => { if (!disposed && !document.hidden && inViewport) renderer.render(scene, camera); };
  const tick = (now: number) => {
    frame = 0;
    if (disposed || !active()) { previous = 0; return; }
    if (previous) elapsed += Math.min((now - previous) / 1000, .05);
    previous = now;
    mascot.animate(elapsed);
    mascot.group.position.y = Math.sin(elapsed * .85) * .065;
    mascot.group.rotation.z = Math.sin(elapsed * .52) * .022;
    render();
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
    render();
    if (active()) frame = requestAnimationFrame(tick);
  };
  const resize = () => {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    const aspect = width / height;
    const halfHeight = Math.max(2.8, 2.65 / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    render();
  };
  const reset = () => {
    controls.reset();
    elapsed = 0;
    mascot.animate(0);
    mascot.group.position.y = 0;
    mascot.group.rotation.z = 0;
    render();
  };
  const keydown = (event: KeyboardEvent) => {
    if (event.key === 'Home') { event.preventDefault(); reset(); return; }
    const movement: Record<string, [number, number]> = {
      ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12],
    };
    const delta = movement[event.key];
    if (!delta) return;
    event.preventDefault();
    const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    spherical.theta += delta[0];
    spherical.phi = THREE.MathUtils.clamp(spherical.phi + delta[1], controls.minPolarAngle, controls.maxPolarAngle);
    camera.position.setFromSpherical(spherical).add(controls.target);
    camera.lookAt(controls.target);
    controls.update();
    render();
  };
  const contextLost = (event: Event) => {
    event.preventDefault();
    playing = false;
    sync();
    onError();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  const intersectionObserver = new IntersectionObserver(([entry]) => { inViewport = entry.isIntersecting; sync(); });
  intersectionObserver.observe(host);
  controls.addEventListener('change', render);
  canvas.addEventListener('keydown', keydown);
  canvas.addEventListener('webglcontextlost', contextLost);
  document.addEventListener('visibilitychange', sync);
  resize();
  mascot.animate(0);
  render();

  return {
    setPlaying(next, reduce) {
      playing = next;
      reducedMotion = reduce;
      if (reduce) {
        elapsed = 0;
        mascot.animate(0);
        mascot.group.position.y = 0;
        mascot.group.rotation.z = 0;
      }
      sync();
    },
    reset,
    async exportModel() {
      const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
      const model = mascot.group.clone(true);
      model.position.set(0, 0, 0);
      model.rotation.set(0, 0, 0);
      const idle = new THREE.AnimationClip('Gentle float', 4, [
        new THREE.VectorKeyframeTrack(`${model.name}.position`, [0, 1, 2, 3, 4], [0, 0, 0, 0, .065, 0, 0, 0, 0, 0, -.065, 0, 0, 0, 0]),
      ]);
      const result = await new GLTFExporter().parseAsync(model, { binary: true, animations: [idle], trs: true });
      if (!(result instanceof ArrayBuffer)) throw new Error('Expected binary GLB output');
      return result;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', sync);
      canvas.removeEventListener('keydown', keydown);
      canvas.removeEventListener('webglcontextlost', contextLost);
      controls.removeEventListener('change', render);
      controls.dispose();
      mascot.dispose();
      scene.clear();
      renderer.dispose();
      canvas.remove();
    },
  };
}
