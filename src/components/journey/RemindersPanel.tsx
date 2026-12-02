"use client";

import { Bell } from "lucide-react";
import { PaperCard } from "@/components/ui/PaperCard";
import { VisibilityBadge } from "@/components/ui/VisibilityBadge";
import { usePrivacyCurtain } from "@/modules/auth/context";
import type { GiftIdea } from "@/modules/gifts/types";
import type { HerCareCycle } from "@/modules/her-profile/types";
import { buildPhase1Reminders } from "@/modules/journey/reminders";
import type { CoupleSettings, Milestone } from "@/modules/journey/types";
import type { LetterItem } from "@/modules/letters/types";

export function RemindersPanel({
  settings,
  milestones,
  careCycle,
  giftIdeas,
  letters,
  todayIso,
}: {
  settings: CoupleSettings | null;
  milestones: Milestone[];
  careCycle?: HerCareCycle | null;
  giftIdeas?: GiftIdea[];
  letters?: LetterItem[];
  todayIso: string;
}) {
  const { member, curtainEnabled } = usePrivacyCurtain();
  const reminders = buildPhase1Reminders({
    settings,
    milestones,
    careCycle,
    giftIdeas,
    letters,
    todayIso,
    role: member.role,
    curtainEnabled,
  });

  return (
    <PaperCard>
      <div className="flex items-center gap-2">
        <Bell className="h-4 w-4 text-[#C86D5B]" />
        <h2 className="font-serif-editorial text-lg font-semibold">
          Sắp tới trong 14 ngày
        </h2>
      </div>

      {reminders.length === 0 ? (
        <p className="mt-3 text-sm text-[#786B63]">
          Chưa có cột mốc hay dịp đặc biệt nào trong 14 ngày tới.
        </p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {reminders.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/60 px-3.5 py-2.5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-[#2D2622]">
                    {item.title}
                  </span>
                  <VisibilityBadge visibility={item.visibility} />
                </div>
                <p className="text-xs text-[#786B63]">{item.subtitle}</p>
              </div>
              <span className="shrink-0 text-xs font-medium text-[#C86D5B]">
                {item.dateIso}
              </span>
            </li>
          ))}
        </ul>
      )}
    </PaperCard>
  );
}
