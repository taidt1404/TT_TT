"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  ChevronRight,
  Compass,
  Gift,
  Mail,
  Settings,
  X,
} from "lucide-react";

export function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export const MORE_NAV_ITEMS = [
  { href: "/gifts", label: "Quà tặng", icon: Gift },
  { href: "/letters", label: "Hộp thư", icon: Mail },
  { href: "/bucket-map", label: "Dự định & Bản đồ", icon: Compass },
  { href: "/archive", label: "Xuất kỷ niệm", icon: BookOpen },
  { href: "/settings", label: "Cài đặt", icon: Settings },
] as const;

export function MobileMoreSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;
  return <MobileMoreSheetContent onClose={onClose} />;
}

function MobileMoreSheetContent({ onClose }: { onClose: () => void }) {
  const pathname = usePathname();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-more-sheet-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#2D2622]/45 backdrop-blur-[2px] md:hidden"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-3xl border-t border-[#EAE0D5] bg-[#FDFBF7] px-5 pb-8 pt-3 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#EAE0D5]"
        />
        <div className="flex items-center justify-between border-b border-[#EAE0D5] pb-3">
          <div>
            <h2
              id="mobile-more-sheet-title"
              className="font-serif-editorial text-lg font-semibold text-[#2D2622]"
            >
              Khám phá thêm
            </h2>
            <p className="text-xs text-[#786B63]">
              Những góc nhỏ khác của hai đứa
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-full p-1.5 text-[#786B63] transition hover:bg-[#FAF6F0] hover:text-[#2D2622]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-4 space-y-1.5" aria-label="Menu mở rộng">
          {MORE_NAV_ITEMS.map((item) => {
            const active = isNavItemActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium transition ${
                  active
                    ? "bg-[#C86D5B]/12 text-[#C86D5B]"
                    : "text-[#2D2622] hover:bg-[#FAF6F0]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    aria-hidden="true"
                    className={`h-4 w-4 ${
                      active ? "text-[#C86D5B]" : "text-[#786B63]"
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                <ChevronRight
                  aria-hidden="true"
                  className={`h-4 w-4 ${
                    active ? "text-[#C86D5B]" : "text-[#786B63]/60"
                  }`}
                />
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
