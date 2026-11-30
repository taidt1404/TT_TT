"use client";

import type { ReactNode } from "react";

export function PolaroidCard({
  imageUrl,
  caption,
  dateLabel,
  badge,
  onClick,
}: {
  imageUrl: string;
  caption?: string | null;
  dateLabel?: string;
  badge?: ReactNode;
  onClick?: () => void;
}) {
  const cardClassName =
    "group block w-full rounded-sm border border-[#EAE0D5] bg-white p-2.5 pb-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md";

  const content = (
    <>
      <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3ECE2]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={caption ?? "Ảnh kỷ niệm"}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
        />
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-2 px-1">
        <p className="truncate font-serif-editorial text-sm italic text-[#2D2622]">
          {caption || "Khoảnh khắc đáng nhớ"}
        </p>
        <div className="flex shrink-0 items-center gap-1.5">
          {badge}
          {dateLabel && <span className="text-[11px] text-[#786B63]">{dateLabel}</span>}
        </div>
      </div>
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cardClassName}>
        {content}
      </button>
    );
  }

  return <div className={cardClassName}>{content}</div>;
}
