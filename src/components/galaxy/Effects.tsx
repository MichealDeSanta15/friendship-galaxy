import { Bloom, ChromaticAberration, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import { useMemo } from 'react';
import * as THREE from 'three';
import { useGalaxyStore } from '../../store/useGalaxyStore';

export function Effects() {
  const reducedMotion = useGalaxyStore((s) => s.reducedMotion);
  const bloomIntensity = useGalaxyStore((s) => s.shader.bloomIntensity);
  const offset = useMemo(() => new THREE.Vector2(0.00055, 0.00055), []);

  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom
        intensity={reducedMotion ? Math.min(0.5, bloomIntensity) : bloomIntensity}
        luminanceThreshold={0.18}
        luminanceSmoothing={0.9}
        mipmapBlur
      />
      <ChromaticAberration offset={offset} radialModulation modulationOffset={0.25} />
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.04} />
      <Vignette eskil={false} offset={0.12} darkness={0.72} />
    </EffectComposer>
  );
}
