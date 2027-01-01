import React, { useEffect, useRef } from 'react';
import { ACCENT_OPTIONS } from '../../context/ThemeContext.jsx';

/**
 * A decorative, real WebGL/Three.js background. The workspace and all cards
 * stay opaque black; the artwork is visible only in the space between them.
 * It never captures input, shares data, or runs during an exam.
 */
export default function PortalAmbientScene({ accentColor }) {
  const host = useRef(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let disposed = false;
    let destroy = () => {};
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const contrast = window.matchMedia('(forced-colors: active), (prefers-contrast: more), (prefers-reduced-transparency: reduce)');
    let generation = 0;

    const start = async () => {
      const ticket = ++generation;
      destroy();
      destroy = () => {};
      element.dataset.renderer = 'fallback';
      if (motion.matches || contrast.matches || document.hidden) return;
      // WebGL2 is optional; unsupported browsers retain the CSS background.
      const canvas = document.createElement('canvas');
      let context;
      try { context = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'low-power' }); }
      catch { return; }
      if (!context) return;
      let renderer;
      const geometries = [];
      const materials = [];
      let resizeObserver;
      let raf = 0;
      const release = () => {
        cancelAnimationFrame(raf);
        resizeObserver?.disconnect();
        canvas.removeEventListener('webglcontextlost', onLoss);
        for (const g of geometries) g.dispose();
        for (const m of materials) m.dispose();
        if (renderer) { renderer.dispose(); renderer.forceContextLoss(); }
        else context.getExtension('WEBGL_lose_context')?.loseContext();
        canvas.remove();
      };
      const onLoss = (event) => {
        event.preventDefault();
        cancelAnimationFrame(raf);
        element.dataset.renderer = 'fallback';
        canvas.style.display = 'none';
      };
      destroy = release;
      try {
        const THREE = await import('three');
        if (disposed || ticket !== generation) return;
        renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: false, powerPreference: 'low-power' });
        renderer.setClearColor(0x000000, 0);
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 80);
        camera.position.z = 10;
        const accent = ACCENT_OPTIONS.find(option => option.id === accentColor)?.color || '#ef4444';
        const accentMat = new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.32, depthWrite: false });
        const silverMat = new THREE.LineBasicMaterial({ color: 0x808080, transparent: true, opacity: 0.22, depthWrite: false });
        materials.push(accentMat, silverMat);
        const wire = (geometry, material) => {
          const edges = new THREE.EdgesGeometry(geometry);
          geometry.dispose();
          geometries.push(edges);
          return new THREE.LineSegments(edges, material);
        };
        const knot = wire(new THREE.TorusKnotGeometry(0.76, 0.18, 72, 8), accentMat);
        const poly = wire(new THREE.IcosahedronGeometry(1.16, 1), silverMat);
        const orbit = wire(new THREE.TorusGeometry(1.35, 0.018, 3, 64), silverMat);
        scene.add(knot, poly, orbit);
        const pointsGeometry = new THREE.BufferGeometry();
        geometries.push(pointsGeometry);
        const dots = new Float32Array(42 * 3);
        for (let i = 0; i < 42; i += 1) {
          dots[i * 3] = Math.sin(i * 19.17) * 5.2;
          dots[i * 3 + 1] = Math.cos(i * 3.49) * 3.6;
          dots[i * 3 + 2] = Math.sin(i * 2.11) * 1.25;
        }
        pointsGeometry.setAttribute('position', new THREE.BufferAttribute(dots, 3));
        const dotMaterial = new THREE.PointsMaterial({ color: 0x999999, size: 0.034, transparent: true, opacity: 0.43, depthWrite: false });
        materials.push(dotMaterial);
        const points = new THREE.Points(pointsGeometry, dotMaterial);
        scene.add(points);
        element.append(canvas);
        canvas.addEventListener('webglcontextlost', onLoss);
        element.dataset.renderer = 'webgl';
        let aspect = 1;
        let small = false;
        const resize = () => {
          const width = Math.max(1, element.clientWidth);
          const height = Math.max(1, element.clientHeight);
          aspect = width / height;
          small = width < 700;
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1 : 1.35));
          renderer.setSize(width, height, false);
          camera.aspect = aspect;
          camera.updateProjectionMatrix();
          points.scale.x = Math.max(0.4, aspect);
        };
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(element);
        resize();
        let last = 0;
        const beginning = performance.now();
        const draw = (now) => {
          if (disposed || ticket !== generation || document.hidden || context.isContextLost()) return;
          raf = requestAnimationFrame(draw);
          if (now - last < (small ? 66 : 42)) return;
          last = now;
          const t = (now - beginning) / 1000;
          const scale = small ? 0.68 : 1;
          knot.scale.setScalar(scale);
          // Keep the shapes towards the edges, away from primary content.
          knot.position.set(aspect * 2.75 + Math.sin(t * 0.27) * 0.22, 1.95 + Math.cos(t * 0.31) * 0.18, -0.35);
          knot.rotation.set(t * 0.12, t * 0.17, 0.32);
          poly.scale.setScalar(scale);
          poly.position.set(-aspect * 2.7, -1.95 + Math.sin(t * 0.3) * 0.22, -0.6);
          poly.rotation.set(t * 0.1, t * 0.14, 0.5);
          orbit.scale.setScalar(scale);
          orbit.position.copy(poly.position);
          orbit.rotation.set(0.75 + t * 0.06, -0.48, t * 0.095);
          points.rotation.z = Math.sin(t * 0.08) * 0.04;
          renderer.render(scene, camera);
        };
        raf = requestAnimationFrame(draw);
      } catch {
        if (ticket !== generation || disposed) return;
        destroy();
        destroy = () => {};
        element.dataset.renderer = 'fallback';
      }
    };

    const recheck = () => { void start(); };
    motion.addEventListener('change', recheck);
    contrast.addEventListener('change', recheck);
    document.addEventListener('visibilitychange', recheck);
    void start();
    return () => {
      disposed = true;
      generation += 1;
      motion.removeEventListener('change', recheck);
      contrast.removeEventListener('change', recheck);
      document.removeEventListener('visibilitychange', recheck);
      destroy();
    };
  }, [accentColor]);

  return <div ref={host} aria-hidden="true" className="erp-three-scene" data-renderer="fallback" />;
}
