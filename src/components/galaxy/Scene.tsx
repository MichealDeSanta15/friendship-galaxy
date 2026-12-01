import { Canvas } from '@react-three/fiber';
import { AdaptiveDpr, Preload } from '@react-three/drei';
import { Suspense } from 'react';
import { Galaxy } from './Galaxy';
import { CameraRig } from './CameraRig';
import { Effects } from './Effects';
import { useGalaxyStore } from '../../store/useGalaxyStore';

export function Scene() {
  const reducedMotion = useGalaxyStore((s) => s.reducedMotion);
  const introComplete = useGalaxyStore((s) => s.introComplete);
  const resetCamera = useGalaxyStore((s) => s.resetCamera);

  return (
    <Canvas
      camera={{ position: [0, 8, 34], fov: 52, near: 0.1, far: 240 }}
      dpr={[1, 1.75]}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }}
      onCreated={({ gl }) => { gl.setClearColor('#05030f'); }}
      onPointerMissed={() => { if (introComplete) resetCamera(); }}
    >
      <color attach="background" args={['#05030f']} />
      <fog attach="fog" args={['#05030f', 55, 140]} />
      <ambientLight intensity={0.35} />
      <pointLight position={[0, 0, 0]} intensity={1.2} color="#cfefff" distance={60} decay={2} />
      <Suspense fallback={null}>
        <Galaxy />
        <Effects />
        <Preload all />
      </Suspense>
      <CameraRig />
      {!reducedMotion && <AdaptiveDpr pixelated />}
    </Canvas>
  );
}
