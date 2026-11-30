"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flag, Grid, List, Plus, Search } from "lucide-react";
import { PaperCard } from "@/components/ui/PaperCard";
import { PolaroidCard } from "@/components/ui/PolaroidCard";
import { VisibilityBadge } from "@/components/ui/VisibilityBadge";
import { usePrivacyCurtain } from "@/modules/auth/context";
import { filterByPrivacyCurtain } from "@/modules/auth/privacy";
import { createMilestoneAction } from "@/modules/journey/actions";
import { getTodayIsoVietnam } from "@/modules/journey/counters";
import type { Chapter, Milestone } from "@/modules/journey/types";
import type { MemoryWithMedia } from "@/modules/memories/types";

export function TimelineView({
  chapters,
  milestones,
  memories,
}: {
  chapters: Chapter[];
  milestones: Milestone[];
  memories: MemoryWithMedia[];
}) {
  const router = useRouter();
  const { member, curtainEnabled } = usePrivacyCurtain();

  const [selectedChapterId, setSelectedChapterId] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"editorial" | "polaroid">("editorial");
  const [showMilestoneForm, setShowMilestoneForm] = useState(false);

  const [msTitle, setMsTitle] = useState("");
  const [msDate, setMsDate] = useState(() => getTodayIsoVietnam());
  const [msRecurring, setMsRecurring] = useState(true);
  const [msVisibility, setMsVisibility] = useState<"shared" | "owner_only">("shared");
  const [msPending, setMsPending] = useState(false);
  const [msError, setMsError] = useState<string | null>(null);

  const visibleMemories = useMemo(() => {
    const allowed = filterByPrivacyCurtain(memories, member.role, curtainEnabled);
    return allowed.filter((m) => {
      if (selectedChapterId !== "all" && m.chapterId !== selectedChapterId) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          m.title.toLowerCase().includes(q) ||
          m.content.toLowerCase().includes(q) ||
          (m.locationName ?? "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [memories, member.role, curtainEnabled, selectedChapterId, search]);

  const visibleMilestones = useMemo(() => {
    const allowed = filterByPrivacyCurtain(milestones, member.role, curtainEnabled);
    return allowed.filter(
      (m) => selectedChapterId === "all" || m.chapterId === selectedChapterId
    );
  }, [milestones, member.role, curtainEnabled, selectedChapterId]);

  async function handleAddMilestone(e: React.FormEvent) {
    e.preventDefault();
    setMsError(null);
    setMsPending(true);
    const res = await createMilestoneAction({
      chapterId: selectedChapterId === "all" ? null : selectedChapterId,
      title: msTitle,
      eventDate: msDate,
      isAnnualRecurring: msRecurring,
      visibility: member.role === "owner" ? msVisibility : "shared",
    });
    setMsPending(false);
    if (res.error) {
      setMsError(res.error);
      return;
    }
    setMsTitle("");
    setShowMilestoneForm(false);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif-editorial text-2xl font-semibold">Hành trình &amp; Cột mốc</h1>
          <p className="text-sm text-[#786B63]">Lật lại từng trang ký ức theo các Chương</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMsError(null);
              setShowMilestoneForm((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm font-medium hover:border-[#C49A45]"
          >
            <Flag className="h-4 w-4 text-[#C49A45]" />
            Thêm cột mốc
          </button>
          <Link
            href="/memories/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C86D5B] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#B35A49]"
          >
            <Plus className="h-4 w-4" />
            Ghi kỷ niệm
          </Link>
        </div>
      </div>

      {showMilestoneForm && (
        <PaperCard>
          <form onSubmit={handleAddMilestone} className="grid gap-3 md:grid-cols-4">
            <input
              value={msTitle}
              onChange={(e) => setMsTitle(e.target.value)}
              required
              placeholder="Tên cột mốc (vd: Ngày tỏ tình)"
              className="rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm md:col-span-2"
            />
            <input
              type="date"
              value={msDate}
              onChange={(e) => setMsDate(e.target.value)}
              required
              className="rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={msPending}
              className="rounded-xl bg-[#C49A45] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {msPending ? "Đang lưu..." : "Lưu cột mốc"}
            </button>
            <label className="flex items-center gap-2 text-xs text-[#786B63] md:col-span-2">
              <input
                type="checkbox"
                checked={msRecurring}
                onChange={(e) => setMsRecurring(e.target.checked)}
              />
              Nhắc kỷ niệm lặp lại hằng năm
            </label>
            {member.role === "owner" && (
              <label className="flex items-center gap-2 text-xs text-[#5C5470] md:col-span-2">
                <input
                  type="checkbox"
                  checked={msVisibility === "owner_only"}
                  onChange={(e) =>
                    setMsVisibility(e.target.checked ? "owner_only" : "shared")
                  }
                />
                Chỉ mình tôi xem (Riêng tư)
              </label>
            )}
            {msError && (
              <p className="text-sm text-[#C86D5B] md:col-span-4">{msError}</p>
            )}
          </form>
        </PaperCard>
      )}

      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedChapterId("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
              selectedChapterId === "all"
                ? "bg-[#2D2622] text-white"
                : "border border-[#EAE0D5] bg-white text-[#786B63]"
            }`}
          >
            Tất cả chương
          </button>
          {chapters.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedChapterId(c.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
                selectedChapterId === c.id
                  ? "bg-[#C86D5B] text-white"
                  : "border border-[#EAE0D5] bg-white text-[#786B63]"
              }`}
            >
              {c.title}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#786B63]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm kỷ niệm..."
              className="rounded-xl border border-[#EAE0D5] bg-white py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => setViewMode(viewMode === "editorial" ? "polaroid" : "editorial")}
            className="rounded-xl border border-[#EAE0D5] bg-white p-2 text-[#786B63] hover:text-[#2D2622]"
            title="Đổi kiểu hiển thị"
          >
            {viewMode === "editorial" ? <Grid className="h-4 w-4" /> : <List className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Milestones strip */}
      {visibleMilestones.length > 0 && (
        <div className="flex flex-wrap gap-2.5">
          {visibleMilestones.map((ms) => (
            <div
              key={ms.id}
              className="inline-flex items-center gap-2 rounded-xl border border-[#C49A45]/35 bg-[#C49A45]/10 px-3 py-1.5 text-xs"
            >
              <Flag className="h-3.5 w-3.5 text-[#C49A45]" />
              <span className="font-semibold text-[#2D2622]">{ms.title}</span>
              <span className="text-[#786B63]">{ms.eventDate}</span>
              <VisibilityBadge visibility={ms.visibility} />
            </div>
          ))}
        </div>
      )}

      {/* Memories */}
      {visibleMemories.length === 0 ? (
        <PaperCard>
          <p className="text-sm text-[#786B63]">Chưa có kỷ niệm nào phù hợp bộ lọc.</p>
        </PaperCard>
      ) : viewMode === "polaroid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleMemories.map((mem) => {
            const firstImg = mem.media.find((m) => m.mediaType === "image" && m.signedUrl);
            const dateLabel = getTodayIsoVietnam(new Date(mem.happenedAt));
            return (
              <Link key={mem.id} href={`/memories/${mem.id}`} className="block">
                {firstImg?.signedUrl ? (
                  <PolaroidCard
                    imageUrl={firstImg.signedUrl}
                    caption={mem.title}
                    dateLabel={dateLabel}
                    badge={<VisibilityBadge visibility={mem.visibility} />}
                  />
                ) : (
                  <PaperCard className="h-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-[#786B63]">{dateLabel}</span>
                      <VisibilityBadge visibility={mem.visibility} />
                    </div>
                    <h3 className="mt-1 font-serif-editorial text-lg font-semibold">{mem.title}</h3>
                  </PaperCard>
                )}
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4 border-l-2 border-[#EAE0D5] pl-5">
          {visibleMemories.map((mem) => (
            <Link key={mem.id} href={`/memories/${mem.id}`} className="block">
              <PaperCard className="transition hover:border-[#C86D5B]/50">
                <div className="flex items-center justify-between gap-2 text-xs text-[#786B63]">
                  <span>
                    {new Date(mem.happenedAt).toLocaleDateString("vi-VN", {
                      timeZone: "Asia/Ho_Chi_Minh",
                    })}
                  </span>
                  <VisibilityBadge visibility={mem.visibility} />
                </div>
                <h3 className="mt-1 font-serif-editorial text-xl font-semibold text-[#2D2622]">
                  {mem.title}
                </h3>
                <p className="mt-1.5 line-clamp-3 text-sm text-[#786B63]">{mem.content}</p>
              </PaperCard>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
