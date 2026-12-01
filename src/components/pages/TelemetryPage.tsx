import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useGalaxyStore } from '../../store/useGalaxyStore';
import { constellationEdges } from '../../lib/galaxy';
import { galaxyApi } from '../../lib/api';
import { ScrambleText } from '../ui/ScrambleText';

export function TelemetryPage() {
  const groups = useGalaxyStore((s) => s.groups);
  const people = useGalaxyStore((s) => s.people);
  const moments = useGalaxyStore((s) => s.moments);
  const syncStatus = useGalaxyStore((s) => s.syncStatus);
  const backendLatencyMs = useGalaxyStore((s) => s.backendLatencyMs);
  const hydrateFromBackend = useGalaxyStore((s) => s.hydrateFromBackend);
  const focusPerson = useGalaxyStore((s) => s.focusPerson);

  const [healthInfo, setHealthInfo] = useState<{ status: string; uptimeMs: number; latencyMs: number } | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const pingBackend = async () => {
    try {
      const { data, latencyMs } = await galaxyApi.health();
      setHealthInfo({ status: data.status, uptimeMs: data.uptimeMs, latencyMs });
      await hydrateFromBackend();
    } catch {
      setHealthInfo({ status: 'unreachable', uptimeMs: 0, latencyMs: 0 });
    }
  };

  // Compute procedural 2D SVG projection of 3D galaxy coordinates
  const svgGraph = useMemo(() => {
    const groupMap = new Map(groups.map((g) => [g.id, g]));
    const W = 760;
    const H = 380;
    const proj = (x: number, y: number, z: number) => ({
      sx: W / 2 + x * 12 + z * 3.2,
      sy: H / 2 - y * 11 + z * 2.4,
    });

    const nodes = people.map((p) => {
      const { sx, sy } = proj(p.x, p.y, p.z);
      return { person: p, group: groupMap.get(p.groupId), sx, sy };
    });

    const edges: Array<{ x1: number; y1: number; x2: number; y2: number; color: string; key: string }> = [];
    for (const g of groups) {
      const members = nodes.filter((n) => n.person.groupId === g.id);
      const pts = members.map((m) => [m.person.x, m.person.y, m.person.z] as [number, number, number]);
      for (const [a, b] of constellationEdges(pts)) {
        const na = members[a];
        const nb = members[b];
        if (na && nb) {
          edges.push({ x1: na.sx, y1: na.sy, x2: nb.sx, y2: nb.sy, color: g.color, key: `${g.id}-${a}-${b}` });
        }
      }
    }

    return { W, H, nodes, edges };
  }, [groups, people]);

  const closenessBuckets = useMemo(() => {
    return [5, 4, 3, 2, 1].map((tier) => ({
      tier,
      count: people.filter((p) => p.closeness === tier).length,
    }));
  }, [people]);

  const eraBuckets = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of people) {
      const key = p.metAt?.trim() || 'Unknown';
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [people]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="page-scroll"
    >
      <div className="page-container">
        <section className="page-section">
          <div className="eyebrow">04 // SPATIAL TELEMETRY &amp; TOPOLOGY</div>
          <div className="hero-split">
            <div>
              <h1 className="display-title">
                <ScrambleText text="NETWORK" />
                <span className="display-accent"> TELEMETRY</span>
              </h1>
              <p className="lead-copy">
                Live spatial graph projection, constellation density metrics, and real-time persistence telemetry from the Node REST backend.
              </p>
            </div>
            <div className="kpi-grid">
              <div className="kpi-card">
                <span className="kpi-label">API STATUS</span>
                <span className="kpi-value" style={{ fontSize: '1.5rem', textTransform: 'uppercase' }}>{syncStatus}</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">ROUNDTRIP</span>
                <span className="kpi-value">{healthInfo?.latencyMs ?? backendLatencyMs ?? '—'}<small>ms</small></span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">GRAPH EDGES</span>
                <span className="kpi-value">{svgGraph.edges.length}</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">SIGNALS</span>
                <span className="kpi-value">{moments.length}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Section 02: Procedural SVG Vector Projection */}
        <section className="page-section">
          <div className="section-head">
            <div>
              <div className="eyebrow">ORTHOGRAPHIC RADAR</div>
              <h2 className="section-title">Procedural Constellation Topology</h2>
            </div>
            <button className="btn btn-sm btn-primary" data-cursor="PING" onClick={() => void pingBackend()}>
              Ping Backend Health
            </button>
          </div>

          <div className="panel radar-box">
            <svg viewBox={`0 0 ${svgGraph.W} ${svgGraph.H}`} className="radar-svg">
              <defs>
                <pattern id="radar-grid" width="38" height="38" patternUnits="userSpaceOnUse">
                  <path d="M 38 0 L 0 0 0 38" fill="none" stroke="rgba(255,255,255,0.045)" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width={svgGraph.W} height={svgGraph.H} fill="url(#radar-grid)" />
              <circle cx={svgGraph.W / 2} cy={svgGraph.H / 2} r="90" fill="none" stroke="rgba(143,211,255,0.12)" strokeDasharray="4 6" />
              <circle cx={svgGraph.W / 2} cy={svgGraph.H / 2} r="175" fill="none" stroke="rgba(201,164,255,0.1)" strokeDasharray="3 8" />
              <line x1="0" y1={svgGraph.H / 2} x2={svgGraph.W} y2={svgGraph.H / 2} stroke="rgba(255,255,255,0.06)" />
              <line x1={svgGraph.W / 2} y1="0" x2={svgGraph.W / 2} y2={svgGraph.H} stroke="rgba(255,255,255,0.06)" />

              {svgGraph.edges.map((e) => (
                <line key={e.key} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke={e.color} strokeOpacity="0.35" strokeWidth="1.2" />
              ))}

              {svgGraph.nodes.map(({ person, group, sx, sy }) => {
                const active = hoveredId === person.id;
                const color = group?.color || '#8fd3ff';
                return (
                  <g
                    key={person.id}
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={() => setHoveredId(person.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={() => focusPerson(person.id)}
                  >
                    <circle cx={sx} cy={sy} r={active ? 10 : 3 + person.closeness * 1.1} fill={color} fillOpacity={active ? 0.35 : 0.16} />
                    <circle cx={sx} cy={sy} r={active ? 4.5 : 2 + person.closeness * 0.6} fill={color} />
                    {(active || person.closeness >= 5) && (
                      <text x={sx + 8} y={sy + 3} fill="rgba(245,247,255,0.88)" fontSize="10" fontFamily="Space Grotesk, sans-serif">
                        {person.name}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
            {healthInfo && (
              <div className="radar-footer mono-tag">
                HEALTH: {healthInfo.status.toUpperCase()} · UPTIME: {Math.round(healthInfo.uptimeMs / 1000)}s · LATENCY: {healthInfo.latencyMs}ms · CLICK ANY NODE TO WARP
              </div>
            )}
          </div>
        </section>

        {/* Section 03: Resonance & Era Breakdown */}
        <section className="page-section">
          <div className="two-col">
            <div className="panel" style={{ padding: 24, borderRadius: 20 }}>
              <div className="eyebrow">CLOSENESS SPECTRUM</div>
              <h3 className="section-title" style={{ marginBottom: 18 }}>Resonance Distribution</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {closenessBuckets.map(({ tier, count }) => {
                  const pct = people.length ? Math.round((count / people.length) * 100) : 0;
                  return (
                    <div key={tier} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 48px', gap: 12, alignItems: 'center' }}>
                      <span className="mono-tag">{'★'.repeat(tier)}</span>
                      <div className="sector-bar" style={{ margin: 0 }}>
                        <div className="sector-bar-fill" style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #8fd3ff, #c9a4ff)' }} />
                      </div>
                      <span className="mono-tag" style={{ textAlign: 'right' }}>{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="panel" style={{ padding: 24, borderRadius: 20 }}>
              <div className="eyebrow">TEMPORAL COHORTS</div>
              <h3 className="section-title" style={{ marginBottom: 18 }}>Origin Timeline</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {eraBuckets.map(([era, count]) => {
                  const pct = people.length ? Math.round((count / people.length) * 100) : 0;
                  return (
                    <div key={era} style={{ display: 'grid', gridTemplateColumns: '95px 1fr 48px', gap: 12, alignItems: 'center' }}>
                      <span className="mono-tag">{era}</span>
                      <div className="sector-bar" style={{ margin: 0 }}>
                        <div className="sector-bar-fill" style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #7cf4c6, #8fd3ff)' }} />
                      </div>
                      <span className="mono-tag" style={{ textAlign: 'right' }}>{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>
    </motion.div>
  );
}
