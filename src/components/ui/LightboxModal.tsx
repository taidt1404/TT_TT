"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";

export interface LightboxImage {
  url: string;
  caption?: string | null;
}

export function LightboxModal({
  images,
  activeIndex,
  onClose,
  onChangeIndex,
}: {
  images: LightboxImage[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}) {
  if (activeIndex === null || !images[activeIndex]) return null;
  const current = images[activeIndex];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
        aria-label="Đóng ảnh"
      >
        <X className="h-5 w-5" />
      </button>

      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChangeIndex((activeIndex - 1 + images.length) % images.length);
            }}
            className="absolute left-3 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
            aria-label="Ảnh trước"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChangeIndex((activeIndex + 1) % images.length);
            }}
            className="absolute right-3 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
            aria-label="Ảnh sau"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </>
      )}

      <div
        className="max-h-[90vh] max-w-4xl text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={current.url}
          alt={current.caption ?? "Ảnh kỷ niệm"}
          className="max-h-[78vh] w-auto rounded-lg object-contain"
        />
        {current.caption && (
          <p className="mt-3 font-serif-editorial text-base italic text-white/90">
            {current.caption}
          </p>
        )}
      </div>
    </div>
  );
}
