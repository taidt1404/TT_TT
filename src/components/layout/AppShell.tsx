"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookHeart,
  BookOpen,
  Compass,
  Eye,
  EyeOff,
  Gift,
  Heart,
  Home,
  ImagePlus,
  LogOut,
  Mail,
  MoreHorizontal,
  Plus,
  Settings,
  Sparkles,
} from "lucide-react";
import {
  isNavItemActive,
  MORE_NAV_ITEMS,
  MobileMoreSheet,
} from "@/components/layout/MobileMoreSheet";
import { QuickAddModal } from "@/components/layout/QuickAddModal";
import { signOutAction } from "@/modules/auth/actions";
import { usePrivacyCurtain } from "@/modules/auth/context";

const DESKTOP_NAV_ITEMS = [
  { href: "/", label: "Trang chủ", icon: Home },
  { href: "/timeline", label: "Hành trình", icon: BookHeart },
  { href: "/her-profile", label: "Về Cô ấy", icon: Heart },
  { href: "/gifts", label: "Quà tặng", icon: Gift },
  { href: "/letters", label: "Hộp thư", icon: Mail },
  { href: "/bucket-map", label: "Dự định & Bản đồ", icon: Compass },
  { href: "/memories/new", label: "Ghi kỷ niệm", icon: ImagePlus },
  { href: "/archive", label: "Xuất kỷ niệm", icon: BookOpen },
  { href: "/settings", label: "Cài đặt", icon: Settings },
] as const;

const MOBILE_LEFT_NAV_ITEMS = [
  { href: "/", label: "Trang chủ", icon: Home },
  { href: "/timeline", label: "Hành trình", icon: BookHeart },
] as const;

const MOBILE_RIGHT_NAV_ITEM = {
  href: "/her-profile",
  label: "Về Cô ấy",
  icon: Heart,
} as const;

export function AppShell({
  spaceTitle,
  children,
}: {
  spaceTitle: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { member, curtainEnabled, toggleCurtain } = usePrivacyCurtain();
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const isMoreRouteActive = MORE_NAV_ITEMS.some((item) =>
    isNavItemActive(pathname, item.href)
  );

  return (
    <div className="min-h-screen bg-[#FAF6F0] pb-20 md:flex md:pb-0">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-[#EAE0D5] bg-[#FDFBF7] p-5 md:flex">
        <div>
          <Link href="/" className="flex items-center gap-2 text-[#C86D5B]">
            <Sparkles className="h-5 w-5" />
            <span className="font-serif-editorial text-lg font-semibold text-[#2D2622]">
              {spaceTitle}
            </span>
          </Link>
          <p className="mt-1 text-xs text-[#786B63]">
            Xin chào,{" "}
            <span className="font-medium text-[#2D2622]">
              {member.displayName}
            </span>
          </p>

          <button
            type="button"
            onClick={() => setQuickAddOpen(true)}
            aria-label="+ Ghi nhanh"
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#C86D5B] px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#B35A49]"
          >
            <Plus className="h-4 w-4" />
            Ghi nhanh
          </button>

          <nav className="mt-5 space-y-1.5">
            {DESKTOP_NAV_ITEMS.map((item) => {
              const active = isNavItemActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-[#C86D5B]/12 text-[#C86D5B]"
                      : "text-[#786B63] hover:bg-[#F3ECE2] hover:text-[#2D2622]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-[#EAE0D5] pt-4">
          {member.role === "owner" && (
            <button
              type="button"
              onClick={toggleCurtain}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                curtainEnabled
                  ? "bg-[#5C5470] text-white"
                  : "bg-[#5C5470]/10 text-[#5C5470] hover:bg-[#5C5470]/20"
              }`}
            >
              <span className="flex items-center gap-2">
                {curtainEnabled ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
                {curtainEnabled ? "Đang ẩn riêng tư" : "Hiện mục riêng tư"}
              </span>
            </button>
          )}
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#786B63] hover:bg-[#F3ECE2] hover:text-[#2D2622]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Đăng xuất
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#EAE0D5] bg-[#FAF6F0]/95 px-4 py-3 backdrop-blur md:hidden">
          <Link
            href="/"
            className="font-serif-editorial text-base font-semibold text-[#2D2622]"
          >
            {spaceTitle}
          </Link>
          <div className="flex items-center gap-2">
            {member.role === "owner" && (
              <button
                type="button"
                onClick={toggleCurtain}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                  curtainEnabled
                    ? "bg-[#5C5470] text-white"
                    : "bg-[#5C5470]/10 text-[#5C5470]"
                }`}
              >
                {curtainEnabled ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
                {curtainEnabled ? "Đang ẩn" : "Riêng tư"}
              </button>
            )}
            <Link
              href="/settings"
              aria-label="Cài đặt"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition ${
                isNavItemActive(pathname, "/settings")
                  ? "bg-[#C86D5B]/12 text-[#C86D5B]"
                  : "text-[#786B63] hover:bg-[#F3ECE2] hover:text-[#2D2622]"
              }`}
            >
              <Settings className="h-4 w-4" />
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-[1080px] p-4 md:p-8">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 items-center border-t border-[#EAE0D5] bg-[#FDFBF7]/95 px-1 py-2 backdrop-blur md:hidden">
        {MOBILE_LEFT_NAV_ITEMS.map((item) => {
          const active = isNavItemActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-1 py-1 text-[11px] font-medium whitespace-nowrap ${
                active ? "text-[#C86D5B]" : "text-[#786B63]"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => {
            setMoreSheetOpen(false);
            setQuickAddOpen(true);
          }}
          aria-label="+ Ghi nhanh"
          className="flex flex-col items-center gap-0.5 px-1 py-0.5 text-[11px] font-semibold text-[#C86D5B] whitespace-nowrap"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#C86D5B] text-white shadow-sm">
            <Plus className="h-4 w-4" />
          </span>
          <span>Ghi nhanh</span>
        </button>

        <Link
          href={MOBILE_RIGHT_NAV_ITEM.href}
          className={`flex flex-col items-center gap-0.5 px-1 py-1 text-[11px] font-medium whitespace-nowrap ${
            isNavItemActive(pathname, MOBILE_RIGHT_NAV_ITEM.href)
              ? "text-[#C86D5B]"
              : "text-[#786B63]"
          }`}
        >
          <MOBILE_RIGHT_NAV_ITEM.icon className="h-5 w-5" />
          <span>{MOBILE_RIGHT_NAV_ITEM.label}</span>
        </Link>

        <button
          type="button"
          onClick={() => {
            setQuickAddOpen(false);
            setMoreSheetOpen((prev) => !prev);
          }}
          aria-haspopup="dialog"
          aria-expanded={moreSheetOpen}
          className={`flex flex-col items-center gap-0.5 px-1 py-1 text-[11px] font-medium whitespace-nowrap ${
            isMoreRouteActive || moreSheetOpen
              ? "text-[#C86D5B]"
              : "text-[#786B63]"
          }`}
        >
          <MoreHorizontal className="h-5 w-5" />
          <span>Thêm</span>
        </button>
      </nav>

      <MobileMoreSheet
        open={moreSheetOpen}
        onClose={() => setMoreSheetOpen(false)}
      />

      <QuickAddModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
      />
    </div>
  );
}
