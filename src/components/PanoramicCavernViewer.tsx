import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ChevronDown, ChevronUp, Compass, Info, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';

export interface PanoramaHotspot {
  id: string;
  label: string;
  lon: number; // degrees (-180..180)
  lat: number; // degrees (-60..60)
  description: string;
  scienceNote: string;
}

const DEFAULT_HOTSPOTS: PanoramaHotspot[] = [
  {
    id: 'hs-roof',
    label: '穹顶钟乳石群',
    lon: -35,
    lat: 26,
    description: '洞顶渗水析出碳酸钙向下垂悬生长，形成密度较高的石钟乳与石幔轮廓。',
    scienceNote: '此处在接入景区实拍 360° 全景图后，可精准校准至实际展厅穹顶坐标。',
  },
  {
    id: 'hs-river',
    label: '地下暗河水线',
    lon: 18,
    lat: -18,
    description: '平静暗河水面折射岩体倒影，形成“上下双重空间”的声光景观层次。',
    scienceNote: '水体沿岩层裂隙长期溶蚀与侧蚀，构成了梅山龙宫水旱结合的游览格局。',
  },
  {
    id: 'hs-rimstone',
    label: '钙华边石坝',
    lon: 120,
    lat: -8,
    description: '缓慢溢流的含碳酸钙水体在坡地边缘筑起弧形池堰，是典型岩溶沉积地貌。',
    scienceNote: '实拍全景图中配合微距热点，可清晰呈现层叠的边石坝纹路。',
  },
  {
    id: 'hs-canyon',
    label: '裂隙回声通道',
    lon: -145,
    lat: 6,
    description: '高耸窄长的溶洞通道利于声音多次折射，形成悠远清越的天然回声场。',
    scienceNote: '提醒：乘船经过实际通道时请稳坐扶好，勿起身仰拍。',
  },
];

interface PanoramicCavernViewerProps {
  /** 未来接入景区官方授权 2:1 等距柱状（Equirectangular）实拍全景图 URL */
  officialPanoramaUrl?: string;
}

/** 生成 2:1 程序化等距柱状溶洞空间示意贴图（零外部依赖、零 404） */
function createProceduralCavernEquirectTexture(): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep cavern sky-to-water vertical gradient
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0.0, '#07141C');
    bg.addColorStop(0.28, '#10242E');
    bg.addColorStop(0.5, '#19353E');
    bg.addColorStop(0.66, '#0E2D36');
    bg.addColorStop(1.0, '#040E16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle longitude/latitude orientation grid so spherical drag & zoom read honestly
    ctx.strokeStyle = 'rgba(102, 203, 196, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += width / 12) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += height / 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Horizon glowing cave mist band
    const mist = ctx.createLinearGradient(0, height * 0.42, 0, height * 0.62);
    mist.addColorStop(0, 'rgba(60, 192, 184, 0)');
    mist.addColorStop(0.5, 'rgba(60, 192, 184, 0.18)');
    mist.addColorStop(1, 'rgba(200, 161, 90, 0.08)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, height * 0.42, width, height * 0.2);

    // Procedural rock silhouettes (seamless horizontal wrap)
    const drawRockBand = (count: number, minH: number, maxH: number, fromTop: boolean, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, fromTop ? 0 : height);
      for (let i = 0; i <= count; i++) {
        const t = i / count;
        const x = t * width;
        const wave =
          Math.sin(t * Math.PI * 2 * 3) * 0.35 +
          Math.sin(t * Math.PI * 2 * 7 + 1.2) * 0.25 +
          Math.cos(t * Math.PI * 2 * 13 + 0.5) * 0.2 +
          0.5;
        const h = minH + wave * (maxH - minH);
        const y = fromTop ? h : height - h;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, fromTop ? 0 : height);
      ctx.closePath();
      ctx.fill();
    };

    // Distant stalactite ceiling curtains
    drawRockBand(96, 65, 160, true, 'rgba(9, 20, 27, 0.92)');
    drawRockBand(120, 35, 118, true, 'rgba(18, 38, 46, 0.75)');

    // Lower cave bank & reflections
    drawRockBand(80, 90, 165, false, 'rgba(6, 17, 26, 0.95)');
    drawRockBand(110, 58, 128, false, 'rgba(20, 48, 56, 0.55)');

    // Subtle warm calcite light pools across the azimuth
    const lightStops = [0.14, 0.42, 0.72, 0.91];
    lightStops.forEach((pos) => {
      const lx = pos * width;
      const ly = height * 0.51;
      const rad = ctx.createRadialGradient(lx, ly, 4, lx, ly, 95);
      rad.addColorStop(0, 'rgba(214, 176, 103, 0.32)');
      rad.addColorStop(0.5, 'rgba(60, 192, 184, 0.14)');
      rad.addColorStop(1, 'rgba(60, 192, 184, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(lx - 100, ly - 100, 200, 200);
    });

    // Subtle compass azimuth labels embedded cleanly into the equirectangular map
    ctx.font = '500 18px "Noto Sans SC", sans-serif';
    ctx.fillStyle = 'rgba(232, 207, 160, 0.65)';
    ctx.textAlign = 'center';
    [
      { label: '北 N · 峡谷方向', x: width * 0.5 },
      { label: '东 E · 暗河静湾', x: width * 0.75 },
      { label: '西 W · 钟乳石群', x: width * 0.25 },
      { label: '南 S · 洞口来向', x: width * 0.08 },
    ].forEach((lbl) => {
      ctx.fillText(lbl.label, lbl.x, height * 0.48);
    });
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  return texture;
}

const _hotspotVec = new THREE.Vector3();

function lonLatToVec3(lonDeg: number, latDeg: number, radius: number, out: THREE.Vector3) {
  const phi = THREE.MathUtils.degToRad(90 - latDeg);
  const theta = THREE.MathUtils.degToRad(lonDeg);
  out.set(
    radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
  return out;
}

export const PanoramicCavernViewer: React.FC<PanoramicCavernViewerProps> = ({
  officialPanoramaUrl,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [activeHotspot, setActiveHotspot] = useState<PanoramaHotspot | null>(DEFAULT_HOTSPOTS[0]);
  const [dockOpen, setDockOpen] = useState(true);
  const [viewAngles, setViewAngles] = useState({ lon: 0, lat: 0, fov: 72 });
  const [projectedPins, setProjectedPins] = useState<
    Array<{ hotspot: PanoramaHotspot; x: number; y: number; visible: boolean }>
  >([]);
  const [hasRealPanorama, setHasRealPanorama] = useState(false);

  const stateRef = useRef({
    lon: 0,
    lat: 0,
    targetLon: 0,
    targetLat: 0,
    fov: 72,
    targetFov: 72,
    dragging: false,
    startX: 0,
    startY: 0,
    startLon: 0,
    startLat: 0,
    triggerRender: () => {},
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#051018');

    const camera = new THREE.PerspectiveCamera(72, width / height, 0.1, 1000);
    camera.position.set(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Inverted sphere for genuine equirectangular 360° panorama viewing
    const sphereGeo = new THREE.SphereGeometry(500, 60, 40);
    sphereGeo.scale(-1, 1, 1);

    let activeTexture: THREE.Texture = createProceduralCavernEquirectTexture();
    activeTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const sphereMat = new THREE.MeshBasicMaterial({ map: activeTexture });
    const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
    scene.add(sphereMesh);

    if (officialPanoramaUrl && officialPanoramaUrl.trim()) {
      const loader = new THREE.TextureLoader();
      loader.load(
        officialPanoramaUrl.trim(),
        (loadedTex) => {
          loadedTex.colorSpace = THREE.SRGBColorSpace;
          loadedTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
          sphereMat.map = loadedTex;
          sphereMat.needsUpdate = true;
          activeTexture.dispose();
          activeTexture = loadedTex;
          setHasRealPanorama(true);
          requestRender();
        },
        undefined,
        () => {
          setHasRealPanorama(false);
        }
      );
    } else {
      setHasRealPanorama(false);
    }

    // Subtle 3D stalactite spatial rings / beacon meshes inside sphere for depth feedback
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#66CBC4',
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const ringGeo = new THREE.RingGeometry(8, 12, 24);
    const hotspotMarkers = DEFAULT_HOTSPOTS.map((hs) => {
      const mesh = new THREE.Mesh(ringGeo, ringMat);
      lonLatToVec3(hs.lon, hs.lat, 420, mesh.position);
      mesh.lookAt(0, 0, 0);
      scene.add(mesh);
      return { hs, mesh };
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl?.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const projectHotspots = (w: number, h: number) => {
      const pins = hotspotMarkers.map(({ hs }) => {
        lonLatToVec3(hs.lon, hs.lat, 420, _hotspotVec);
        _hotspotVec.project(camera);
        const visible = _hotspotVec.z < 1 && Math.abs(_hotspotVec.x) <= 1.04 && Math.abs(_hotspotVec.y) <= 1.04;
        return {
          hotspot: hs,
          x: (_hotspotVec.x * 0.5 + 0.5) * w,
          y: (-_hotspotVec.y * 0.5 + 0.5) * h,
          visible,
        };
      });
      setProjectedPins(pins);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const s = stateRef.current;

        const dampFactor = isSoftwareGl ? 1 : 0.16;
        s.lon += (s.targetLon - s.lon) * dampFactor;
        s.lat += (s.targetLat - s.lat) * dampFactor;
        s.fov += (s.targetFov - s.fov) * dampFactor;

        s.lat = THREE.MathUtils.clamp(s.lat, -65, 65);
        camera.fov = THREE.MathUtils.clamp(s.fov, 38, 95);
        camera.updateProjectionMatrix();

        const targetVec = lonLatToVec3(s.lon, s.lat, 500, _hotspotVec);
        camera.lookAt(targetVec);

        renderer.render(scene, camera);

        const w = container.clientWidth || width;
        const h = container.clientHeight || height;
        projectHotspots(w, h);
        setViewAngles({
          lon: Math.round(((s.lon % 360) + 360) % 360),
          lat: Math.round(s.lat),
          fov: Math.round(camera.fov),
        });

        const stillMoving =
          Math.abs(s.targetLon - s.lon) > 0.15 ||
          Math.abs(s.targetLat - s.lat) > 0.15 ||
          Math.abs(s.targetFov - s.fov) > 0.15;

        const done = () => {
          renderBusy = false;
          if (renderDirty || stillMoving) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    stateRef.current.triggerRender = requestRender;
    requestRender();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      sphereGeo.dispose();
      sphereMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      activeTexture.dispose();
      renderer.dispose();
    };
  }, [officialPanoramaUrl]);

  const handlePointerDown = (e: React.PointerEvent) => {
    stateRef.current.dragging = true;
    stateRef.current.startX = e.clientX;
    stateRef.current.startY = e.clientY;
    stateRef.current.startLon = stateRef.current.targetLon;
    stateRef.current.startLat = stateRef.current.targetLat;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!stateRef.current.dragging) return;
    const dx = e.clientX - stateRef.current.startX;
    const dy = e.clientY - stateRef.current.startY;
    stateRef.current.targetLon = stateRef.current.startLon - dx * 0.22;
    stateRef.current.targetLat = THREE.MathUtils.clamp(
      stateRef.current.startLat + dy * 0.18,
      -65,
      65
    );
    stateRef.current.triggerRender();
  };

  const handlePointerUp = () => {
    stateRef.current.dragging = false;
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    stateRef.current.targetFov = THREE.MathUtils.clamp(
      stateRef.current.targetFov + e.deltaY * 0.04,
      38,
      95
    );
    stateRef.current.triggerRender();
  };

  const adjustZoom = (delta: number) => {
    stateRef.current.targetFov = THREE.MathUtils.clamp(
      stateRef.current.targetFov + delta,
      38,
      95
    );
    stateRef.current.triggerRender();
  };

  const focusHotspot = (hs: PanoramaHotspot) => {
    setActiveHotspot(hs);
    stateRef.current.targetLon = hs.lon;
    stateRef.current.targetLat = hs.lat;
    stateRef.current.triggerRender();
  };

  const resetView = () => {
    stateRef.current.targetLon = 0;
    stateRef.current.targetLat = 0;
    stateRef.current.targetFov = 72;
    stateRef.current.triggerRender();
  };

  return (
    <div className="space-y-4">
      <div
        className="relative h-[380px] sm:h-[460px] border border-[#3CC0B8]/38 bg-[#051018] overflow-hidden select-none touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
      >
        {/* Dedicated empty WebGL mount container */}
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Top-left honest status badge (no backdrop-blur over WebGL!) */}
        <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-[11px] pointer-events-none">
          <span className="px-2.5 py-1 bg-[#061420]/90 border border-[#D6B067]/45 text-[#E8CFA0]">
            {hasRealPanorama
              ? 'Three.js 360° 球面全景 · 景区授权实拍'
              : 'Three.js 360° 球面空间演示 · 待景区提供实拍全景图'}
          </span>
          <span className="px-2.5 py-1 bg-[#061420]/90 border border-white/15 text-[#DCEBF3] font-mono-tabular inline-flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#66CBC4]" />
            <span>
              方位 {viewAngles.lon}° · 俯仰 {viewAngles.lat}° · FOV {viewAngles.fov}°
            </span>
          </span>
        </div>

        {/* Projected 3D spherical hotspot buttons */}
        {projectedPins.map(
          ({ hotspot, x, y, visible }) =>
            visible && (
              <button
                key={hotspot.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  focusHotspot(hotspot);
                }}
                style={{ left: `${x}px`, top: `${y}px` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 text-[11px] font-medium border whitespace-nowrap cursor-pointer transition-colors ${
                  activeHotspot?.id === hotspot.id
                    ? 'bg-[#66CBC4] text-[#051018] border-white font-semibold'
                    : 'bg-[#061420]/88 text-[#E2F5F4] border-[#66CBC4]/65 hover:bg-[#66CBC4]/25'
                }`}
              >
                {hotspot.label}
              </button>
            )
        )}

        {/* Unified collapsible bottom control dock */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[780px] flex flex-col items-center">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setDockOpen((v) => !v);
            }}
            className="px-3 py-1 bg-[#061420]/92 border border-b-0 border-white/18 text-[10px] text-[#DCEBF3] inline-flex items-center gap-1 cursor-pointer"
          >
            {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
            <span>{dockOpen ? '收起全景控制栏' : '展开全景控制栏'}</span>
          </button>
          {dockOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full px-3 py-2.5 bg-[#061420]/94 border border-white/18 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                {DEFAULT_HOTSPOTS.map((hs) => (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={() => focusHotspot(hs)}
                    className={`px-2.5 py-1.5 text-[11px] border cursor-pointer transition-colors ${
                      activeHotspot?.id === hs.id
                        ? 'bg-[#C8A15A] text-[#08151C] border-[#C8A15A] font-semibold'
                        : 'border-white/18 text-[#DCEBF3]/85 hover:border-[#66CBC4]/60'
                    }`}
                  >
                    {hs.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustZoom(-10)}
                  aria-label="放大视角"
                  className="p-1.5 border border-white/18 text-[#DCEBF3] hover:border-[#66CBC4] cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => adjustZoom(10)}
                  aria-label="缩小视角"
                  className="p-1.5 border border-white/18 text-[#DCEBF3] hover:border-[#66CBC4] cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={resetView}
                  aria-label="重置视角"
                  className="p-1.5 border border-white/18 text-[#DCEBF3] hover:border-[#66CBC4] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Selected hotspot explanation + honest素材说明 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
        <div className="lg:col-span-7 border border-white/12 bg-[#0B222C]/75 p-4 space-y-1.5">
          <p className="text-[#66CBC4] font-semibold">
            当前热点：{activeHotspot?.label || '未选择'}
          </p>
          <p className="text-[#E2ECF2]/88 leading-relaxed">{activeHotspot?.description}</p>
          <p className="text-[#D7CFC0]/60 leading-relaxed">{activeHotspot?.scienceNote}</p>
        </div>
        <div className="lg:col-span-5 border border-[#D6B067]/30 bg-[#121D23]/80 p-4 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[#D6B067] shrink-0 mt-0.5" />
          <div className="text-[#D7CFC0]/82 leading-relaxed space-y-1">
            <p className="font-semibold text-[#FBF6EA]">360° 全景素材接入槽位</p>
            <p>
              本组件为真实 Three.js 球面全景渲染器（支持鼠标/触摸拖拽、滚轮缩放与 3D 球面热点投射）。当前未载入景区实拍图，因此渲染程序化溶洞球面空间示意图；提供 2:1 等距柱状（Equirectangular）实拍图后即可直接替换上线。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
