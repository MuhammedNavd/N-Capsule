import { useEffect, useMemo, useRef, useState } from 'react';
import { compute, diagnose, serializeConfig, DEFAULT_CONFIG, type SimConfig, type Protocol } from '../lib/model';
import { probeUrl, type ProbeResult } from '../lib/probe';
import { Diagram } from './Diagram';
import { Icon } from './Icon';

type Props = {
  cfg: SimConfig;
  setCfg: (c: SimConfig) => void;
};

type Preset = { id: string; label: string; note: string; config: SimConfig };

/** Snap a measured RTT onto the slider's 10–300 ms, 5 ms grid. */
const snapRtt = (n: number) => Math.min(300, Math.max(10, Math.round(n / 5) * 5));

const FALLBACK_PRESETS: Preset[] = [
  { id: 'baseline', label: 'Baseline', note: '30 ms RTT · cold DNS', config: { ...DEFAULT_CONFIG } },
  { id: 'warm', label: 'Warm DNS', note: 'TTL hit · 0 ms lookup', config: { ...DEFAULT_CONFIG, dnsCache: true } },
  { id: 'slow-query', label: 'Slow query', note: 'unindexed scan · 400 ms', config: { ...DEFAULT_CONFIG, db: 400 } },
  { id: 'distant', label: 'Cross-ocean', note: 'Sydney → Virginia', config: { ...DEFAULT_CONFIG, rtt: 200 } },
  { id: 'http1', label: 'HTTP/1.1 assets', note: '6 connections · queued', config: { ...DEFAULT_CONFIG, protocol: 'http1' } },
];

export function Simulator({ cfg, setCfg }: Props) {
  const [presets, setPresets] = useState<Preset[]>(FALLBACK_PRESETS);
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState('https://example.com');
  const [probing, setProbing] = useState(false);
  const [probe, setProbe] = useState<ProbeResult | null>(null);
  const [progress, setProgress] = useState(0);
  const progressRef = useRef(0);

  useEffect(() => {
    const base = import.meta.env.BASE_URL || '/';
    fetch(`${base}api/n-capsule.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('no endpoint'))))
      .then((d: { presets?: Preset[] }) => {
        if (d.presets && d.presets.length) setPresets(d.presets);
      })
      .catch(() => setPresets(FALLBACK_PRESETS));
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let lastPaint = last - 34;
    const loop = (now: number) => {
      const dt = now - last;
      last = now;
      progressRef.current = (progressRef.current + dt / 3400) % 1;
      // Repaint at ~30 fps instead of re-rendering the whole sim every frame.
      if (now - lastPaint >= 33) {
        lastPaint = now;
        setProgress(progressRef.current);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);

  const m = useMemo(() => compute(cfg), [cfg]);
  const dx = useMemo(() => diagnose(cfg, m), [cfg, m]);
  const probeRtt = probe && probe.ok ? snapRtt(probe.rtt) : null;
  const probePreview = probeRtt !== null && probeRtt !== cfg.rtt ? compute({ ...cfg, rtt: probeRtt }) : null;

  const shareUrl = `${location.origin}${location.pathname}#/n-capsule/sim?${serializeConfig(cfg)}`;

  const active = useMemo(() => {
    const out: string[] = ['browser>transport', 'transport>server', 'server>transport', 'transport>browser', 'server>db', 'db>server'];
    if (!cfg.dnsCache) out.push('browser>dns', 'dns>browser');
    if (cfg.assets > 0) out.push('browser>edge', 'edge>browser');
    if (cfg.cdn) out.push('server>edge');
    return out;
  }, [cfg.dnsCache, cfg.assets, cfg.cdn]);

  const subtitles = {
    browser: `user · ${cfg.rtt} ms rtt`,
    dns: cfg.dnsCache ? 'ttl cache · 0 ms' : 'resolver · 20 ms',
    transport: `${m.handshakeRtts} rtt · ${Math.round(m.handshake)} ms`,
    server: `app · ${cfg.app} ms`,
    db: `${cfg.db > 100 ? 'table scan' : 'indexed'} · ${Math.round(cfg.db)} ms`,
    edge: `${cfg.assets} assets · ${Math.round(m.assets)} ms`,
  };

  const max = Math.max(...m.stages.map((s) => s.ms), 1);
  const pct = (n: number) => Math.round((n / m.ready) * 100);

  const apply = (patch: Partial<SimConfig>) => setCfg({ ...cfg, ...patch });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      return;
    } catch {
      /* clipboard permission can be denied in previews */
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = shareUrl;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      setCopied(ok);
    } catch {
      setCopied(false);
    }
  };

  const runProbe = async () => {
    setProbing(true);
    setProbe(null);
    const res = await probeUrl(url);
    setProbe(res);
    setProbing(false);
  };

  return (
    <div className="sim">
      <aside className="panel sim-left">
        <div className="panel-head">
          <span className="panel-title">Controls</span>
          <span className="tiny live-dot">live</span>
        </div>

        <div className="ctrl-scroll">
          <div className="ctrl-block">
            <div className="field-head">
              <span>Presets</span>
              <span className="tiny">5 scenarios</span>
            </div>
            <div className="preset-grid">
              {presets.map((p) => {
                const on =
                  p.config.rtt === cfg.rtt &&
                  p.config.db === cfg.db &&
                  p.config.protocol === cfg.protocol &&
                  p.config.cdn === cfg.cdn &&
                  p.config.assets === cfg.assets &&
                  p.config.dnsCache === cfg.dnsCache;
                return (
                  <button key={p.id} className="preset" data-active={on} onClick={() => setCfg({ ...DEFAULT_CONFIG, ...p.config })}>
                    <b>{p.label}</b>
                    <span>{p.note}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label className="field">
            <span className="field-head">
              <span>User RTT</span>
              <b>{cfg.rtt} ms</b>
            </span>
            <input type="range" min={10} max={300} step={5} value={cfg.rtt} onChange={(e) => apply({ rtt: Number(e.target.value) })} />
            <span className="field-scale">
              <span>same rack</span>
              <span>other continent</span>
            </span>
          </label>

          <label className="field">
            <span className="field-head">
              <span>DB query time</span>
              <b>{cfg.db} ms</b>
            </span>
            <input type="range" min={5} max={600} step={5} value={cfg.db} onChange={(e) => apply({ db: Number(e.target.value) })} />
            <span className="field-scale">
              <span>indexed</span>
              <span>table scan</span>
            </span>
          </label>

          <label className="field">
            <span className="field-head">
              <span>Sub-resources</span>
              <b>{cfg.assets} files</b>
            </span>
            <input type="range" min={0} max={120} step={1} value={cfg.assets} onChange={(e) => apply({ assets: Number(e.target.value) })} />
          </label>

          <div className="field">
            <span className="field-head">
              <span>Protocol</span>
              <span className="tiny">{cfg.protocol === 'http1' ? '6 connections' : cfg.protocol === 'h2' ? 'multiplexed' : '0-RTT capable'}</span>
            </span>
            <div className="seg seg--sm">
              {(['http1', 'h2', 'h3'] as Protocol[]).map((p) => (
                <button key={p} data-active={cfg.protocol === p} onClick={() => apply({ protocol: p })}>
                  {p === 'http1' ? 'HTTP/1.1' : p.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="toggles">
            <button className="toggle" data-on={cfg.dnsCache} onClick={() => apply({ dnsCache: !cfg.dnsCache })}>
              <span>
                <b>DNS cache</b>
                <i className="toggle-sub">TTL hit skips the resolver</i>
              </span>
              <i className="switch" />
            </button>
            <button className="toggle" data-on={cfg.cdn} onClick={() => apply({ cdn: !cfg.cdn })}>
              <span>
                <b>CDN edge</b>
                <i className="toggle-sub">TLS + HTML terminate nearby</i>
              </span>
              <i className="switch" />
            </button>
          </div>

          <div className="probe">
            <div className="probe-head">
              <Icon name="pulse" size={14} />
              <span>Live URL check</span>
              <span className="tiny">browser-side</span>
            </div>
            <div className="probe-row">
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') runProbe();
                }}
              />
              <button className="btn btn--sm" onClick={runProbe} disabled={probing}>
                {probing ? '…' : 'Check'}
              </button>
            </div>
            {probe && probe.ok && (
              <div className="probe-out">
                <div className="probe-line">
                  <span>reached</span>
                  <b>{probe.wall} ms wall</b>
                </div>
                <div className="probe-line">
                  <span>measured rtt</span>
                  <b>≈ {probe.rtt} ms</b>
                </div>
                <button
                  className="probe-apply"
                  onClick={() => probeRtt !== null && apply({ rtt: probeRtt })}
                  disabled={probeRtt === null || probeRtt === cfg.rtt}
                >
                  <Icon name={probeRtt === cfg.rtt ? 'check' : 'bolt'} size={11} />
                  {probeRtt === cfg.rtt ? `sim already at ${cfg.rtt} ms` : `use ${probeRtt} ms in sim`}
                </button>
                {probePreview && (
                  <p className="tiny">
                    At {probeRtt} ms RTT the model predicts {Math.round(probePreview.full)} ms full load.
                  </p>
                )}
                <div className="probe-phases">
                  {(['dns', 'tcp', 'tls', 'ttfb'] as const).map((k) => (
                    <span key={k}>
                      {k.toUpperCase()} <b>{probe.phases[k] === null ? '—' : `${probe.phases[k]} ms`}</b>
                    </span>
                  ))}
                </div>
                <p className="tiny">{probe.detail}</p>
              </div>
            )}
            {probe && !probe.ok && <p className="probe-err">{probe.error}</p>}
            <p className="tiny probe-note">Runs from this browser only, then feeds the RTT slider. No server-side edge probes, no private hosts.</p>
          </div>
        </div>

        <div className="ctrl-foot">
          <button className="btn btn--solid" onClick={copy}>
            <Icon name={copied ? 'check' : 'copy'} size={13} /> {copied ? 'Copied' : 'Copy share link'}
          </button>
          <button className="btn" onClick={() => setCfg({ ...DEFAULT_CONFIG })} aria-label="Reset simulator">
            <Icon name="reset" size={13} /> Reset
          </button>
          <span className="endpoint">presets from /api/n-capsule.json</span>
        </div>
      </aside>

      <div className="sim-right">
        <section className="panel sim-stage">
          <div className="panel-head">
            <span className="panel-title">Live topology</span>
            <span className="tiny">
              {cfg.dnsCache ? 'dns warm' : 'dns cold'} · {cfg.protocol} · {cfg.cdn ? 'edge on' : 'origin only'}
            </span>
            <span className="big-pill">{Math.round(m.full)} ms</span>
          </div>
          <div className="sim-canvas">
            <Diagram active={active} progress={progress} running subtitles={subtitles} compact />
          </div>
          <div className="panel-foot">
            <span>
              <i className="dot dot--hot" /> packet in flight
            </span>
            <span>
              <i className="dot dot--line" /> idle path
            </span>
            <span className="foot-spacer" />
            <span className="mono-dim">share state lives in the URL hash</span>
          </div>
        </section>

        <div className="sim-bottom">
          <section className="panel wf">
            <div className="panel-head">
              <span className="panel-title">Where the time went</span>
              <span className="tiny">{Math.round(m.ready)} ms page ready</span>
            </div>
            <div className="wf-wrap">
              <div className="wf-rows">
                {m.stages.map((s) => (
                  <div className="wf-row" key={s.key}>
                    <div className="wf-label">
                      <span>{s.label}</span>
                      <i>{s.hint}</i>
                    </div>
                    <div className="wf-bar">
                      <i
                        style={{
                          width: `${Math.max(2, (s.ms / max) * 100)}%`,
                          background: s.kind === 'compute' ? 'var(--tone-amber)' : 'var(--tone-blue)',
                        }}
                      />
                    </div>
                    <b className="wf-ms">{Math.round(s.ms)}</b>
                  </div>
                ))}
              </div>

              <div className="wf-summary">
                <div className="stack-head">
                  <span>network {Math.round(m.networkShare * 100)}%</span>
                  <span>compute {Math.round((m.compute / m.ready) * 100)}%</span>
                </div>
                <div className="stack">
                  <i style={{ width: `${m.networkShare * 100}%`, background: 'var(--tone-blue)' }} />
                  <i style={{ width: `${(m.compute / m.ready) * 100}%`, background: 'var(--tone-amber)' }} />
                </div>
                <div className="wf-totals">
                  <div>
                    <span>page ready</span>
                    <b>{Math.round(m.ready)} ms</b>
                  </div>
                  <div>
                    <span>full load</span>
                    <b>{Math.round(m.full)} ms</b>
                  </div>
                  <div>
                    <span>network</span>
                    <b>{Math.round(m.network)} ms</b>
                  </div>
                  <div>
                    <span>compute</span>
                    <b>{Math.round(m.compute)} ms</b>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className={`panel diag tone-${dx.tone}`}>
            <div className="panel-head">
              <span className="panel-title">Diagnosis</span>
              <span className={`badge badge--${dx.tone}`}>{dx.tone === 'green' ? 'healthy' : 'bottleneck'}</span>
            </div>
            <div className="diag-body">
              <span className="kicker">{dx.label}</span>
              <h3>{dx.title}</h3>
              <p>{dx.body}</p>
              <div className="fixes">
                {dx.fixes.map((f) => (
                  <span key={f}>
                    <Icon name="bolt" size={10} /> {f}
                  </span>
                ))}
              </div>
              <div className="diag-foot">
                <span className="mono-dim">share</span>
                <code>#/n-capsule/sim</code>
                <span className="mono-dim">{pct(m.download)}% download</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
