import { useEffect, useId, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

interface Props {
  onResult: (text: string) => boolean;
  onCancel: () => void;
}

function cameraErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  const message = error instanceof Error ? error.message : String(error);
  if (name === 'NotAllowedError' || /permission|notallowed/i.test(message)) {
    return 'Permissão da câmera recusada. Autorize a câmera nas configurações do celular e tente de novo.';
  }
  if (name === 'NotFoundError' || /requested device not found|no cameras/i.test(message)) {
    return 'Nenhuma câmera encontrada neste aparelho.';
  }
  if (!window.isSecureContext) {
    return 'A câmera do celular só abre em HTTPS. Use o endereço https da Mesa na mesma rede.';
  }
  return 'Não foi possível abrir a câmera. Verifique a permissão e tente de novo.';
}

async function startWithBackCamera(scanner: Html5Qrcode, onSuccess: (text: string) => void) {
  const config = { fps: 8, qrbox: { width: 240, height: 240 } } as const;
  const onFail = () => undefined;
  try {
    await scanner.start({ facingMode: 'environment' }, config, onSuccess, onFail);
    return;
  } catch {
    /* tenta a lista de câmeras */
  }
  const cameras = await Html5Qrcode.getCameras();
  if (cameras.length === 0) {
    throw new Error('no cameras');
  }
  const back =
    cameras.find((cam) => /back|rear|environment|traseira|posterior/i.test(cam.label)) ??
    cameras[cameras.length - 1]!;
  await scanner.start(back.id, config, onSuccess, onFail);
}

export function QrScanner({ onResult, onCancel }: Props) {
  const reactId = useId().replace(/:/g, '');
  const elementId = `bingo-qr-${reactId}`;
  const onResultRef = useRef(onResult);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  onResultRef.current = onResult;

  useEffect(() => {
    const scanner = new Html5Qrcode(elementId, {
      verbose: false,
      formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
    });
    let cancelled = false;

    const onSuccess = (text: string) => {
      if (cancelled) return;
      const accepted = onResultRef.current(text);
      if (!accepted) {
        setHint('Este QR não é uma cartela da Mesa. Aponte para o QR da cartela.');
      }
    };

    startWithBackCamera(scanner, onSuccess).catch((err: unknown) => {
      if (!cancelled) setError(cameraErrorMessage(err));
    });

    return () => {
      cancelled = true;
      const finish = () => {
        try {
          scanner.clear();
        } catch {
          /* already cleared */
        }
      };
      if (scanner.isScanning) {
        scanner.stop().then(finish).catch(finish);
      } else {
        finish();
      }
    };
  }, [elementId]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-amber-50">
        <p className="text-sm font-semibold uppercase tracking-widest text-amber-300">
          Ler QR da Mesa
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-white/30 px-4 py-2 text-sm font-bold"
        >
          Fechar
        </button>
      </div>
      <p className="px-4 pb-2 text-center text-sm text-emerald-100/80">
        A câmera já está ligada. Aponte para o QR Code da cartela.
      </p>
      <div className="relative min-h-0 flex-1 px-3">
        <div id={elementId} className="bingo-qr-reader h-full overflow-hidden rounded-2xl bg-emerald-950" />
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 p-6 text-center">
            <p className="max-w-sm text-amber-50">{error}</p>
          </div>
        )}
      </div>
      {hint && (
        <p className="px-4 py-3 text-center text-sm text-rose-300">{hint}</p>
      )}
    </div>
  );
}
