import type { ReactNode } from "react";

export function PaperCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-[#EAE0D5] bg-white/95 p-5 shadow-[0_6px_24px_-12px_rgba(45,38,34,0.12)] ${className}`}
    >
      {children}
    </div>
  );
}
