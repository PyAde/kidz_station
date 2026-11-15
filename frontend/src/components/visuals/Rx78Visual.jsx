import { useEffect, useRef, useState } from 'react';
import fallback from '../../assets/images/hero/rx78-crop-desain.png';
import AssetImage from '../common/AssetImage.jsx';
import { createWebGLRenderer } from '../../visuals/rx78/webglRenderer.js';
import { createSoftwareRenderer } from '../../visuals/rx78/softwareRenderer.js';
import { createMotionController } from '../../visuals/rx78/motion.js';

export default function Rx78Visual() {
  const canvas = useRef(null);
  const controller = useRef(null);
  const [requestedMode, setRequestedMode] = useState('webgl');
  const [rendererMode, setRendererMode] = useState('loading');
  const [enabled, setEnabled] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  useEffect(() => {
    if (requestedMode === 'image') return;
    const element = canvas.current;
    let motion, renderer;
    const lost = (event) => { event.preventDefault(); setRequestedMode('software'); };
    element.addEventListener('webglcontextlost', lost);
    try {
      renderer = requestedMode === 'webgl' ? createWebGLRenderer(element) || createSoftwareRenderer(element) : createSoftwareRenderer(element);
      setRendererMode(renderer.gpu ? 'webgl' : 'software');
      motion = createMotionController(element, renderer, { enabled: enabledRef.current, onPreferenceChange: setEnabled });
      controller.current = motion;
    } catch {
      renderer?.dispose();
      setRequestedMode(requestedMode === 'webgl' ? 'software' : 'image');
    }
    return () => {
      element.removeEventListener('webglcontextlost', lost);
      motion?.dispose();
      controller.current = null;
    };
  }, [requestedMode]);
  useEffect(() => { controller.current?.setEnabled(enabled); }, [enabled]);
  return <section className="stage" aria-label="Kepala SD RX-78 dengan helm berongga" data-figma-node="362:3086" data-renderer={requestedMode === 'image' ? 'image' : rendererMode}>
    <div className="stage-top"><span className="pill">MEET YOUR PLAYMATE</span><span className="edition">RX-78-2 / SD</span></div>
    <div className="float">{requestedMode === 'image'
      ? <><AssetImage src={fallback} alt="Pratinjau statis RX-78" eager /><p role="status" className="visual-fallback-note">Visual 3D tidak tersedia di perangkat ini. Katalog tetap dapat dibuka.</p></>
      : <canvas key={requestedMode} ref={canvas} className="rx78-canvas" tabIndex="0" role="img" aria-label="Kepala 3D RX-78 berongga. Seret untuk melihat sisi lain atau gunakan tombol panah. Home mengembalikan posisi." />}</div>
    <div className="stage-bottom"><span>Halo, penjelajah kecil!</span></div>
    {rendererMode === 'software' && requestedMode !== 'image' && <p className="visual-fallback-note" role="status">Mode kompatibilitas · geometry 3D dirender melalui Canvas 2D.</p>}
  </section>;
}
