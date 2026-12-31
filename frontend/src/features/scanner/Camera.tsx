import { useEffect, useRef, useState } from 'react';
import { Icon } from '../../components/ui';

type Detector = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
export function Camera({ receive }: { receive: (v: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, notify] = useState(''),
    [enabled, start] = useState(false);
  const callback = useRef(receive);
  callback.current = receive;
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false,
      stream: MediaStream | undefined,
      timer: number;
    function stop() {
      stream?.getTracks().forEach((t) => t.stop());
      window.clearTimeout(timer);
    }
    async function scan() {
      const detectorClass = (window as Window & { BarcodeDetector?: new () => Detector }).BarcodeDetector;
      try {
        if (!navigator.mediaDevices?.getUserMedia || !detectorClass) throw Error();
        const detector = new detectorClass();
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' } },
        });
        if (cancelled) {
          stop();
          return;
        }
        const el = video.current!;
        el.srcObject = stream;
        await el.play();
        async function frame() {
          if (cancelled) return;
          try {
            const result = await detector.detect(el);
            if (cancelled) return;
            if (result[0]?.rawValue) {
              stop();
              start(false);
              callback.current(result[0].rawValue);
              return;
            }
            timer = window.setTimeout(frame, 170);
          } catch {
            if (!cancelled) {
              stop();
              start(false);
              notify('Gagal membaca kode. Gunakan input manual.');
            }
          }
        }
        await frame();
      } catch {
        stop();
        if (!cancelled) {
          notify('Kamera atau pembaca kode tidak tersedia. Masukkan kode secara manual.');
          start(false);
        }
      }
    }
    void scan();
    return () => {
      cancelled = true;
      stop();
    };
  }, [enabled]);
  return (
    <div className="camera">
      {enabled ? (
        <>
          <video ref={video} muted playsInline />
          <div className="focus" />
          <button type="button" onClick={() => start(false)}>
            Hentikan kamera
          </button>
        </>
      ) : (
        <div className="stack">
          <button
            type="button"
            className="row"
            onClick={() => {
              notify('');
              start(true);
            }}
          >
            <Icon name="camera" size={22} />
            Aktifkan kamera
          </button>
          <p role="status">{error || 'Arahkan kamera ke kode pada label'}</p>
        </div>
      )}
    </div>
  );
}
