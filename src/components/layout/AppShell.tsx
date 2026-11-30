"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookHeart,
  Eye,
  EyeOff,
  Home,
  LogOut,
  Plus,
  Settings,
  Sparkles,
} from "lucide-react";
import { signOutAction } from "@/modules/auth/actions";
import { usePrivacyCurtain } from "@/modules/auth/context";

const NAV_ITEMS = [
  { href: "/", label: "Trang chủ", icon: Home },
  { href: "/timeline", label: "Hành trình", icon: BookHeart },
  { href: "/memories/new", label: "Ghi kỷ niệm", icon: Plus },
  { href: "/settings", label: "Cài đặt", icon: Settings },
];

export function AppShell({
  spaceTitle,
  children,
}: {
  spaceTitle: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { member, curtainEnabled, toggleCurtain } = usePrivacyCurtain();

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
            Xin chào, <span className="font-medium text-[#2D2622]">{member.displayName}</span>
          </p>

          <nav className="mt-8 space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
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
                {curtainEnabled ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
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
          <Link href="/" className="font-serif-editorial text-base font-semibold text-[#2D2622]">
            {spaceTitle}
          </Link>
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
              {curtainEnabled ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {curtainEnabled ? "Đang ẩn" : "Riêng tư"}
            </button>
          )}
        </header>

        <main className="mx-auto max-w-[1080px] p-4 md:p-8">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-[#EAE0D5] bg-[#FDFBF7]/95 py-2 backdrop-blur md:hidden">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-medium ${
                active ? "text-[#C86D5B]" : "text-[#786B63]"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
