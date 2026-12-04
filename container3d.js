import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

(function () {
  const section = document.getElementById('industries');
  const stage = document.getElementById('container3dStage');
  const canvas = document.getElementById('container3dCanvas');
  const statusEl = document.getElementById('container3dStatus');

  if (!section || !stage || !canvas) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile =
    window.matchMedia('(max-width: 720px)').matches ||
    window.matchMedia('(pointer: coarse)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: !isMobile,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    if (statusEl) statusEl.textContent = '3D view unavailable on this browser';
    return;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = !isMobile;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();

  // Studio environment reflections for metallic steel & painted corrugations
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.68;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
  camera.position.set(0, -0.05, 7.35);

  // Balanced 3-point studio lighting
  const hemi = new THREE.HemisphereLight(0xf6fbff, 0x162421, 0.72);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
  keyLight.position.set(4.5, 6.2, 6.8);
  if (!isMobile) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(512, 512);
    keyLight.shadow.bias = -0.0005;
  }
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xd9f2ef, 0.58);
  fillLight.position.set(-5.5, 1.5, 4.2);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xfff4ea, 0.55);
  rimLight.position.set(1.5, 4.0, -5.5);
  scene.add(rimLight);

  const pivot = new THREE.Group();
  scene.add(pivot);

  // Subtle shadow-catching plane underneath floating container
  if (!isMobile) {
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 8),
      new THREE.ShadowMaterial({ opacity: 0.09 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.48;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);
  }

  // Rotation & interaction state (doors on left-front, corrugated side on right-front)
  const BASE_YAW = -2.56;
  const BASE_PITCH = 0.11;

  let dragYaw = 0;
  let dragPitch = 0;
  let hoverYaw = 0;
  let hoverPitch = 0;
  let scrollYaw = 0;

  let curYaw = BASE_YAW;
  let curPitch = BASE_PITCH;
  let curFloatY = 0;

  let isDragging = false;
  let lastPtrX = 0;
  let lastPtrY = 0;
  let isVisible = false;
  let modelLoaded = false;
  let needsRender = true;
  let rafId = null;
  let startTime = performance.now();

  function resizeRenderer() {
    const rect = stage.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Slightly zoom out on narrow mobile viewports so full container stays framed
    camera.position.z = w < 420 ? 8.6 : 7.35;
    camera.updateProjectionMatrix();
    needsRender = true;
  }

  resizeRenderer();

  // Load optimized GLB 3D container model
  const loader = new GLTFLoader();
  loader.load(
    'assets/shipping-container.glb',
    (gltf) => {
      const model = gltf.scene;
      model.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = !isMobile;
          obj.receiveShadow = !isMobile;
        }
      });
      pivot.add(model);
      modelLoaded = true;
      if (statusEl) statusEl.classList.add('is-hidden');
      needsRender = true;
      ensureLoop();
    },
    undefined,
    () => {
      if (statusEl) statusEl.textContent = '3D model could not be loaded';
    }
  );

  // 1. Desktop cursor movement -> smooth Y/X tilt
  section.addEventListener(
    'pointermove',
    (e) => {
      if (isDragging || e.pointerType === 'touch') return;
      const rect = section.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
      hoverYaw = Math.max(-1, Math.min(1, nx)) * 0.48;
      hoverPitch = Math.max(-1, Math.min(1, ny)) * 0.18;
      needsRender = true;
      ensureLoop();
    },
    { passive: true }
  );

  section.addEventListener(
    'pointerleave',
    () => {
      hoverYaw = 0;
      hoverPitch = 0;
      needsRender = true;
      ensureLoop();
    },
    { passive: true }
  );

  // 2. Click-and-drag / Touch-drag manual rotation
  canvas.addEventListener('pointerdown', (e) => {
    isDragging = true;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
    canvas.classList.add('is-dragging');
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}
    needsRender = true;
    ensureLoop();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPtrX;
    const dy = e.clientY - lastPtrY;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;

    dragYaw += dx * 0.0085;
    dragPitch = Math.max(-0.75, Math.min(0.75, dragPitch + dy * 0.006));
    needsRender = true;
    ensureLoop();
  });

  function stopDrag(e) {
    if (!isDragging) return;
    isDragging = false;
    canvas.classList.remove('is-dragging');
    try {
      if (e && e.pointerId !== undefined) canvas.releasePointerCapture(e.pointerId);
    } catch (_) {}
  }

  canvas.addEventListener('pointerup', stopDrag);
  canvas.addEventListener('pointercancel', stopDrag);

  // 3. Controlled scroll rotation without interfering with normal scrolling
  let scrollTick = false;
  function updateScrollRotation() {
    scrollTick = false;
    if (!isVisible) return;
    const vh = window.innerHeight || 800;
    const rect = section.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height)));
    scrollYaw = (p - 0.5) * 0.45;
    needsRender = true;
    ensureLoop();
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!scrollTick) {
        scrollTick = true;
        window.requestAnimationFrame(updateScrollRotation);
      }
    },
    { passive: true }
  );

  window.addEventListener('resize', () => {
    resizeRenderer();
    ensureLoop();
  });

  // 4. Render loop — pauses automatically when off-screen or reduced-motion idle
  function tick(now) {
    if (!isVisible || document.hidden || !modelLoaded) {
      rafId = null;
      return;
    }

    const targetYaw = BASE_YAW + dragYaw + hoverYaw + scrollYaw;
    const targetPitch = Math.max(-0.85, Math.min(0.85, BASE_PITCH + dragPitch + hoverPitch));

    const ease = isDragging ? 0.22 : 0.085;
    curYaw += (targetYaw - curYaw) * ease;
    curPitch += (targetPitch - curPitch) * ease;

    const elapsed = (now - startTime) * 0.001;
    const floatTarget = prefersReduced ? 0 : Math.sin(elapsed * 1.35) * 0.045;
    curFloatY += (floatTarget - curFloatY) * 0.12;

    pivot.rotation.y = curYaw;
    pivot.rotation.x = curPitch;
    pivot.position.y = curFloatY;

    renderer.render(scene, camera);

    const settled =
      prefersReduced &&
      !isDragging &&
      Math.abs(targetYaw - curYaw) < 0.0005 &&
      Math.abs(targetPitch - curPitch) < 0.0005;

    if (settled && !needsRender) {
      rafId = null;
      return;
    }
    needsRender = false;
    rafId = window.requestAnimationFrame(tick);
  }

  function ensureLoop() {
    if (!rafId && isVisible && modelLoaded && !document.hidden) {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  // Only render while visible in viewport
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isVisible = entry.isIntersecting;
          if (isVisible) {
            updateScrollRotation();
            ensureLoop();
          } else if (rafId) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
          }
        });
      },
      { threshold: 0.02 }
    );
    obs.observe(section);
  } else {
    isVisible = true;
    ensureLoop();
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && isVisible) ensureLoop();
  });
})();
