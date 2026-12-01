import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useGalaxyStore } from '../../store/useGalaxyStore';

const PRESET_POS: Record<'overview' | 'core' | 'top', [number, number, number]> = {
  overview: [0, 9, 34],
  core: [0, 2.8, 12.2],
  top: [0, 44, 5],
};

export function CameraRig() {
  const controls = useRef<any>(null);
  const { camera } = useThree();
  const focusTarget = useGalaxyStore((s) => s.focusTarget);
  const cameraMode = useGalaxyStore((s) => s.cameraMode);
  const cameraPreset = useGalaxyStore((s) => s.cameraPreset);
  const autoOrbit = useGalaxyStore((s) => s.autoOrbit);
  const introComplete = useGalaxyStore((s) => s.introComplete);
  const route = useGalaxyStore((s) => s.route);
  const reducedMotion = useGalaxyStore((s) => s.reducedMotion);

  const desiredTarget = useRef(new THREE.Vector3(0, 0, 0));
  const desiredPos = useRef(new THREE.Vector3(0, 9, 34));
  const introT = useRef(0);
  const interacting = useRef(false);
  const needsSettle = useRef(false);

  useEffect(() => {
    needsSettle.current = true;
    if (cameraMode === 'focus' && focusTarget) {
      const [x, y, z] = focusTarget;
      desiredTarget.current.set(x, y, z);
      const offsetDir = new THREE.Vector3(x, y * 0.4, z).normalize();
      if (offsetDir.lengthSq() < 0.001) offsetDir.set(0.2, 0.25, 1);
      desiredPos.current.set(x + offsetDir.x * 8.5, y + 4.5, z + offsetDir.z * 8.5 + 3.5);
    } else {
      desiredTarget.current.set(0, 0, 0);
      const [px, py, pz] = PRESET_POS[cameraPreset];
      desiredPos.current.set(px, py, pz);
    }
  }, [focusTarget, cameraMode, cameraPreset]);

  useFrame((_, delta) => {
    const controlsObj = controls.current;
    if (!controlsObj) return;

    // Intro drift or editorial page ambient orbit
    if (!introComplete || route !== 'galaxy') {
      introT.current += delta * (route !== 'galaxy' ? 0.08 : 0.15);
      const t = introT.current;
      const dist = route === 'manifesto' ? 20 : 38;
      camera.position.x = Math.sin(t) * dist;
      camera.position.z = Math.cos(t) * dist;
      camera.position.y = (route === 'manifesto' ? 4 : 10) + Math.sin(t * 0.7) * 2;
      controlsObj.target.set(0, 0, 0);
      controlsObj.update();
      return;
    }

    if (interacting.current) {
      if (cameraMode !== 'focus') {
        desiredTarget.current.copy(controlsObj.target);
        desiredPos.current.copy(camera.position);
      }
      controlsObj.update();
      return;
    }

    if (needsSettle.current) {
      const damp = reducedMotion ? 1 : 1 - Math.exp(-delta * 2.8);
      controlsObj.target.lerp(desiredTarget.current, damp);
      camera.position.lerp(desiredPos.current, damp);
      const done = controlsObj.target.distanceTo(desiredTarget.current) < 0.02 && camera.position.distanceTo(desiredPos.current) < 0.02;
      if (done || reducedMotion) {
        controlsObj.target.copy(desiredTarget.current);
        camera.position.copy(desiredPos.current);
        needsSettle.current = false;
      }
    }

    controlsObj.update();
  });

  return (
    <OrbitControls
      ref={controls}
      enabled={introComplete && route === 'galaxy'}
      autoRotate={introComplete && route === 'galaxy' && autoOrbit && cameraMode !== 'focus' && !reducedMotion}
      autoRotateSpeed={0.45}
      enableDamping={!reducedMotion}
      dampingFactor={0.06}
      rotateSpeed={0.55}
      zoomSpeed={0.7}
      panSpeed={0.6}
      minDistance={5}
      maxDistance={85}
      maxPolarAngle={Math.PI * 0.88}
      minPolarAngle={Math.PI * 0.08}
      enablePan={true}
      screenSpacePanning={true}
      onStart={() => { interacting.current = true; }}
      onEnd={() => {
        interacting.current = false;
        const controlsObj = controls.current;
        if (controlsObj && cameraMode !== 'focus') {
          desiredTarget.current.copy(controlsObj.target);
          desiredPos.current.copy(camera.position);
          needsSettle.current = false;
        }
      }}
    />
  );
}
