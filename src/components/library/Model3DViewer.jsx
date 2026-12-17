import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { ThreeMFLoader } from 'three/examples/jsm/loaders/3MFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Box, RotateCcw } from 'lucide-react';

function sniffExtensionClient(buffer, fallbackExt) {
  if (fallbackExt) return fallbackExt;
  const bytes = new Uint8Array(buffer);
  if (bytes.length >= 4) {
    if (bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46) {
      return 'glb';
    }
    if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
      return '3mf';
    }
    if (bytes.length >= 84) {
      const view = new DataView(buffer);
      const triCount = view.getUint32(80, true);
      if (84 + triCount * 50 === bytes.length) return 'stl';
    }
  }
  const head = new TextDecoder('utf-8', { fatal: false }).decode(
    bytes.subarray(0, Math.min(bytes.length, 2048))
  );
  if (head.trimStart().toLowerCase().startsWith('solid')) return 'stl';
  if (/^(v|vn|vt|f|o|g)\s+/m.test(head)) return 'obj';
  return '';
}

async function parseModelObject(arrayBuffer, extension, materialFactory) {
  if (extension === 'stl') {
    const geometry = new STLLoader().parse(arrayBuffer);
    if (!geometry.attributes.normal) {
      geometry.computeVertexNormals();
    }
    const mesh = new THREE.Mesh(geometry, materialFactory(false));
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }

  if (extension === '3mf') {
    const group = new ThreeMFLoader().parse(arrayBuffer);
    group.rotation.x = -Math.PI / 2;
    group.traverse((child) => {
      if (child.isMesh) {
        if (child.geometry && !child.geometry.attributes.normal) {
          child.geometry.computeVertexNormals();
        }
        const hasVertexColors = Boolean(child.geometry?.attributes?.color);
        child.material = materialFactory(hasVertexColors);
      }
    });
    return group;
  }

  if (extension === 'obj') {
    const text = new TextDecoder().decode(arrayBuffer);
    const group = new OBJLoader().parse(text);
    group.traverse((child) => {
      if (child.isMesh) {
        if (child.geometry && !child.geometry.attributes.normal) {
          child.geometry.computeVertexNormals();
        }
        child.material = materialFactory(false);
      }
    });
    return group;
  }

  if (extension === 'glb') {
    const gltf = await new GLTFLoader().parseAsync(arrayBuffer, '');
    gltf.scene.traverse((child) => {
      if (child.isMesh && !child.material?.map) {
        const hasVertexColors = Boolean(child.geometry?.attributes?.color);
        child.material = materialFactory(hasVertexColors);
      }
    });
    return gltf.scene;
  }

  throw new Error('Formato 3D não suportado. Utilize .stl, .3mf, .obj ou .glb.');
}

function disposeObject3D(root) {
  if (!root) return;
  root.traverse((child) => {
    if (child.geometry) {
      child.geometry.dispose();
    }
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        m.dispose?.();
      }
    }
  });
}

export default function Model3DViewer({
  sourceUrl,
  initialExtension,
  colorHex = '#71717A'
}) {
  const containerRef = useRef(null);
  const materialsRef = useRef([]);
  const resetViewRef = useRef(null);

  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [errorMsg, setErrorMsg] = useState('');
  const [detectedFormat, setDetectedFormat] = useState('');

  useEffect(() => {
    const nextColor = colorHex || '#71717A';
    for (const mat of materialsRef.current) {
      if (!mat.vertexColors) {
        mat.color.set(nextColor);
      }
    }
  }, [colorHex]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !sourceUrl) return;

    const abortController = new AbortController();
    let frameId = 0;
    let resizeObserver = null;
    let renderer = null;
    let controls = null;
    let modelRoot = null;
    let disposed = false;

    materialsRef.current = [];
    setStatus('loading');
    setErrorMsg('');
    setDetectedFormat('');

    const init = async () => {
      try {
        const response = await fetch(sourceUrl, { signal: abortController.signal });
        if (!response.ok) {
          let serverError = '';
          try {
            const data = await response.json();
            serverError = data?.error || '';
          } catch {
            serverError = '';
          }
          throw new Error(
            serverError ||
              'Não foi possível carregar o modelo 3D. Verifique se o link está público.'
          );
        }

        const headerExt = (response.headers.get('x-file-extension') || '').toLowerCase();
        const arrayBuffer = await response.arrayBuffer();
        if (disposed) return;

        const ext = sniffExtensionClient(arrayBuffer, headerExt || initialExtension);
        if (!ext) {
          throw new Error('Formato não identificado. Use arquivos .stl, .3mf, .obj ou .glb.');
        }
        setDetectedFormat(ext.toUpperCase());

        const width = Math.max(container.clientWidth, 200);
        const height = Math.max(container.clientHeight, 200);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 100);
        camera.position.set(2.5, 1.9, 2.5);

        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        // Studio lighting so even dark filaments (e.g. #18181B) show crisp contours
        const hemiLight = new THREE.HemisphereLight(0xffffff, 0x52525b, 1.15);
        scene.add(hemiLight);

        const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
        keyLight.position.set(4, 6, 4);
        scene.add(keyLight);

        const fillLight = new THREE.DirectionalLight(0xffffff, 0.75);
        fillLight.position.set(-4, 2, -3);
        scene.add(fillLight);

        const rimLight = new THREE.DirectionalLight(0xffffff, 0.55);
        rimLight.position.set(0, -4, 3);
        scene.add(rimLight);

        const createdMaterials = [];
        const materialFactory = (useVertexColors) => {
          const mat = new THREE.MeshStandardMaterial({
            color: useVertexColors ? 0xffffff : colorHex || '#71717A',
            vertexColors: useVertexColors,
            roughness: 0.42,
            metalness: 0.08
          });
          createdMaterials.push(mat);
          return mat;
        };

        modelRoot = await parseModelObject(arrayBuffer, ext, materialFactory);
        if (disposed) {
          disposeObject3D(modelRoot);
          return;
        }
        materialsRef.current = createdMaterials;

        modelRoot.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(modelRoot);
        if (box.isEmpty()) {
          throw new Error('O arquivo 3D não possui geometria visível.');
        }

        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z, 0.0001);
        const scale = 2.2 / maxDim;

        const pivot = new THREE.Group();
        modelRoot.position.sub(center);
        pivot.add(modelRoot);
        pivot.scale.setScalar(scale);
        scene.add(pivot);

        controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.08;
        controls.minDistance = 0.9;
        controls.maxDistance = 12;
        controls.target.set(0, 0, 0);
        controls.update();

        resetViewRef.current = () => {
          camera.position.set(2.5, 1.9, 2.5);
          controls.target.set(0, 0, 0);
          controls.update();
        };

        resizeObserver = new ResizeObserver((entries) => {
          if (!renderer || disposed) return;
          for (const entry of entries) {
            const w = Math.max(entry.contentRect.width, 1);
            const h = Math.max(entry.contentRect.height, 1);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
          }
        });
        resizeObserver.observe(container);

        const animate = () => {
          if (disposed) return;
          frameId = requestAnimationFrame(animate);
          controls.update();
          renderer.render(scene, camera);
        };
        animate();
        setStatus('ready');
      } catch (err) {
        if (err?.name === 'AbortError' || disposed) return;
        setStatus('error');
        setErrorMsg(err?.message || 'Erro ao renderizar o modelo 3D.');
      }
    };

    init();

    return () => {
      disposed = true;
      abortController.abort();
      if (frameId) cancelAnimationFrame(frameId);
      if (resizeObserver) resizeObserver.disconnect();
      if (controls) controls.dispose();
      if (modelRoot) disposeObject3D(modelRoot);
      if (renderer) {
        renderer.dispose();
        renderer.domElement?.remove();
      }
      materialsRef.current = [];
      resetViewRef.current = null;
    };
  }, [sourceUrl, initialExtension]);

  return (
    <div className="relative h-64 sm:h-72 w-full rounded-xl bg-[#FAFAFA] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] overflow-hidden select-none">
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {status === 'loading' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#FAFAFA]/90 dark:bg-[#09090B]/90 text-zinc-500 dark:text-zinc-400">
          <div className="w-5 h-5 border-2 border-zinc-300 dark:border-zinc-700 border-t-[#18181B] dark:border-t-zinc-100 rounded-full animate-spin" />
          <span className="text-[12px]">Carregando modelo 3D...</span>
        </div>
      )}

      {status === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-6 text-center bg-[#FAFAFA] dark:bg-[#09090B]">
          <Box className="w-5 h-5 text-zinc-400 mb-0.5" />
          <p className="text-[12px] font-medium text-[#18181B] dark:text-zinc-100">
            Não foi possível renderizar o 3D
          </p>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed max-w-xs">
            {errorMsg}
          </p>
        </div>
      )}

      {status === 'ready' && (
        <>
          <div className="pointer-events-none absolute bottom-2.5 left-3 flex items-center gap-1.5">
            {detectedFormat && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-white/85 dark:bg-[#111113]/85 border border-[#E4E4E7] dark:border-[#27272A] text-zinc-600 dark:text-zinc-300">
                {detectedFormat}
              </span>
            )}
            <span className="text-[10px] text-zinc-400 bg-white/75 dark:bg-[#111113]/75 px-2 py-0.5 rounded">
              Arraste para girar · Scroll para zoom
            </span>
          </div>

          <button
            type="button"
            title="Centralizar visualização"
            onClick={() => resetViewRef.current?.()}
            className="absolute top-2.5 right-2.5 p-1.5 rounded-md bg-white/85 dark:bg-[#111113]/85 border border-[#E4E4E7] dark:border-[#27272A] text-zinc-500 hover:text-[#18181B] dark:hover:text-zinc-100 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </>
      )}
    </div>
  );
}
