import { useEffect, useRef, useState } from 'react';

export function AuthBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  const reduced =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (reduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      try {
        const THREE = await import('three');
        if (disposed) return;
        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
        camera.position.z = 6;

        const COUNT = 600;
        const positions = new Float32Array(COUNT * 3);
        for (let i = 0; i < COUNT * 3; i++) positions[i] = (Math.random() - 0.5) * 12;
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        const material = new THREE.PointsMaterial({ color: 0x6366f1, size: 0.035, transparent: true, opacity: 0.55 });
        const points = new THREE.Points(geometry, material);
        scene.add(points);

        const resize = () => {
          const parent = canvas.parentElement;
          if (!parent) return;
          renderer.setSize(parent.clientWidth, parent.clientHeight, false);
          renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
          camera.aspect = parent.clientWidth / parent.clientHeight;
          camera.updateProjectionMatrix();
        };
        resize();
        window.addEventListener('resize', resize);

        let raf = 0;
        const tick = () => {
          points.rotation.y += 0.0008;
          points.rotation.x += 0.0003;
          renderer.render(scene, camera);
          raf = requestAnimationFrame(tick);
        };
        const onVisibility = () => {
          cancelAnimationFrame(raf);
          if (!document.hidden) raf = requestAnimationFrame(tick);
        };
        document.addEventListener('visibilitychange', onVisibility);
        raf = requestAnimationFrame(tick);

        cleanup = () => {
          cancelAnimationFrame(raf);
          window.removeEventListener('resize', resize);
          document.removeEventListener('visibilitychange', onVisibility);
          geometry.dispose();
          material.dispose();
          renderer.dispose();
          renderer.forceContextLoss();
        };
      } catch {
        if (!disposed) setFailed(true);
      }
    })();

    return () => { disposed = true; cleanup?.(); };
  }, [reduced]);

  return (
    <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-brand-50 via-slate-50 to-brand-100">
      {!reduced && !failed && <canvas ref={canvasRef} className="h-full w-full" />}
    </div>
  );
}
