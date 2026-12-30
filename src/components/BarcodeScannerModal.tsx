import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CameraOff, Keyboard, X } from 'lucide-react';
import { STRINGS } from '../i18n';
import type { Language } from '../types';

interface BarcodeScannerModalProps {
  lang: Language;
  onDetected: (code: string) => void;
  onClose: () => void;
}

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

export function BarcodeScannerModal({
  lang,
  onDetected,
  onClose,
}: BarcodeScannerModalProps) {
  const t = STRINGS[lang];
  const videoRef = useRef<HTMLVideoElement>(null);
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;

  const [status, setStatus] = useState<
    'starting' | 'active' | 'unsupported' | 'denied'
  >('starting');
  const [manualCode, setManualCode] = useState('');

  useEffect(() => {
    let stream: MediaStream | null = null;
    let rafId: number | undefined;
    let active = true;
    let lastEmit = 0;

    const start = async () => {
      const DetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (opts?: { formats: string[] }) => BarcodeDetectorLike;
        }
      ).BarcodeDetector;

      if (!navigator.mediaDevices?.getUserMedia || !DetectorCtor) {
        setStatus('unsupported');
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStatus('active');

        const detector = new DetectorCtor({
          formats: [
            'ean_13',
            'ean_8',
            'upc_a',
            'upc_e',
            'code_128',
            'code_39',
            'qr_code',
          ],
        });

        const loop = async () => {
          if (!active) return;
          const video = videoRef.current;
          if (video && video.readyState >= 2) {
            try {
              const results = await detector.detect(video);
              const raw = results[0]?.rawValue?.trim();
              if (raw && Date.now() - lastEmit > 1200) {
                lastEmit = Date.now();
                onDetectedRef.current(raw);
                return;
              }
            } catch {
              // Ignore single-frame decode errors
            }
          }
          rafId = requestAnimationFrame(() => void loop());
        };

        rafId = requestAnimationFrame(() => void loop());
      } catch {
        if (active) setStatus('denied');
      }
    };

    void start();

    return () => {
      active = false;
      if (rafId !== undefined) cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = manualCode.trim();
    if (!cleaned) return;
    onDetected(cleaned);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center no-print"
      role="dialog"
      aria-modal="true"
      aria-label={t.scanCameraTitle}
    >
      <button
        type="button"
        aria-label={t.close}
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-[1.5px] animate-fade-in"
      />

      <div className="relative w-full max-w-[430px] bg-white rounded-t-3xl overflow-hidden animate-sheet-up">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#E6E9E4]">
          <h2 className="text-[17px] font-bold text-[#111814]">
            {t.scanCameraTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-10 h-10 flex items-center justify-center rounded-xl text-[#525D56] hover:bg-[#F3F4F1]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {status === 'active' || status === 'starting' ? (
            <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-[#111814]">
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className="relative w-[220px] h-[120px] rounded-xl border-2 border-white/80">
                  <div className="absolute left-2 right-2 top-0.5 h-0.5 bg-[#34D399] animate-scan-sweep rounded-full" />
                </div>
                <p className="mt-3 px-3 py-1 rounded-lg bg-black/55 text-white text-[12.5px] font-medium">
                  {t.scanCameraHint}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#F6F7F5] border border-[#E2E5DF] px-5 py-8 text-center">
              <CameraOff className="w-9 h-9 text-[#7A847D] mx-auto mb-2.5" />
              <p className="text-[13.5px] leading-relaxed text-[#3F4A43]">
                {status === 'denied' ? t.scanPermissionDenied : t.scanUnsupported}
              </p>
            </div>
          )}

          <form onSubmit={handleManualSubmit} className="space-y-2">
            <label
              htmlFor="scanner-manual-input"
              className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#3F4A43]"
            >
              <Keyboard className="w-4 h-4 text-[#0B6B46]" />
              <span>{t.barcodeInputPlaceholder}</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                id="scanner-manual-input"
                type="text"
                inputMode="numeric"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="894100100001..."
                className="flex-1 h-11 px-3 rounded-xl bg-[#F6F7F5] border border-[#DCE0D9] text-[15px] font-mono text-[#111814] focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
              <button
                type="submit"
                className="h-11 px-4 rounded-xl bg-[#0B6B46] text-white text-[14px] font-semibold whitespace-nowrap shrink-0"
              >
                {t.addByBarcode}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
