import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { CameraAccess, ScannerProps } from './Scanner';

let stream: MediaStream | null = null;
const stopCamera = () => {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
};

export function useCameraAccess(): CameraAccess {
  const [state, setState] = useState<'ask' | 'granted' | 'blocked'>('ask');
  const live = useRef(true);
  const request = useCallback(async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } });
      if (!live.current) return s.getTracks().forEach((t) => t.stop());
      stopCamera();
      stream = s;
      setState('granted');
    } catch {
      if (live.current) setState('blocked');
    }
  }, []);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      stopCamera();
    };
  }, []);
  return { granted: state === 'granted', blocked: state === 'blocked', request };
}

/** Safari has no built-in QR reader, so frames are read here, on the phone. Nothing is uploaded or kept. */
export function Scanner({ active, torch, onScan, onTorchAvailable }: ScannerProps) {
  const video = useRef<HTMLVideoElement>(null);
  const report = useRef(onScan);
  useEffect(() => {
    report.current = onScan;
  });

  useEffect(() => {
    const el = video.current;
    if (!el || !stream) return;
    el.srcObject = stream;
    el.play().catch(() => {});
    const caps = stream.getVideoTracks()[0]?.getCapabilities?.() as { torch?: boolean } | undefined;
    onTorchAvailable?.(!!caps?.torch);
  }, [onTorchAvailable]);

  useEffect(() => {
    stream
      ?.getVideoTracks()[0]
      ?.applyConstraints({ advanced: [{ torch } as MediaTrackConstraintSet] })
      .catch(() => {});
  }, [torch]);

  useEffect(() => {
    if (!active) return;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    let jsQR: typeof import('jsqr').default | undefined;
    const load = () => void import('jsqr').then((m) => (jsQR = m.default)).catch(() => setTimeout(load, 1000));
    load();
    const t = setInterval(() => {
      const el = video.current;
      if (!jsQR || !el || !el.videoWidth) return;
      const k = Math.min(1, 640 / Math.max(el.videoWidth, el.videoHeight));
      const w = (canvas.width = Math.round(el.videoWidth * k));
      const h = (canvas.height = Math.round(el.videoHeight * k));
      ctx.drawImage(el, 0, 0, w, h);
      const hit = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
      if (hit?.data) report.current(hit.data);
    }, 160);
    return () => clearInterval(t);
  }, [active]);

  return <video ref={video} muted playsInline autoPlay aria-hidden style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />;
}
