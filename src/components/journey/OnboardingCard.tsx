"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PaperCard } from "@/components/ui/PaperCard";
import {
  createChapterAction,
  saveCoupleSettingsAction,
  setActiveChapterAction,
} from "@/modules/journey/actions";
import { getTodayIsoVietnam } from "@/modules/journey/counters";

export function OnboardingCard() {
  const router = useRouter();
  const [spaceTitle, setSpaceTitle] = useState("Hành trình của chúng mình");
  const [metDate, setMetDate] = useState("");
  const [datingStartDate, setDatingStartDate] = useState("");
  const [partnerBirthday, setPartnerBirthday] = useState("");
  const [chapterTitle, setChapterTitle] = useState("Chương 1: Những ngày đầu yêu");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);

    const settingsRes = await saveCoupleSettingsAction({
      spaceTitle,
      metDate: metDate || null,
      datingStartDate: datingStartDate || null,
      partnerBirthday: partnerBirthday || null,
    });
    if (settingsRes.error) {
      setError(settingsRes.error);
      setPending(false);
      return;
    }

    const startDate = datingStartDate || metDate || getTodayIsoVietnam();
    const chapRes = await createChapterAction({
      stage: datingStartDate ? "dating" : "getting_to_know",
      title: chapterTitle,
      startDate,
    });

    if (chapRes.error) {
      setError(chapRes.error);
      setPending(false);
      return;
    }

    if (chapRes.chapterId) {
      const activeRes = await setActiveChapterAction(chapRes.chapterId);
      if (activeRes.error) {
        setError(activeRes.error);
        setPending(false);
        return;
      }
    }

    setPending(false);
    router.refresh();
  }

  return (
    <PaperCard className="border-[#C86D5B]/30 bg-white">
      <h2 className="font-serif-editorial text-xl font-semibold text-[#2D2622]">
        Chào mừng hai bạn bắt đầu cuốn nhật ký hành trình
      </h2>
      <p className="mt-1 text-sm text-[#786B63]">
        Thiết lập nhanh các ngày dấu mốc và Chương đầu tiên để bộ đếm ngày hoạt động.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2">
          <label htmlFor="onboarding-space-title" className="block text-sm font-medium">
            Tên không gian của hai bạn
          </label>
          <input
            id="onboarding-space-title"
            value={spaceTitle}
            onChange={(e) => setSpaceTitle(e.target.value)}
            required
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="onboarding-met-date" className="block text-sm font-medium">
            Ngày mới quen / lần đầu gặp
          </label>
          <input
            id="onboarding-met-date"
            type="date"
            value={metDate}
            onChange={(e) => setMetDate(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="onboarding-dating-date" className="block text-sm font-medium">
            Ngày chính thức yêu
          </label>
          <input
            id="onboarding-dating-date"
            type="date"
            value={datingStartDate}
            onChange={(e) => setDatingStartDate(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="onboarding-birthday" className="block text-sm font-medium">
            Sinh nhật cô ấy
          </label>
          <input
            id="onboarding-birthday"
            type="date"
            value={partnerBirthday}
            onChange={(e) => setPartnerBirthday(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="onboarding-chapter-title" className="block text-sm font-medium">
            Tên Chương hiện tại
          </label>
          <input
            id="onboarding-chapter-title"
            value={chapterTitle}
            onChange={(e) => setChapterTitle(e.target.value)}
            required
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2 text-sm"
          />
        </div>

        {error && (
          <p className="md:col-span-2 text-sm text-[#C86D5B]">{error}</p>
        )}

        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={pending}
            className="rounded-xl bg-[#C86D5B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B35A49] disabled:opacity-60"
          >
            {pending ? "Đang khởi tạo..." : "Bắt đầu lưu giữ hành trình"}
          </button>
        </div>
      </form>
    </PaperCard>
  );
}
