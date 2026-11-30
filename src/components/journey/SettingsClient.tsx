"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LogOut, Pencil } from "lucide-react";
import { PaperCard } from "@/components/ui/PaperCard";
import { signOutAction } from "@/modules/auth/actions";
import { usePrivacyCurtain } from "@/modules/auth/context";
import {
  createChapterAction,
  saveCoupleSettingsAction,
  setActiveChapterAction,
  updateChapterAction,
} from "@/modules/journey/actions";
import { getTodayIsoVietnam } from "@/modules/journey/counters";
import type { Chapter, ChapterStage, CoupleSettings } from "@/modules/journey/types";

const STAGE_LABELS: Record<ChapterStage, string> = {
  getting_to_know: "Mới quen",
  dating: "Đang yêu",
  engaged: "Đính hôn",
  married: "Kết hôn",
  custom: "Chương riêng",
};

export function SettingsClient({
  settings,
  chapters,
}: {
  settings: CoupleSettings | null;
  chapters: Chapter[];
}) {
  const router = useRouter();
  const { member } = usePrivacyCurtain();
  const isOwner = member.role === "owner";

  const [spaceTitle, setSpaceTitle] = useState(
    settings?.spaceTitle ?? "Hành trình của chúng mình"
  );
  const [metDate, setMetDate] = useState(settings?.metDate ?? "");
  const [datingStartDate, setDatingStartDate] = useState(settings?.datingStartDate ?? "");
  const [engagedDate, setEngagedDate] = useState(settings?.engagedDate ?? "");
  const [marriedDate, setMarriedDate] = useState(settings?.marriedDate ?? "");
  const [partnerBirthday, setPartnerBirthday] = useState(settings?.partnerBirthday ?? "");
  const [settingsFeedback, setSettingsFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const [newChapTitle, setNewChapTitle] = useState("");
  const [newChapStage, setNewChapStage] = useState<ChapterStage>("dating");
  const [newChapStart, setNewChapStart] = useState(() => getTodayIsoVietnam());
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [editChapTitle, setEditChapTitle] = useState("");
  const [editChapStage, setEditChapStage] = useState<ChapterStage>("getting_to_know");
  const [editChapStart, setEditChapStart] = useState("");
  const [editChapSubtitle, setEditChapSubtitle] = useState("");
  const [chapterError, setChapterError] = useState<string | null>(null);
  const [chapterPending, setChapterPending] = useState(false);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSettingsFeedback(null);
    setSavingSettings(true);
    const res = await saveCoupleSettingsAction({
      spaceTitle,
      metDate: metDate || null,
      datingStartDate: datingStartDate || null,
      engagedDate: engagedDate || null,
      marriedDate: marriedDate || null,
      partnerBirthday: partnerBirthday || null,
      activeChapterId: settings?.activeChapterId ?? null,
    });
    setSavingSettings(false);
    if (res.error) {
      setSettingsFeedback({ kind: "error", text: res.error });
      return;
    }
    setSettingsFeedback({ kind: "success", text: "Đã lưu cài đặt hành trình." });
    router.refresh();
  }

  async function handleCreateChapter(e: React.FormEvent) {
    e.preventDefault();
    setChapterError(null);
    setChapterPending(true);
    const res = await createChapterAction({
      stage: newChapStage,
      title: newChapTitle,
      startDate: newChapStart,
    });
    if (res.error) {
      setChapterError(res.error);
      setChapterPending(false);
      return;
    }
    if (res.chapterId) {
      const activeRes = await setActiveChapterAction(res.chapterId);
      if (activeRes.error) {
        setChapterError(activeRes.error);
        setChapterPending(false);
        router.refresh();
        return;
      }
      setNewChapTitle("");
    }
    setChapterPending(false);
    router.refresh();
  }

  async function handleSetActiveChapter(chapterId: string) {
    setChapterError(null);
    setChapterPending(true);
    const res = await setActiveChapterAction(chapterId);
    setChapterPending(false);
    if (res.error) {
      setChapterError(res.error);
      return;
    }
    router.refresh();
  }

  function startEditChapter(chapter: Chapter) {
    setChapterError(null);
    setEditingChapterId(chapter.id);
    setEditChapTitle(chapter.title);
    setEditChapStage(chapter.stage);
    setEditChapStart(chapter.startDate);
    setEditChapSubtitle(chapter.subtitle ?? "");
  }

  async function handleUpdateChapter(e: React.FormEvent) {
    e.preventDefault();
    if (!editingChapterId) return;
    setChapterError(null);
    setChapterPending(true);
    const res = await updateChapterAction(editingChapterId, {
      stage: editChapStage,
      title: editChapTitle,
      subtitle: editChapSubtitle.trim() || null,
      startDate: editChapStart,
    });
    setChapterPending(false);
    if (res.error) {
      setChapterError(res.error);
      return;
    }
    setEditingChapterId(null);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <h1 className="font-serif-editorial text-2xl font-semibold">Cài đặt Hành trình</h1>

      <PaperCard>
        <h2 className="font-serif-editorial text-lg font-semibold">Các ngày dấu mốc</h2>
        {!isOwner && (
          <p className="mt-1 text-xs text-[#786B63]">
            Chỉ tài khoản chủ sở hữu mới chỉnh sửa được các ngày dấu mốc và Chương.
          </p>
        )}
        <form onSubmit={handleSaveSettings} className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label htmlFor="settings-space-title" className="block text-sm font-medium">
              Tên không gian
            </label>
            <input
              id="settings-space-title"
              disabled={!isOwner}
              value={spaceTitle}
              onChange={(e) => setSpaceTitle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm disabled:bg-[#FAF6F0]"
            />
          </div>
          <div>
            <label htmlFor="settings-met-date" className="block text-sm font-medium">
              Ngày mới quen
            </label>
            <input
              id="settings-met-date"
              type="date"
              disabled={!isOwner}
              value={metDate}
              onChange={(e) => setMetDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm disabled:bg-[#FAF6F0]"
            />
          </div>
          <div>
            <label htmlFor="settings-dating-date" className="block text-sm font-medium">
              Ngày chính thức yêu
            </label>
            <input
              id="settings-dating-date"
              type="date"
              disabled={!isOwner}
              value={datingStartDate}
              onChange={(e) => setDatingStartDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm disabled:bg-[#FAF6F0]"
            />
          </div>
          <div>
            <label htmlFor="settings-engaged-date" className="block text-sm font-medium">
              Ngày đính hôn
            </label>
            <input
              id="settings-engaged-date"
              type="date"
              disabled={!isOwner}
              value={engagedDate}
              onChange={(e) => setEngagedDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm disabled:bg-[#FAF6F0]"
            />
          </div>
          <div>
            <label htmlFor="settings-married-date" className="block text-sm font-medium">
              Ngày cưới
            </label>
            <input
              id="settings-married-date"
              type="date"
              disabled={!isOwner}
              value={marriedDate}
              onChange={(e) => setMarriedDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm disabled:bg-[#FAF6F0]"
            />
          </div>
          <div>
            <label htmlFor="settings-birthday" className="block text-sm font-medium">
              Sinh nhật cô ấy
            </label>
            <input
              id="settings-birthday"
              type="date"
              disabled={!isOwner}
              value={partnerBirthday}
              onChange={(e) => setPartnerBirthday(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm disabled:bg-[#FAF6F0]"
            />
          </div>
          {isOwner && (
            <div className="flex items-end">
              <button
                type="submit"
                disabled={savingSettings}
                className="rounded-xl bg-[#C86D5B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#B35A49] disabled:opacity-60"
              >
                {savingSettings ? "Đang lưu..." : "Lưu thông tin"}
              </button>
            </div>
          )}
          {settingsFeedback && (
            <p
              className={`md:col-span-2 text-sm ${
                settingsFeedback.kind === "error" ? "text-[#C86D5B]" : "text-[#4D7C5D]"
              }`}
            >
              {settingsFeedback.text}
            </p>
          )}
        </form>
      </PaperCard>

      <PaperCard>
        <h2 className="font-serif-editorial text-lg font-semibold">Các Chương hành trình</h2>
        <div className="mt-3 space-y-2">
          {chapters.map((c) => {
            const active = c.id === settings?.activeChapterId;
            const isEditing = editingChapterId === c.id;
            return (
              <div
                key={c.id}
                className="rounded-xl border border-[#EAE0D5] px-4 py-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">{c.title}</p>
                      <span className="rounded-full bg-[#C49A45]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#9C7628]">
                        {STAGE_LABELS[c.stage]}
                      </span>
                    </div>
                    <p className="text-xs text-[#786B63]">
                      Bắt đầu: {c.startDate}
                      {c.subtitle ? ` · ${c.subtitle}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {isOwner && !isEditing && (
                      <button
                        type="button"
                        disabled={chapterPending}
                        onClick={() => startEditChapter(c)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#EAE0D5] px-2.5 py-1 text-xs font-medium text-[#786B63] hover:border-[#C86D5B] hover:text-[#2D2622] disabled:opacity-60"
                      >
                        <Pencil className="h-3 w-3" />
                        Chỉnh sửa
                      </button>
                    )}
                    {active ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C86D5B]">
                        <CheckCircle2 className="h-4 w-4" /> Chương hiện tại
                      </span>
                    ) : (
                      isOwner && (
                        <button
                          type="button"
                          disabled={chapterPending}
                          onClick={() => handleSetActiveChapter(c.id)}
                          className="rounded-lg border border-[#EAE0D5] px-3 py-1 text-xs font-medium hover:border-[#C86D5B] disabled:opacity-60"
                        >
                          Đặt làm hiện tại
                        </button>
                      )
                    )}
                  </div>
                </div>

                {isEditing && isOwner && (
                  <form
                    onSubmit={handleUpdateChapter}
                    className="mt-3 grid gap-2.5 border-t border-[#EAE0D5] pt-3 md:grid-cols-2"
                  >
                    <select
                      value={editChapStage}
                      onChange={(e) => setEditChapStage(e.target.value as ChapterStage)}
                      className="rounded-xl border border-[#EAE0D5] bg-white px-3 py-2 text-sm"
                    >
                      <option value="getting_to_know">Mới quen</option>
                      <option value="dating">Đang yêu</option>
                      <option value="engaged">Đính hôn</option>
                      <option value="married">Kết hôn</option>
                      <option value="custom">Chương riêng</option>
                    </select>
                    <input
                      type="date"
                      value={editChapStart}
                      onChange={(e) => setEditChapStart(e.target.value)}
                      required
                      className="rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm"
                    />
                    <input
                      value={editChapTitle}
                      onChange={(e) => setEditChapTitle(e.target.value)}
                      required
                      placeholder="Tên chương..."
                      className="rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm"
                    />
                    <input
                      value={editChapSubtitle}
                      onChange={(e) => setEditChapSubtitle(e.target.value)}
                      placeholder="Mô tả ngắn (tùy chọn)..."
                      className="rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm"
                    />
                    <div className="flex justify-end gap-2 md:col-span-2">
                      <button
                        type="button"
                        onClick={() => setEditingChapterId(null)}
                        className="rounded-lg border border-[#EAE0D5] px-3 py-1.5 text-xs font-medium text-[#786B63]"
                      >
                        Hủy
                      </button>
                      <button
                        type="submit"
                        disabled={chapterPending}
                        className="rounded-lg bg-[#C86D5B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#B35A49] disabled:opacity-60"
                      >
                        {chapterPending ? "Đang lưu..." : "Lưu chương"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>

        {chapterError && (
          <p className="mt-3 text-sm text-[#C86D5B]">{chapterError}</p>
        )}

        {isOwner && (
          <form
            onSubmit={handleCreateChapter}
            className="mt-5 grid gap-3 border-t border-[#EAE0D5] pt-4 md:grid-cols-4"
          >
            <select
              value={newChapStage}
              onChange={(e) => setNewChapStage(e.target.value as ChapterStage)}
              className="rounded-xl border border-[#EAE0D5] bg-white px-3 py-2 text-sm"
            >
              <option value="getting_to_know">Mới quen</option>
              <option value="dating">Đang yêu</option>
              <option value="engaged">Đính hôn</option>
              <option value="married">Kết hôn</option>
              <option value="custom">Chương riêng</option>
            </select>
            <input
              value={newChapTitle}
              onChange={(e) => setNewChapTitle(e.target.value)}
              required
              placeholder="Tên chương mới..."
              className="rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm"
            />
            <input
              type="date"
              value={newChapStart}
              onChange={(e) => setNewChapStart(e.target.value)}
              required
              className="rounded-xl border border-[#EAE0D5] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={chapterPending}
              className="rounded-xl bg-[#2D2622] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {chapterPending ? "Đang mở..." : "Mở Chương mới"}
            </button>
          </form>
        )}
      </PaperCard>

      <PaperCard>
        <h2 className="font-serif-editorial text-lg font-semibold">Tài khoản</h2>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#786B63]">
            Đang đăng nhập với tên{" "}
            <span className="font-semibold text-[#2D2622]">{member.displayName}</span>
          </p>
          <form action={signOutAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl border border-[#EAE0D5] px-4 py-2 text-sm font-medium text-[#786B63] hover:border-[#C86D5B] hover:text-[#C86D5B]"
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </button>
          </form>
        </div>
      </PaperCard>
    </div>
  );
}
