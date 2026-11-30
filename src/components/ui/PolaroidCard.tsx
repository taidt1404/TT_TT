"use client";

export function PolaroidCard({
  imageUrl,
  caption,
  dateLabel,
  onClick,
}: {
  imageUrl: string;
  caption?: string | null;
  dateLabel?: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group block w-full rounded-sm border border-[#EAE0D5] bg-white p-2.5 pb-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3ECE2]">
        <img
          src={imageUrl}
          alt={caption ?? "Ảnh kỷ niệm"}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
        />
      </div>
      <div className="mt-2.5 flex items-baseline justify-between gap-2 px-1">
        <p className="truncate font-serif-editorial text-sm italic text-[#2D2622]">
          {caption || "Khoảnh khắc đáng nhớ"}
        </p>
        {dateLabel && (
          <span className="shrink-0 text-[11px] text-[#786B63]">{dateLabel}</span>
        )}
      </div>
    </button>
  );
}
