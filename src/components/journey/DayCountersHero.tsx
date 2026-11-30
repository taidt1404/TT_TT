import Link from "next/link";
import { CalendarHeart, Plus } from "lucide-react";
import { PaperCard } from "@/components/ui/PaperCard";
import type { Chapter, JourneyCounters } from "@/modules/journey/types";

const STAGE_LABELS: Record<Chapter["stage"], string> = {
  getting_to_know: "Mới quen",
  dating: "Đang yêu",
  engaged: "Đính hôn",
  married: "Về chung một nhà",
  custom: "Chương đặc biệt",
};

export function DayCountersHero({
  activeChapter,
  counters,
}: {
  activeChapter: Chapter | null;
  counters: JourneyCounters;
}) {
  return (
    <PaperCard className="bg-gradient-to-br from-white to-[#FAF3EB]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C49A45]/15 px-3 py-1 text-xs font-semibold text-[#9C7628]">
            <CalendarHeart className="h-3.5 w-3.5" />
            {activeChapter ? STAGE_LABELS[activeChapter.stage] : "Hành trình tình yêu"}
          </span>
          <h1 className="mt-2 font-serif-editorial text-2xl font-semibold text-[#2D2622] md:text-3xl">
            {activeChapter?.title ?? "Từng ngày bên nhau"}
          </h1>
          {activeChapter?.subtitle && (
            <p className="mt-1 text-sm text-[#786B63]">{activeChapter.subtitle}</p>
          )}
        </div>

        <Link
          href="/memories/new"
          className="inline-flex items-center gap-2 rounded-xl bg-[#C86D5B] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#B35A49]"
        >
          <Plus className="h-4 w-4" />
          Ghi kỷ niệm mới
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {counters.datingDays !== null && (
          <div className="rounded-xl border border-[#EAE0D5] bg-white p-4">
            <p className="text-xs text-[#786B63]">Ngày chính thức yêu</p>
            <p className="mt-1 font-serif-editorial text-3xl font-bold text-[#C86D5B]">
              {counters.datingDays}
              <span className="ml-1 text-sm font-normal text-[#786B63]">ngày</span>
            </p>
          </div>
        )}

        {counters.metDays !== null && (
          <div className="rounded-xl border border-[#EAE0D5] bg-white p-4">
            <p className="text-xs text-[#786B63]">Từ ngày đầu gặp gỡ</p>
            <p className="mt-1 font-serif-editorial text-3xl font-bold text-[#2D2622]">
              {counters.metDays}
              <span className="ml-1 text-sm font-normal text-[#786B63]">ngày</span>
            </p>
          </div>
        )}

        {counters.nextLoveMilestone && (
          <div className="col-span-2 rounded-xl border border-[#EAE0D5] bg-white p-4 sm:col-span-1">
            <p className="text-xs text-[#786B63]">Cột mốc tiếp theo</p>
            <p className="mt-1 font-serif-editorial text-xl font-semibold text-[#C49A45]">
              {counters.nextLoveMilestone.targetDays} ngày yêu
            </p>
            <p className="text-xs text-[#786B63]">
              Còn {counters.nextLoveMilestone.daysRemaining} ngày ({counters.nextLoveMilestone.targetDateIso})
            </p>
          </div>
        )}
      </div>
    </PaperCard>
  );
}
