import React, { useEffect, useId, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useDialogFocus } from '../utils/useDialogFocus';

interface ImageLightboxProps {
  images: string[];
  initialIndex?: number;
  isOpen: boolean;
  onClose: () => void;
  title?: string;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  images,
  initialIndex = 0,
  isOpen,
  onClose,
  title,
}) => {
  const titleId = useId();
  const dialogRef = useDialogFocus(isOpen, onClose);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isZoomed, setIsZoomed] = useState(false);

  useEffect(() => {
    setCurrentIndex(initialIndex);
    setIsZoomed(false);
  }, [initialIndex, isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
        setIsZoomed(false);
      } else if (e.key === 'ArrowRight') {
        setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
        setIsZoomed(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, images.length]);

  if (!isOpen || images.length === 0) return null;

  const currentImage = images[currentIndex] || images[0];

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
    setIsZoomed(false);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
    setIsZoomed(false);
  };

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-[var(--z-modal)] bg-slate-950/95 backdrop-blur-md flex flex-col justify-between select-none"
      onClick={onClose}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex flex-col justify-between h-full w-full"
      >
        <h2 id={titleId} className="sr-only">
          {title ? `${title} — Full size image viewer` : 'Full size image viewer'}
        </h2>

        <div
          className="w-full h-16 px-4 sm:px-6 flex items-center justify-between z-20 bg-gradient-to-b from-black/80 to-transparent"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-3 text-white min-w-0">
            <span className="text-xs sm:text-sm font-semibold text-slate-200 tnum">
              {currentIndex + 1} / {images.length}
            </span>
            {title && (
              <>
                <span aria-hidden="true" className="text-slate-500 hidden sm:inline">
                  ·
                </span>
                <span className="text-xs sm:text-sm font-medium text-slate-100 truncate max-w-xs sm:max-w-md hidden sm:inline">
                  {title}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsZoomed(!isZoomed)}
              aria-pressed={isZoomed}
              aria-label={isZoomed ? 'Zoom out' : 'Zoom in'}
              className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {isZoomed ? <ZoomOut className="w-5 h-5" aria-hidden="true" /> : <ZoomIn className="w-5 h-5" aria-hidden="true" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close image viewer"
              className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          className="flex-1 relative flex items-center justify-center p-2 sm:p-6 overflow-hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          {images.length > 1 && (
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous image"
              className="absolute left-3 sm:left-6 z-20 w-11 h-11 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center border border-white/20 shadow-xl transition-transform hover:scale-105 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <ChevronLeft className="w-6 h-6" aria-hidden="true" />
            </button>
          )}

          <div
            className={`relative max-w-full max-h-full flex items-center justify-center transition-transform duration-200 motion-reduce:transition-none ${
              isZoomed ? 'scale-125 cursor-zoom-out' : 'cursor-zoom-in'
            }`}
            onClick={(e) => {
              e.stopPropagation();
              setIsZoomed(!isZoomed);
            }}
          >
            <img
              src={currentImage}
              alt={title ? `${title} — photo ${currentIndex + 1}` : `Photo ${currentIndex + 1}`}
              className="max-h-[78vh] sm:max-h-[82vh] max-w-[92vw] sm:max-w-[88vw] object-contain rounded-lg shadow-2xl"
              onError={(e) => {
                e.currentTarget.src = '/images/listing_warsaw_mokotow_1790621438299.jpg';
              }}
            />
          </div>

          {images.length > 1 && (
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next image"
              className="absolute right-3 sm:right-6 z-20 w-11 h-11 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center border border-white/20 shadow-xl transition-transform hover:scale-105 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <ChevronRight className="w-6 h-6" aria-hidden="true" />
            </button>
          )}
        </div>

        {images.length > 1 && (
          <div
            className="w-full py-3 px-4 z-20 bg-gradient-to-t from-black/90 via-black/60 to-transparent flex justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 overflow-x-auto max-w-2xl px-2 py-1 scrollbar-none">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`View photo ${idx + 1} of ${images.length}`}
                  aria-current={currentIndex === idx ? 'true' : undefined}
                  onClick={() => {
                    setCurrentIndex(idx);
                    setIsZoomed(false);
                  }}
                  className={`relative aspect-[4/3] w-14 sm:w-16 min-h-11 rounded-md overflow-hidden shrink-0 border-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    currentIndex === idx
                      ? 'border-[var(--color-brand-indigo)] scale-105 shadow-md'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt=""
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = '/images/listing_warsaw_mokotow_1790621438299.jpg';
                    }}
                  />
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
