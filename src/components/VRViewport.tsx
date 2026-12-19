import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  LanguageMode,
  TOUR_CHAPTERS,
  TOUR_IMAGES,
  TourChapter,
  TourHotspot,
} from '../data/tourScript';

interface VRViewportProps {
  currentTime: number;
  isPlaying: boolean;
  isStereoVR: boolean;
  language: LanguageMode;
  activeHotspot: TourHotspot | null;
  onSelectHotspot: (hotspot: TourHotspot) => void;
  onWalkDelta: (deltaSec: number) => void;
  onUserInteract?: () => void;
}

const _projVec = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _lookDir = new THREE.Vector3();
const _rightVec = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _bgColor = new THREE.Color();
const _fogColor = new THREE.Color();
const _colorTerraces = new THREE.Color(0x1f2b2a);
const _colorVillage = new THREE.Color(0x1d2521);
const _colorPortal = new THREE.Color(0x121d20);
const _colorCavern = new THREE.Color(0x0c0a09);
const _colorOverlook = new THREE.Color(0x1b2029);

function createMirroredPanoramaTexture(
  img: HTMLImageElement,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const w = Math.min(img.naturalWidth || 1280, 1600);
  const h = Math.min(img.naturalHeight || 720, 900);
  const canvas = document.createElement('canvas');
  canvas.width = w * 2;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Seamless 360 horizontal wrap: [image | mirrored image]
    ctx.drawImage(img, 0, 0, w, h);
    ctx.save();
    ctx.translate(w * 2, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0, w, h);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createSoftMoteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      1,
      size / 2,
      size / 2,
      size / 2,
    );
    grad.addColorStop(0, 'rgba(255, 248, 232, 0.78)');
    grad.addColorStop(0.45, 'rgba(255, 248, 232, 0.22)');
    grad.addColorStop(1, 'rgba(255, 248, 232, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const VRViewport: React.FC<VRViewportProps> = ({
  currentTime,
  isPlaying,
  isStereoVR,
  language,
  activeHotspot,
  onSelectHotspot,
  onWalkDelta,
  onUserInteract,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pinRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const timeRef = useRef(currentTime);
  const playingRef = useRef(isPlaying);
  const stereoRef = useRef(isStereoVR);
  const walkDeltaRef = useRef(onWalkDelta);
  const activeHotspotRef = useRef(activeHotspot);

  const [contextLost, setContextLost] = useState(false);
  const [texturesReady, setTexturesReady] = useState(false);
  const [lookHintVisible, setLookHintVisible] = useState(true);

  useEffect(() => {
    timeRef.current = currentTime;
  }, [currentTime]);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    stereoRef.current = isStereoVR;
  }, [isStereoVR]);

  useEffect(() => {
    walkDeltaRef.current = onWalkDelta;
  }, [onWalkDelta]);

  useEffect(() => {
    activeHotspotRef.current = activeHotspot;
  }, [activeHotspot]);

  const currentChapter: TourChapter =
    TOUR_CHAPTERS.find(
      (c) => currentTime >= c.startSec && currentTime < c.endSec,
    ) || TOUR_CHAPTERS[TOUR_CHAPTERS.length - 1];

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090d13);
    scene.fog = new THREE.FogExp2(0x1f2b2a, 0.008);

    const camera = new THREE.PerspectiveCamera(68, width / height, 0.1, 260);
    const stereoLeftCam = new THREE.PerspectiveCamera(68, (width * 0.5) / height, 0.1, 260);
    const stereoRightCam = new THREE.PerspectiveCamera(68, (width * 0.5) / height, 0.1, 260);

    // 5 Photorealistic 360 Panoramic Spheres (Pure documentary imagery, ZERO fake low-poly buildings/trees)
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const domeGeo = new THREE.SphereGeometry(95, 64, 40);
    domeGeo.scale(-1, 1, 1);

    const createDomeMat = (opacity: number) =>
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity,
        depthWrite: false,
        fog: false,
      });

    const domeMatTerraces = createDomeMat(1);
    const domeMatVillage = createDomeMat(0);
    const domeMatPortal = createDomeMat(0);
    const domeMatCavern = createDomeMat(0);
    const domeMatOverlook = createDomeMat(0);

    const domeTerraces = new THREE.Mesh(domeGeo, domeMatTerraces);
    const domeVillage = new THREE.Mesh(domeGeo, domeMatVillage);
    const domePortal = new THREE.Mesh(domeGeo, domeMatPortal);
    const domeCavern = new THREE.Mesh(domeGeo, domeMatCavern);
    const domeOverlook = new THREE.Mesh(domeGeo, domeMatOverlook);

    domeTerraces.renderOrder = 1;
    domeVillage.renderOrder = 2;
    domePortal.renderOrder = 3;
    domeCavern.renderOrder = 4;
    domeOverlook.renderOrder = 5;

    const domeGroup = new THREE.Group();
    domeGroup.add(
      domeTerraces,
      domeVillage,
      domePortal,
      domeCavern,
      domeOverlook,
    );
    scene.add(domeGroup);

    const loadedTextures: THREE.Texture[] = [];
    const textureEntries: Array<{ url: string; mat: THREE.MeshBasicMaterial }> = [
      { url: TOUR_IMAGES.terraces, mat: domeMatTerraces },
      { url: TOUR_IMAGES.village, mat: domeMatVillage },
      { url: TOUR_IMAGES.portal, mat: domeMatPortal },
      { url: TOUR_IMAGES.cavern, mat: domeMatCavern },
      { url: TOUR_IMAGES.overlook, mat: domeMatOverlook },
    ];

    let loadedCount = 0;
    let disposed = false;
    textureEntries.forEach(({ url, mat }) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (disposed) return;
        const tex = createMirroredPanoramaTexture(img, maxAniso);
        loadedTextures.push(tex);
        mat.map = tex;
        mat.needsUpdate = true;
        loadedCount += 1;
        if (loadedCount === textureEntries.length) {
          setTexturesReady(true);
        }
      };
      img.src = url;
    });

    // Subtle 3D Spatial Depth Corridor: Soft Atmospheric Mist/Mineral Motes along Z (-150m to +10m)
    // These fly past the camera when walking forward (W/Scroll) or auto-touring, providing real spatial motion parallax.
    const moteTex = createSoftMoteTexture();
    const moteCount = 320;
    const motePositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 3.5 + Math.random() * 14;
      motePositions[i * 3] = Math.cos(angle) * radius;
      motePositions[i * 3 + 1] = -2.5 + Math.random() * 8.5;
      motePositions[i * 3 + 2] = 6 - Math.random() * 165;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xf4ead8,
      size: 0.45,
      map: moteTex,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    const moteField = new THREE.Points(moteGeo, moteMat);
    scene.add(moteField);

    // Subtle Water Ripple Rings for the 26-36s Surface-to-Cavern Portal Transition
    const transitionGroup = new THREE.Group();
    scene.add(transitionGroup);
    const rippleRings: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const ringGeo = new THREE.RingGeometry(0.8, 0.86, 56);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x9fc9cf,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      transitionGroup.add(ring);
      rippleRings.push(ring);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Interactive 360 Look-Around + Walk-Forward/Back Keyboard & Wheel Glide
    let targetYaw = 0;
    let targetPitch = 0;
    let currentYaw = 0;
    let currentPitch = 0;
    let targetFov = 68;
    let currentFov = 68;
    let isDragging = false;
    let pointerStartX = 0;
    let pointerStartY = 0;

    const heldKeys: Record<string, boolean> = {};

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      pointerStartX = e.clientX;
      pointerStartY = e.clientY;
      setLookHintVisible(false);
      onUserInteract?.();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - pointerStartX;
      const dy = e.clientY - pointerStartY;
      pointerStartX = e.clientX;
      pointerStartY = e.clientY;
      targetYaw -= dx * 0.0042;
      targetPitch = THREE.MathUtils.clamp(
        targetPitch - dy * 0.0034,
        -0.55,
        0.55,
      );
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    // Scroll forward/back glides along the VR spatial path!
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (activeHotspotRef.current) return;
      setLookHintVisible(false);
      onUserInteract?.();
      // Scroll up/forward moves forward (+sec), scroll down moves backward (-sec)
      const deltaSec = -e.deltaY * 0.012;
      walkDeltaRef.current(deltaSec);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      heldKeys[e.code] = true;
      if (
        e.code === 'KeyW' ||
        e.code === 'KeyS' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown'
      ) {
        setLookHintVisible(false);
        onUserInteract?.();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      heldKeys[e.code] = false;
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function updateSceneForTimeline(t: number, elapsed: number) {
      // Station crossfade weights across the 60s corridor
      const wTerraces = t < 9.5 ? 1 : t < 13 ? 1 - (t - 9.5) / 3.5 : 0;
      const wVillage =
        t < 9.5
          ? 0
          : t < 13
            ? (t - 9.5) / 3.5
            : t < 24
              ? 1
              : t < 28
                ? 1 - (t - 24) / 4
                : 0;
      const wPortal =
        t < 24
          ? 0
          : t < 28
            ? (t - 24) / 4
            : t < 34.5
              ? 1
              : t < 38
                ? 1 - (t - 34.5) / 3.5
                : 0;
      const wCavern =
        t < 34.5
          ? 0
          : t < 38
            ? (t - 34.5) / 3.5
            : t < 46.5
              ? 1
              : t < 50.5
                ? 1 - (t - 46.5) / 4
                : 0;
      const wOverlook =
        t < 46.5 ? 0 : Math.min(1, (t - 46.5) / 4);

      domeMatTerraces.opacity = wTerraces;
      domeMatVillage.opacity = wVillage;
      domeMatPortal.opacity = wPortal;
      domeMatCavern.opacity = wCavern;
      domeMatOverlook.opacity = wOverlook;

      domeTerraces.visible = wTerraces > 0.01;
      domeVillage.visible = wVillage > 0.01;
      domePortal.visible = wPortal > 0.01;
      domeCavern.visible = wCavern > 0.01;
      domeOverlook.visible = wOverlook > 0.01;

      // Optical forward-walk push-in per station (smoothly zooms in as you walk forward through each vista)
      let localProgress = 0;
      if (t < 12) localProgress = t / 12;
      else if (t < 26) localProgress = (t - 12) / 14;
      else if (t < 36) localProgress = (t - 26) / 10;
      else if (t < 48) localProgress = (t - 36) / 12;
      else localProgress = (t - 48) / 12;

      targetFov = 70 - localProgress * 14;

      // Physical 3D forward travel along the spatial corridor
      const walkZ = -t * 2.4;
      const stepBob =
        t >= 12 && t < 26 && playingRef.current
          ? Math.sin(t * 5.2) * 0.045
          : 0;
      _camPos.set(Math.sin(t * 0.18) * 0.35, 1.2 + stepBob, walkZ);
      camera.position.copy(_camPos);

      // Center panoramic domes around camera while gently tracking look-around
      domeGroup.position.copy(_camPos);
      // Subtle horizon drift so the panorama feels alive
      domeGroup.rotation.y = elapsed * 0.004;

      // Apply first-person yaw & pitch look-around
      camera.rotation.order = 'YXZ';
      camera.rotation.y = currentYaw;
      camera.rotation.x = currentPitch;
      camera.fov = currentFov;
      camera.updateProjectionMatrix();

      // Water ripple rings during portal transition (26-36s)
      const wTransition =
        t >= 25.5 && t <= 36.5 ? Math.sin(((t - 25.5) / 11) * Math.PI) : 0;
      transitionGroup.visible = wTransition > 0.02;
      transitionGroup.position.set(_camPos.x, _camPos.y - 1.6, _camPos.z - 6.5);
      rippleRings.forEach((ring, i) => {
        const phase = (elapsed * 0.55 + i * 0.25) % 1;
        ring.scale.setScalar(0.5 + phase * 4.2);
        const mat = ring.material as THREE.MeshBasicMaterial;
        mat.opacity = wTransition * (1 - phase) * 0.52;
      });

      // Tint atmospheric motes & fog smoothly across surface vs cavern
      if (t < 12) _bgColor.copy(_colorTerraces);
      else if (t < 26)
        _bgColor.copy(_colorTerraces).lerp(_colorVillage, (t - 12) / 14);
      else if (t < 36)
        _bgColor.copy(_colorVillage).lerp(_colorPortal, (t - 26) / 10);
      else if (t < 48)
        _bgColor.copy(_colorPortal).lerp(_colorCavern, Math.min(1, (t - 36) / 4));
      else
        _bgColor.copy(_colorCavern).lerp(_colorOverlook, Math.min(1, (t - 48) / 5));

      _fogColor.copy(_bgColor);
      (scene.background as THREE.Color).copy(_bgColor);
      (scene.fog as THREE.FogExp2).color.copy(_fogColor);
      moteMat.opacity = 0.22 + wCavern * 0.22;
    }

    function updateHotspotPins() {
      const w = container?.clientWidth || window.innerWidth;
      const h = container?.clientHeight || window.innerHeight;
      const t = timeRef.current;

      TOUR_CHAPTERS.forEach((chapter) => {
        const btn = pinRefs.current[chapter.hotspot.id];
        if (!btn) return;

        const isActiveWindow = t >= chapter.startSec && t < chapter.endSec;
        const isLast =
          chapter.index === TOUR_CHAPTERS.length && t >= chapter.startSec;

        if (!isActiveWindow && !isLast) {
          btn.style.opacity = '0';
          btn.style.pointerEvents = 'none';
          return;
        }

        const [ax, ay, az] = chapter.hotspot.worldAnchor;
        // Anchor relative to camera's current corridor Z so hotspot stays anchored in the vista
        _projVec.set(ax, ay + 1.2, camera.position.z + az);
        _projVec.project(camera);

        if (_projVec.z > 1) {
          btn.style.opacity = '0';
          btn.style.pointerEvents = 'none';
          return;
        }

        const screenX = THREE.MathUtils.clamp(
          (_projVec.x * 0.5 + 0.5) * w,
          100,
          w - 100,
        );
        const screenY = THREE.MathUtils.clamp(
          (-_projVec.y * 0.5 + 0.5) * h,
          120,
          h - 180,
        );

        btn.style.transform = `translate3d(${screenX}px, ${screenY}px, 0) translate(-50%, -50%)`;
        btn.style.opacity = '1';
        btn.style.pointerEvents = 'auto';
      });
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // Handle continuous keyboard walking & panning (W/S/A/D or Arrow keys)
      if (!activeHotspotRef.current) {
        if (heldKeys['KeyW'] || heldKeys['ArrowUp']) {
          walkDeltaRef.current(delta * 4.5);
        }
        if (heldKeys['KeyS'] || heldKeys['ArrowDown']) {
          walkDeltaRef.current(-delta * 4.5);
        }
        if (heldKeys['KeyA'] || heldKeys['ArrowLeft']) {
          targetYaw += delta * 1.15;
        }
        if (heldKeys['KeyD'] || heldKeys['ArrowRight']) {
          targetYaw -= delta * 1.15;
        }
      }

      currentYaw = THREE.MathUtils.damp(currentYaw, targetYaw, 6, delta);
      currentPitch = THREE.MathUtils.damp(currentPitch, targetPitch, 6, delta);
      currentFov = THREE.MathUtils.damp(currentFov, targetFov, 4.5, delta);

      updateSceneForTimeline(timeRef.current, elapsed);
      updateHotspotPins();

      const w = container?.clientWidth || window.innerWidth;
      const h = container?.clientHeight || window.innerHeight;

      if (stereoRef.current) {
        renderer.setScissorTest(true);
        const halfW = Math.floor(w / 2);
        const ipdHalf = 0.045;

        _lookDir.set(0, 0, -1).applyQuaternion(camera.quaternion);
        _rightVec.crossVectors(_lookDir, _upVec).normalize();

        stereoLeftCam.fov = camera.fov;
        stereoLeftCam.aspect = halfW / h;
        stereoLeftCam.updateProjectionMatrix();
        stereoLeftCam.position.copy(camera.position).addScaledVector(_rightVec, -ipdHalf);
        stereoLeftCam.quaternion.copy(camera.quaternion);

        renderer.setViewport(0, 0, halfW, h);
        renderer.setScissor(0, 0, halfW, h);
        renderer.render(scene, stereoLeftCam);

        stereoRightCam.fov = camera.fov;
        stereoRightCam.aspect = halfW / h;
        stereoRightCam.updateProjectionMatrix();
        stereoRightCam.position.copy(camera.position).addScaledVector(_rightVec, ipdHalf);
        stereoRightCam.quaternion.copy(camera.quaternion);

        renderer.setViewport(halfW, 0, w - halfW, h);
        renderer.setScissor(halfW, 0, w - halfW, h);
        renderer.render(scene, stereoRightCam);

        renderer.setScissorTest(false);
      } else {
        renderer.setViewport(0, 0, w, h);
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);

      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('wheel', onWheel);
      domEl.removeEventListener('webglcontextlost', handleContextLost);
      domEl.removeEventListener('webglcontextrestored', handleContextRestored);

      loadedTextures.forEach((t) => t.dispose());
      moteTex.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      domeGeo.dispose();
      rippleRings.forEach((r) => {
        r.geometry.dispose();
        (r.material as THREE.Material).dispose();
      });
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  const hintText =
    language === 'en'
      ? 'Drag to look 360° · Scroll or press W / S to walk forward & back · Click pins to inspect'
      : language === 'zh'
        ? '拖拽画面 360° 环视 · 滚轮或按 W / S 向前漫步推进 · 点击景物热点查看详解'
        : '拖拽 360° 环视 · 滚轮 / W·S 自由前行滑步 · Drag to look · Scroll or W/S to walk';

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#090D13] select-none">
      <div
        ref={mountRef}
        className="h-full w-full touch-none cursor-grab active:cursor-grabbing"
        aria-label="紫鹊界与梅山龙宫全景VR漫步视口"
      />

      {(contextLost || !texturesReady) && (
        <div
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#090D13]/90 text-stone-200"
          role="status"
        >
          <img
            src={currentChapter.panoTextureUrl}
            alt={currentChapter.shortLabel.zh}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="relative z-10 px-6 py-4 text-center">
            <p className="font-display text-lg tracking-wide text-stone-100">
              {contextLost
                ? language === 'en'
                  ? 'Restoring 3D Panorama...'
                  : '三维全景视口恢复中...'
                : language === 'en'
                  ? 'Loading Photorealistic Panorama...'
                  : '正在加载高清实景全景视口'}
            </p>
          </div>
        </div>
      )}

      {isStereoVR && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-black/90"
        />
      )}

      {/* Subtle top & bottom gradient scrims for crisp contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/75 via-black/30 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/85 via-black/45 to-transparent"
      />

      {/* World-Projected Interactive Hotspot Pins */}
      {!isStereoVR && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {TOUR_CHAPTERS.map((ch) => {
            const hs = ch.hotspot;
            const isSelected = activeHotspot?.id === hs.id;
            const tagText =
              language === 'en' ? hs.tag.en : hs.tag.zh;
            const titleText =
              language === 'en'
                ? hs.title.en
                : language === 'zh'
                  ? hs.title.zh
                  : `${hs.title.zh} · ${hs.title.en}`;
            return (
              <button
                key={hs.id}
                ref={(el) => {
                  pinRefs.current[hs.id] = el;
                }}
                type="button"
                onClick={() => onSelectHotspot(hs)}
                style={{ opacity: 0, pointerEvents: 'none' }}
                className={`group absolute left-0 top-0 flex items-center gap-3 rounded-lg border px-3.5 py-2 text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[#C8A26A] ${
                  isSelected
                    ? 'border-[#C8A26A] bg-[#141922]/95 text-stone-50 shadow-lg'
                    : hs.isTransition
                      ? 'border-sky-300/40 bg-[#0F1820]/88 text-stone-100 hover:border-sky-200 hover:bg-[#14222D]/95'
                      : 'border-white/25 bg-[#10151E]/88 text-stone-100 hover:border-[#C8A26A] hover:bg-[#171E2A]/95'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border text-xs font-mono-tabular ${
                    hs.isTransition
                      ? 'border-sky-300/45 text-sky-200'
                      : 'border-[#C8A26A]/60 text-[#E5C696]'
                  }`}
                >
                  {hs.isTransition ? '↓' : ch.index}
                </span>
                <span className="flex flex-col leading-tight">
                  <span className="text-[11px] tracking-wide text-stone-300 whitespace-nowrap">
                    {tagText}
                  </span>
                  <span className="text-sm font-medium text-stone-50 whitespace-nowrap">
                    {titleText}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {lookHintVisible && (
        <div className="pointer-events-none absolute top-28 left-1/2 z-10 -translate-x-1/2 rounded-md border border-white/15 bg-[#0F141D]/88 px-3.5 py-1.5 text-xs text-stone-300 whitespace-nowrap">
          {hintText}
        </div>
      )}
    </div>
  );
};
