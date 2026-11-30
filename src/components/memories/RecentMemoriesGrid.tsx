"use client";

import Link from "next/link";
import { usePrivacyCurtain } from "@/modules/auth/context";
import { filterByPrivacyCurtain } from "@/modules/auth/privacy";
import { getTodayIsoVietnam } from "@/modules/journey/counters";
import type { MemoryWithMedia } from "@/modules/memories/types";
import { PaperCard } from "@/components/ui/PaperCard";
import { PolaroidCard } from "@/components/ui/PolaroidCard";
import { VisibilityBadge } from "@/components/ui/VisibilityBadge";

export function RecentMemoriesGrid({ memories }: { memories: MemoryWithMedia[] }) {
  const { member, curtainEnabled } = usePrivacyCurtain();
  const visibleMemories = filterByPrivacyCurtain(memories, member.role, curtainEnabled).slice(
    0,
    6
  );

  if (visibleMemories.length === 0) {
    return (
      <PaperCard>
        <h2 className="font-serif-editorial text-lg font-semibold">Kỷ niệm gần đây</h2>
        <p className="mt-2 text-sm text-[#786B63]">
          Chưa có kỷ niệm nào được ghi lại. Hãy bấm &ldquo;Ghi kỷ niệm mới&rdquo; để lưu khoảnh khắc đầu tiên!
        </p>
      </PaperCard>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-serif-editorial text-xl font-semibold">Kỷ niệm gần đây</h2>
        <Link href="/timeline" className="text-sm font-medium text-[#C86D5B] hover:underline">
          Xem toàn bộ hành trình →
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleMemories.map((mem) => {
          const cover = mem.media.find((m) => m.mediaType === "image" && m.signedUrl);
          const dateLabel = getTodayIsoVietnam(new Date(mem.happenedAt));

          return (
            <Link key={mem.id} href={`/memories/${mem.id}`} className="block">
              {cover?.signedUrl ? (
                <PolaroidCard
                  imageUrl={cover.signedUrl}
                  caption={mem.title}
                  dateLabel={dateLabel}
                  badge={<VisibilityBadge visibility={mem.visibility} />}
                />
              ) : (
                <PaperCard className="h-full transition hover:-translate-y-0.5 hover:shadow-md">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-[#786B63]">{dateLabel}</span>
                    <VisibilityBadge visibility={mem.visibility} />
                  </div>
                  <h3 className="mt-2 font-serif-editorial text-lg font-semibold text-[#2D2622]">
                    {mem.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-3 text-sm text-[#786B63]">{mem.content}</p>
                </PaperCard>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
