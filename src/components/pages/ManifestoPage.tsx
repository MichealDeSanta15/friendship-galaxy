import { useState } from 'react';
import { motion } from 'framer-motion';
import { useGalaxyStore } from '../../store/useGalaxyStore';
import { ScrambleText } from '../ui/ScrambleText';

export function ManifestoPage() {
  const shader = useGalaxyStore((s) => s.shader);
  const updateShader = useGalaxyStore((s) => s.updateShader);
  const resetShader = useGalaxyStore((s) => s.resetShader);
  const groups = useGalaxyStore((s) => s.groups);
  const people = useGalaxyStore((s) => s.people);
  const moments = useGalaxyStore((s) => s.moments);
  const syncStatus = useGalaxyStore((s) => s.syncStatus);
  const resetDemo = useGalaxyStore((s) => s.resetDemo);
  const setRoute = useGalaxyStore((s) => s.setRoute);

  const [apiPreview, setApiPreview] = useState<string>('');
  const [loadingApi, setLoadingApi] = useState(false);

  const inspectEndpoint = async (endpoint: string) => {
    setLoadingApi(true);
    try {
      const res = await fetch(endpoint);
      const json = await res.json();
      setApiPreview(JSON.stringify(json, null, 2).slice(0, 1800));
    } catch (err) {
      setApiPreview(`Error querying ${endpoint}: ${err instanceof Error ? err.message : 'Offline'}`);
    } finally {
      setLoadingApi(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="page-scroll"
    >
      <div className="page-container">
        {/* Section 01: Editorial Manifesto */}
        <section className="page-section">
          <div className="eyebrow">05 // SPATIAL LAB &amp; ARCHITECTURE</div>
          <h1 className="display-title">
            <ScrambleText text="PROCEDURAL" />
            <span className="display-accent"> ENGINE</span>
          </h1>
          <div className="manifesto-cols">
            <p className="lead-copy">
              Zero bitmaps. Zero screenshots. Every surface in Friendship Galaxy is synthesized live on the GPU via custom GLSL fractional Brownian motion shaders, Fresnel iridescence, additive particle fields, and WebGL post-processing.
            </p>
            <p className="lead-copy">
              Built like an interactive WebGL studio piece: tactile WebAudio synthesis, precision coordinate reticle, deterministic Fibonacci-sphere constellation layouts, and a local Node persistence layer.
            </p>
          </div>
        </section>

        {/* Section 02: Live GLSL Shader & Post-FX Lab */}
        <section className="page-section">
          <div className="section-head">
            <div>
              <div className="eyebrow">REAL-TIME GPU UNIFORMS</div>
              <h2 className="section-title">Shader &amp; Post-Processing Lab</h2>
            </div>
            <div className="toolbar-row">
              <button className="btn btn-sm" onClick={resetShader}>Reset Uniforms</button>
              <button className="btn btn-sm btn-primary" data-cursor="VIEW" onClick={() => setRoute('galaxy')}>View Fullscreen 3D →</button>
            </div>
          </div>

          <div className="lab-grid">
            <div className="panel lab-card">
              <div className="lab-head">
                <span className="mono-tag">uBloomIntensity</span>
                <span className="mono-tag">{shader.bloomIntensity.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={2.0}
                step={0.05}
                value={shader.bloomIntensity}
                onChange={(e) => updateShader({ bloomIntensity: Number(e.target.value) })}
              />
              <div className="lab-desc">Controls mipmap HDR bloom threshold luminance energy across stars and core plasma.</div>
            </div>

            <div className="panel lab-card">
              <div className="lab-head">
                <span className="mono-tag">uCoreSpeed</span>
                <span className="mono-tag">{shader.coreSpeed.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={3.0}
                step={0.1}
                value={shader.coreSpeed}
                onChange={(e) => updateShader({ coreSpeed: Number(e.target.value) })}
              />
              <div className="lab-desc">Modulates vertex displacement phase and gyroscope ring angular velocity.</div>
            </div>

            <div className="panel lab-card">
              <div className="lab-head">
                <span className="mono-tag">uNoiseScale</span>
                <span className="mono-tag">{shader.noiseScale.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={3.2}
                step={0.05}
                value={shader.noiseScale}
                onChange={(e) => updateShader({ noiseScale: Number(e.target.value) })}
              />
              <div className="lab-desc">Adjusts 4-octave 3D FBM spatial frequency inside the singularity vertex shader.</div>
            </div>

            <div className="panel lab-card">
              <div className="lab-head">
                <span className="mono-tag">uHueShift</span>
                <span className="mono-tag">{shader.hueShift.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={shader.hueShift}
                onChange={(e) => updateShader({ hueShift: Number(e.target.value) })}
              />
              <div className="lab-desc">Rotates cosine chromatic palette phase across the Fresnel rim shader.</div>
            </div>
          </div>

          <div style={{ marginTop: 14, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button
              className={`btn btn-sm ${shader.warpField ? 'btn-primary' : ''}`}
              onClick={() => updateShader({ warpField: !shader.warpField })}
            >
              Singularity Expansion: {shader.warpField ? 'ENGAGED' : 'COMPACT'}
            </button>
          </div>
        </section>

        {/* Section 03: Minimal Backend API Inspector */}
        <section className="page-section">
          <div className="section-head">
            <div>
              <div className="eyebrow">PERSISTENCE LAYER · STATUS: {syncStatus.toUpperCase()}</div>
              <h2 className="section-title">Minimal Node Backend Inspector</h2>
            </div>
            <button
              className="btn btn-sm btn-danger"
              onClick={() => { if (window.confirm('Reset backend & local state to seeded demo data?')) resetDemo(); }}
            >
              Reset Seed Data
            </button>
          </div>

          <div className="panel" style={{ padding: 22, borderRadius: 20 }}>
            <div className="toolbar-row" style={{ marginBottom: 16 }}>
              <button className="btn btn-sm" onClick={() => void inspectEndpoint('/api/health')}>GET /api/health</button>
              <button className="btn btn-sm" onClick={() => void inspectEndpoint('/api/galaxy')}>GET /api/galaxy</button>
              <span className="mono-tag" style={{ marginLeft: 'auto' }}>
                STORE: {people.length} stars · {groups.length} groups · {moments.length} moments
              </span>
            </div>
            <pre className="code-box">
              {loadingApi
                ? '// Fetching live payload from /api...'
                : apiPreview || '// Click an endpoint above to inspect the live JSON response from server/index.mjs (persisted in server/data/galaxy.json).'}
            </pre>
          </div>
        </section>
      </div>
    </motion.div>
  );
}
