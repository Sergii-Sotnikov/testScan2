/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from 'react';

type BarcodeScannerProps = {
  onDetected?: (value: string) => void;
};

export default function BarcodeScanner({ onDetected }: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [lastCode, setLastCode] = useState<string | null>(null);

  useEffect(() => {
    if (!isActive) return;

    let stream: MediaStream | null = null;
    let animationFrameId: number;

    const startCamera = async () => {
      try {
        if (
          typeof navigator === 'undefined' ||
          !navigator.mediaDevices ||
          !navigator.mediaDevices.getUserMedia
        ) {
          setError('Доступ к камере не поддерживается в этом браузере.');
          setIsActive(false);
          return;
        }

        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
          },
          audio: false,
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        const DetectorCtor = (window as any).BarcodeDetector;
        const detector: any = new DetectorCtor({
          formats: ['code_128', 'code_39', 'ean_13', 'ean_8', 'qr_code'],
        });

        const detect = async () => {
          if (!videoRef.current) return;

          try {
            const barcodes: any[] = await detector.detect(videoRef.current);
            if (barcodes && barcodes.length > 0) {
              const rawValue: string | undefined = barcodes[0].rawValue;
              if (rawValue && rawValue !== lastCode) {
                setLastCode(rawValue);
                onDetected?.(rawValue);
              }
            }
          } catch (err) {
            console.error('Detection error:', err);
          }

          animationFrameId = requestAnimationFrame(detect);
        };

        animationFrameId = requestAnimationFrame(detect);
      } catch (err) {
        console.error(err);
        setError('Не удалось получить доступ к камере.');
        setIsActive(false);
      }
    };

    startCamera();

    return () => {
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [isActive, lastCode, onDetected]);

  const handleToggle = () => {
    if (!isActive) {
      const isSupported =
        typeof window !== 'undefined' &&
        (window as any).BarcodeDetector &&
        typeof (window as any).BarcodeDetector === 'function';

      if (!isSupported) {
        setError(
          'Ваш браузер не поддерживает BarcodeDetector. Попробуйте Chrome на Android или добавьте стороннюю библиотеку.'
        );
        return;
      }
    }

    setError(null);
    setIsActive(prev => !prev);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        alignItems: 'center',
      }}
    >
      <button
        type="button"
        onClick={handleToggle}
        style={{
          padding: '10px 16px',
          borderRadius: 8,
          border: 'none',
          fontWeight: 600,
          cursor: 'pointer',
          background: isActive ? '#f87171' : '#4ade80',
        }}
      >
        {isActive ? 'Остановить сканер' : 'Запустить сканер'}
      </button>

      {error && (
        <p style={{ color: 'red', fontSize: 14, textAlign: 'center' }}>
          {error}
        </p>
      )}

      <video
        ref={videoRef}
        style={{
          width: '100%',
          maxWidth: 400,
          borderRadius: 12,
          border: '2px solid #e5e7eb',
          background: 'black',
        }}
        muted
        playsInline
      />

      {lastCode && (
        <div
          style={{
            marginTop: 8,
            padding: 8,
            borderRadius: 8,
            background: '#e5f9e7',
            fontSize: 14,
            width: '100%',
            maxWidth: 400,
            textAlign: 'center',
          }}
        >
          Найден штрих-код: <strong>{lastCode}</strong>
        </div>
      )}
    </div>
  );
}
