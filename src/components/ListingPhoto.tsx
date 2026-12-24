import { useState, type ImgHTMLAttributes } from 'react';

// Never substitute a different home's photo when storage is unavailable.
export function ListingPhoto({
  locale,
  thumbnail,
  ...image
}: ImgHTMLAttributes<HTMLImageElement> & {
  locale?: string;
  thumbnail?: number;
}) {
  const [failed, setFailed] = useState<string>();
  if (!image.src || image.src === failed) {
    return (
      <span className="relative grid h-full w-full place-items-center rounded-lg bg-slate-100 p-3 text-center text-sm text-slate-600">
        {thumbnail ?? (locale === 'pl' ? 'Zdjęcie niedostępne' : 'Photo unavailable')}
      </span>
    );
  }
  return (
    <img
      {...image}
      onError={(event) => {
        setFailed(image.src);
        image.onError?.(event);
      }}
    />
  );
}
