'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { MascotScene } from '@/lib/mascot/scene';

function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}
function motionSnapshot() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

export function MascotStudio() {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<MascotScene | null>(null);
  const [playing, setPlaying] = useState(true);
  const [reference, setReference] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [revision, setRevision] = useState(0);
  const [exportStatus, setExportStatus] = useState<'idle' | 'saving' | 'error'>('idle');
  const reducedMotion = useSyncExternalStore(subscribeMotion, motionSnapshot, () => true);

  useEffect(() => {
    let disposed = false;
    const element = host.current;
    if (!element) return;
    import('@/lib/mascot/scene').then(({ createScene }) => {
      if (disposed) return;
      scene.current = createScene(element, () => setStatus('error'));
      setStatus('ready');
    }).catch(() => { if (!disposed) setStatus('error'); });
    return () => { disposed = true; scene.current?.dispose(); scene.current = null; };
  }, [revision]);

  useEffect(() => { scene.current?.setPlaying(playing, reducedMotion); }, [playing, reducedMotion, status]);

  async function downloadModel() {
    if (!scene.current) return;
    setExportStatus('saving');
    try {
      const buffer = await scene.current.exportModel();
      const url = URL.createObjectURL(new Blob([buffer], { type: 'model/gltf-binary' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'forever-grateful-mascot-concept.glb';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportStatus('idle');
    } catch { setExportStatus('error'); }
  }

  return (
    <main className="studio">
      <header className="masthead">
        <Link className="wordmark" href="/" aria-label="Forever Grateful home">forever<br /><span>grateful.</span></Link>
        <div className="edition"><span className="status-dot" /> WICKLOW, IRELAND <span className="edition-separator">/</span> CHARACTER STUDY 001</div>
        <span className="header-mark" aria-hidden="true">✳</span>
      </header>

      <section className={`workbench ${reference ? 'is-comparing' : ''}`} aria-labelledby="study-title">
        <div className="intro">
          <p className="eyebrow">A LITTLE CHARACTER. A LOT OF FEELING.</p>
          <h1 id="study-title">Stay{' '}<br /><em>grateful.</em></h1>
          <p className="intro-copy">From a line on fabric{' '}<br />to a life of its own.</p>
          <button className={`reference-toggle ${reference ? 'selected' : ''}`} type="button" onClick={() => setReference(!reference)} aria-pressed={reference} aria-controls="reference-panel">
            <span className="button-cross" aria-hidden="true">{reference ? '−' : '+'}</span> {reference ? 'Hide original' : 'See the original'}
          </button>
          <button className="download-model" type="button" disabled={status !== 'ready' || exportStatus === 'saving'} onClick={downloadModel}>{exportStatus === 'saving' ? 'Preparing model…' : 'Download 3D concept'} <span aria-hidden="true">↓</span></button>
          {exportStatus === 'error' && <p role="alert" className="export-error">Export failed. Please try again.</p>}
        </div>

        <div className="scene-frame">
          <span className="scene-label">FIG. 01 <span>/</span> THE FLOAT</span>
          <div ref={host} className="canvas-host" aria-label="Interactive 3D Forever Grateful mascot" />
          {status !== 'ready' && <div className="scene-message" role="status">
            {status === 'loading' ? <><span className="loading-orbit" /> Bringing the character to life</> : <>
              <p>The 3D preview couldn’t start.</p><p>You can still open the original photograph.</p>
              <button type="button" onClick={() => { setStatus('loading'); setRevision(revision + 1); }}>Try again</button>
            </>}
          </div>}
          <div className="scene-caption"><span className="caption-star" aria-hidden="true">✳</span><span>MADE OF GRATITUDE.<br />A WORK IN MOTION.</span></div>
          <span className="drag-hint">DRAG TO EXPLORE <span aria-hidden="true">↔</span></span>
        </div>

        <aside id="reference-panel" className="reference-panel" hidden={!reference}>
          <div className="reference-heading"><span>THE ORIGINAL</span><span>↙ 001</span></div>
          <Image src="/mascot-reference.webp" width={1200} height={1600} alt="Original cream line-art mascot printed on forest-green fabric: slouchy beanie, raised hands, broad smile and large shoe soles facing forward." />
          <p>The supplied print is our reference.<br />Depth and hidden surfaces are interpreted.</p>
        </aside>
      </section>

      <footer className="studio-footer">
        <div className="study-info"><span className="tiny-label">MATERIAL STUDY</span><span>01 — Cream vinyl</span></div>
        <div className="scene-controls" aria-label="3D scene controls">
          <button type="button" disabled={status !== 'ready' || reducedMotion} onClick={() => setPlaying(!playing)} aria-pressed={!playing} aria-label={playing ? 'Pause animation' : 'Play animation'}>
            <span aria-hidden="true">{playing && !reducedMotion ? 'Ⅱ' : '▷'}</span> {reducedMotion ? 'Motion reduced' : playing ? 'Pause motion' : 'Play motion'}
          </button>
          <span className="control-divider" />
          <button type="button" disabled={status !== 'ready'} onClick={() => scene.current?.reset()}><span aria-hidden="true">↺</span> Reset view</button>
        </div>
        <p className="footer-note">A FOREVER GRATEFUL EXPERIMENT<br /><span>Interactive concept · September 2026</span></p>
      </footer>
      <p className="accessibility-note">Focus the character and use arrow keys to rotate. Press Home to reset.</p>
    </main>
  );
}
