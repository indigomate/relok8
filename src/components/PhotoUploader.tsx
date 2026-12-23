import { useEffect, useRef, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, RefreshCw, Trash2, Upload } from 'lucide-react';
import type { SupportedLocale } from '../utils/formatters';
import { Button, Dialog } from './ui';

interface PhotoUploaderProps {
  photos: string[];
  onChange: (photos: string[]) => void;
  onBusyChange: (busy: boolean) => void;
  locale?: SupportedLocale;
  maxPhotos?: number;
}

function compress(source: CanvasImageSource, width: number, height: number) {
  if (!width || !height) throw new Error('Empty image');
  const scale = Math.min(1, 1200 / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Camera unavailable');
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  const photo = canvas.toDataURL('image/jpeg', 0.82);
  if (!photo.startsWith('data:image/jpeg;base64,') || photo.length > 2000000) throw new Error('Invalid image');
  return photo;
}

export function PhotoUploader({ photos, onChange, onBusyChange, locale = 'en', maxPhotos = 10 }: PhotoUploaderProps) {
  const pl = locale === 'pl';
  const [camera, setCamera] = useState<'environment' | 'user' | null>(null);
  const [ready, setReady] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [area, setArea] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const capture = useRef<HTMLInputElement>(null);
  const full = photos.length >= maxPhotos;

  useEffect(() => {
    if (!camera) return;
    let active = true;
    let stream: MediaStream | undefined;
    setReady(false);
    setCameraError(false);
    const stop = () => stream?.getTracks().forEach(track => track.stop());
    navigator.mediaDevices.getUserMedia({ video: { facingMode: camera, width: { ideal: 1920 } }, audio: false })
      .then(result => {
        stream = result;
        if (active && video.current) video.current.srcObject = result;
        else stop();
      })
      .catch(() => { if (active) setCameraError(true); });
    return () => { active = false; stop(); };
  }, [camera]);

  function takePhoto() {
    const source = video.current;
    if (!source || !ready || full) return;
    try {
      onChange([...photos, compress(source, source.videoWidth, source.videoHeight)]);
      setError('');
      setCamera(null);
    } catch {
      setCameraError(true);
    }
  }

  async function addPhotos(files: File[]) {
    if (processing || full || !files.length) return;
    setProcessing(true);
    onBusyChange(true);
    setError('');
    const next = [...photos];
    let failed = false;
    try {
      for (const file of files) {
        if (next.length >= maxPhotos) {
          setError(pl ? 'Limit zdjęć osiągnięty.' : 'Photo limit reached.');
          break;
        }
        try {
          if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Unsupported file');
          const url = URL.createObjectURL(file);
          try {
            const image = new Image();
            image.src = url;
            await image.decode();
            next.push(compress(image, image.naturalWidth, image.naturalHeight));
          } finally {
            URL.revokeObjectURL(url);
          }
        } catch {
          failed = true;
        }
      }
      if (next.length > photos.length) onChange(next);
      if (failed) setError(pl ? 'Nie udało się dodać części zdjęć. Wybierz JPG, PNG lub WebP.' : 'Some files couldn’t be added. Use JPG, PNG or WebP.');
    } finally {
      setProcessing(false);
      onBusyChange(false);
    }
  }

  function move(index: number, to: number) {
    const next = [...photos];
    next.splice(to, 0, ...next.splice(index, 1));
    onChange(next);
  }

  function select(event: React.ChangeEvent<HTMLInputElement>) {
    void addPhotos(Array.from(event.target.files ?? []));
    event.target.value = '';
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{pl ? 'Zdjęcia' : 'Photos'}</h3>
        <span role="status" className="text-sm tabular-nums text-slate-600">{photos.length} / {maxPhotos}</span>
      </div>
      <input type="file" ref={picker} hidden multiple accept="image/jpeg,image/png,image/webp" onChange={select} />
      <input type="file" ref={capture} hidden accept="image/*" capture="environment" onChange={select} />
      {!full && (
        <div
          onDragOver={event => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={event => {
            event.preventDefault();
            setDragging(false);
            void addPhotos(Array.from(event.dataTransfer.files));
          }}
          className={'rounded-xl border border-dashed p-4 text-center sm:p-6 ' + (dragging ? 'bg-indigo-50 border-indigo-500' : 'border-slate-300 bg-slate-50')}
        >
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="secondary" onClick={() => picker.current?.click()} leadingIcon={<Upload size={16} />}
              loading={processing} loadingText={pl ? 'Przetwarzanie…' : 'Preparing…'}>
              {pl ? 'Dodaj zdjęcia' : 'Add photos'}
            </Button>
            <Button variant="ghost" disabled={processing} leadingIcon={<Camera size={16} />}
              onClick={() => typeof navigator.mediaDevices?.getUserMedia === 'function' ? setCamera('environment') : capture.current?.click()}>
              {pl ? 'Zrób zdjęcie' : 'Take photo'}
            </Button>
          </div>
          <p className="mt-2 text-xs text-slate-600">
            <span className="hidden sm:inline">{pl ? 'Upuść pliki tutaj · ' : 'Drop photos here · '}</span>JPG, PNG, WebP
          </p>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      <ol className="grid gap-3 min-[400px]:grid-cols-2 sm:grid-cols-3 empty:hidden">
        {photos.map((photo, index) => (
          <li key={index} className="overflow-hidden rounded-xl border border-slate-200">
            <div className="relative">
              <img src={photo} alt={(pl ? 'Zdjęcie ' : 'Photo ') + (index + 1)} className="aspect-[4/3] w-full object-cover" />
              {!index && <span className="absolute left-2 top-2 rounded-md bg-slate-950/85 px-2 py-1 text-xs font-medium text-white">{pl ? 'Główne' : 'Cover'}</span>}
            </div>
            <div className="flex items-center justify-between">
              <button type="button" className="grid size-11 place-items-center disabled:opacity-30"
                disabled={!index || processing} onClick={() => move(index, index - 1)}
                aria-label={pl ? 'Przesuń zdjęcie ' + (index + 1) + ' wcześniej' : 'Move photo ' + (index + 1) + ' earlier'}>
                <ChevronLeft size={18} />
              </button>
              <button type="button" className="grid size-11 place-items-center hover:text-rose-700"
                disabled={processing} onClick={() => { onChange(photos.filter((_, i) => i !== index)); setError(''); }}
                aria-label={(pl ? 'Usuń zdjęcie ' : 'Remove photo ') + (index + 1)}>
                <Trash2 size={16} />
              </button>
              <button type="button" className="grid size-11 place-items-center disabled:opacity-30"
                disabled={index === photos.length - 1 || processing} onClick={() => move(index, index + 1)}
                aria-label={pl ? 'Przesuń zdjęcie ' + (index + 1) + ' później' : 'Move photo ' + (index + 1) + ' later'}>
                <ChevronRight size={18} />
              </button>
            </div>
          </li>
        ))}
      </ol>
      <Dialog open={!!camera} onClose={() => setCamera(null)} title={pl ? 'Aparat' : 'Camera'} closeLabel={pl ? 'Zamknij' : 'Close camera'}>
        <video ref={video} muted playsInline autoPlay hidden={cameraError} onCanPlay={() => setReady(true)}
          className="max-h-[50dvh] w-full rounded-lg bg-slate-900" />
        {cameraError ? (
          <p role="alert">{pl ? 'Brak dostępu do aparatu. Wybierz zdjęcia z urządzenia.' : 'Camera unavailable. Choose photos from your device.'}</p>
        ) : (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <p className="w-full text-center text-sm text-slate-600" aria-live="polite">
              {(pl
                ? ['Pokaż łóżko i strefę sypialną.', 'Pokaż biurko i krzesło.', 'Pokaż prysznic lub blat kuchenny.']
                : ['Frame the bed and sleeping area.', 'Frame the desk and chair.', 'Frame the shower or kitchen counter.'])[area]}
            </p>
            <select className="min-h-11 rounded-lg border border-slate-200 px-2" aria-label={pl ? 'Kadr' : 'Frame'}
              value={area} onChange={event => setArea(Number(event.target.value))}>
              {(pl ? ['Sypialnia', 'Biurko', 'Kuchnia lub łazienka'] : ['Sleeping area', 'Workspace', 'Kitchen or bathroom']).map((item, i) =>
                <option key={item} value={i}>{item}</option>)}
            </select>
            <Button variant="secondary" aria-label={pl ? 'Zmień aparat' : 'Switch camera'}
              onClick={() => setCamera(camera === 'environment' ? 'user' : 'environment')}><RefreshCw size={16} /></Button>
            <Button disabled={!ready} onClick={takePhoto}>{pl ? 'Zrób zdjęcie' : 'Capture photo'}</Button>
          </div>
        )}
      </Dialog>
    </div>
  );
}
