"use client";

import { useMemo, useState } from "react";
import {
  BookHeart,
  BookOpen,
  Download,
  EyeOff,
  FileJson,
  Lock,
  Printer,
} from "lucide-react";
import { PaperCard } from "@/components/ui/PaperCard";
import { buildArchiveBundle, buildKeepsakeHtml } from "@/modules/archive/builder";
import type { ArchiveSnapshot } from "@/modules/archive/types";
import { usePrivacyCurtain } from "@/modules/auth/context";

interface SummaryStat {
  key: string;
  label: string;
  count: number;
  note?: string;
}

function triggerBlobDownload(
  content: string,
  mimeType: string,
  filename: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    URL.revokeObjectURL(url);
  }
}

export function ArchiveClient({
  snapshot,
  exportedAtIso,
}: {
  snapshot: ArchiveSnapshot;
  exportedAtIso: string;
}) {
  const { member, curtainEnabled } = usePrivacyCurtain();
  const [popupBlocked, setPopupBlocked] = useState(false);

  const bundle = useMemo(
    () =>
      buildArchiveBundle({
        ...snapshot,
        role: member.role,
        curtainEnabled,
        exportedAt: exportedAtIso,
      }),
    [snapshot, member.role, curtainEnabled, exportedAtIso]
  );

  const unlockedLettersCount = bundle.letters.filter(
    (letter) => !letter.isLocked
  ).length;
  const lockedLettersCount = bundle.letters.length - unlockedLettersCount;
  const completedBucketCount = bundle.bucketItems.filter(
    (item) => item.status === "completed"
  ).length;

  const summaryStats: SummaryStat[] = [
    {
      key: "chapters",
      label: "Chương",
      count: bundle.chapters.length,
    },
    {
      key: "milestones",
      label: "Cột mốc",
      count: bundle.milestones.length,
    },
    {
      key: "memories",
      label: "Kỷ niệm",
      count: bundle.memories.length,
    },
    {
      key: "her-profile",
      label: "Hồ sơ",
      count: bundle.herProfileItems.length,
      note: bundle.careCycle ? "Kèm chu kỳ chăm sóc" : undefined,
    },
    {
      key: "gifts",
      label: "Quà tặng",
      count: bundle.giftIdeas.length,
    },
    {
      key: "letters",
      label: "Thư mở khóa",
      count: unlockedLettersCount,
      note:
        lockedLettersCount > 0
          ? `+ ${lockedLettersCount} thư niêm phong`
          : undefined,
    },
    {
      key: "bucket-list",
      label: "Bucket List",
      count: bundle.bucketItems.length,
      note:
        completedBucketCount > 0
          ? `${completedBucketCount} đã hoàn thành`
          : undefined,
    },
  ];

  const handleDownloadJson = () => {
    triggerBlobDownload(
      JSON.stringify(bundle, null, 2),
      "application/json;charset=utf-8",
      `hanh-trinh-archive-${bundle.exportedAt}.json`
    );
  };

  const handleOpenKeepsakeBook = () => {
    const html = buildKeepsakeHtml(bundle);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const popup = window.open(url, "_blank");

    if (!popup) {
      URL.revokeObjectURL(url);
      setPopupBlocked(true);
      return;
    }

    popup.opener = null;
    setPopupBlocked(false);
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 60_000);
  };

  const handleDownloadKeepsakeHtml = () => {
    setPopupBlocked(false);
    triggerBlobDownload(
      buildKeepsakeHtml(bundle),
      "text/html;charset=utf-8",
      `sach-ky-niem-${bundle.exportedAt}.html`
    );
  };

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#C86D5B] uppercase">
          <BookOpen className="h-4 w-4" />
          Lưu trữ &amp; Kỷ yếu
        </div>
        <h1 className="font-serif-editorial text-2xl font-semibold text-[#2D2622] md:text-3xl">
          Xuất kỷ niệm &amp; Sách kỷ niệm
        </h1>
        <p className="max-w-2xl text-sm text-[#786B63]">
          Tạo bản sao lưu JSON hoặc mở Sách kỷ niệm phiên bản in dành cho{" "}
          <span className="font-medium text-[#2D2622]">{bundle.spaceTitle}</span>{" "}
          (cập nhật ngày {bundle.exportedAt}).
        </p>
      </header>

      {member.role === "owner" && curtainEnabled && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-[#5C5470]/30 bg-[#5C5470]/10 px-4 py-3 text-sm text-[#3F3852]"
        >
          <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-[#5C5470]" />
          <p>
            <strong className="font-semibold">Rèm riêng tư đang bật:</strong>{" "}
            Các mục chỉ mình bạn xem (<code className="text-xs">owner_only</code>)
            hiện đang được loại khỏi bản xuất JSON và Sách kỷ niệm.
          </p>
        </div>
      )}

      <PaperCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-editorial text-lg font-semibold text-[#2D2622]">
              Tổng quan dữ liệu sẽ xuất
            </h2>
            <p className="text-xs text-[#786B63]">
              Số liệu tự động phản ánh quyền xem hiện tại của bạn.
            </p>
          </div>
          <span className="rounded-full border border-[#EAE0D5] bg-[#FAF6F0] px-3 py-1 text-xs font-medium text-[#786B63]">
            Ngày xuất: {bundle.exportedAt}
          </span>
        </div>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {summaryStats.map((stat) => (
            <div
              key={stat.key}
              data-testid={`archive-stat-${stat.key}`}
              className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/70 px-3.5 py-3"
            >
              <dt className="text-xs font-medium text-[#786B63]">
                {stat.label}
              </dt>
              <dd className="mt-1 font-serif-editorial text-2xl font-semibold text-[#2D2622]">
                {stat.count}
              </dd>
              {stat.note && (
                <p className="mt-0.5 text-[11px] text-[#786B63]">{stat.note}</p>
              )}
            </div>
          ))}
        </dl>

        {lockedLettersCount > 0 && (
          <p className="flex items-center gap-2 text-xs text-[#786B63]">
            <Lock className="h-3.5 w-3.5 shrink-0 text-[#C49A45]" />
            Có {lockedLettersCount} thư viên nang thời gian đang niêm phong: bản
            xuất chỉ giữ tiêu đề và mốc mở khóa, nội dung luôn được giữ kín.
          </p>
        )}
      </PaperCard>

      <div className="grid gap-5 md:grid-cols-2">
        <PaperCard className="flex flex-col justify-between space-y-5">
          <div className="space-y-2.5">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#C86D5B]/12 text-[#C86D5B]">
              <FileJson className="h-5 w-5" />
            </div>
            <h2 className="font-serif-editorial text-xl font-semibold text-[#2D2622]">
              Bản sao lưu dữ liệu (JSON)
            </h2>
            <p className="text-sm leading-relaxed text-[#786B63]">
              Lưu toàn bộ chương, cột mốc, kỷ niệm, hồ sơ, quà tặng, thư từ và
              bucket list dưới dạng tệp{" "}
              <code className="rounded bg-[#FAF6F0] px-1.5 py-0.5 text-xs text-[#2D2622]">
                hanh-trinh-archive-{bundle.exportedAt}.json
              </code>{" "}
              để cất giữ dài lâu.
            </p>
          </div>

          <div>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#EAE0D5] bg-[#FAF6F0] px-4 py-2.5 text-sm font-semibold text-[#2D2622] transition hover:border-[#C86D5B]/40 hover:bg-[#F3ECE2] sm:w-auto"
            >
              <Download className="h-4 w-4 text-[#C86D5B]" />
              Tải bản sao lưu JSON
            </button>
          </div>
        </PaperCard>

        <PaperCard className="flex flex-col justify-between space-y-5 border-t-4 border-t-[#C86D5B]">
          <div className="space-y-2.5">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#C49A45]/15 text-[#9C7624]">
              <BookHeart className="h-5 w-5" />
            </div>
            <h2 className="font-serif-editorial text-xl font-semibold text-[#2D2622]">
              Sách kỷ niệm (In / Lưu PDF)
            </h2>
            <p className="text-sm leading-relaxed text-[#786B63]">
              Dàn trang theo phong cách nhật ký giấy kem ấm áp, tối ưu cho hộp
              thoại In hoặc Lưu thành PDF của trình duyệt. Trên điện thoại, bạn
              có thể tải trực tiếp tệp HTML để mở và lưu bất cứ lúc nào.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={handleOpenKeepsakeBook}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C86D5B] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#B35A49]"
              >
                <Printer className="h-4 w-4" />
                Mở Sách kỷ niệm để In / Lưu PDF
              </button>

              <button
                type="button"
                onClick={handleDownloadKeepsakeHtml}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#EAE0D5] bg-white px-4 py-2.5 text-sm font-semibold text-[#2D2622] transition hover:bg-[#FAF6F0]"
              >
                <Download className="h-4 w-4 text-[#786B63]" />
                Tải Sách kỷ niệm (.html)
              </button>
            </div>

            {popupBlocked && (
              <div
                role="alert"
                className="rounded-xl border border-[#C86D5B]/30 bg-[#C86D5B]/10 px-3.5 py-2.5 text-xs leading-relaxed text-[#7E3C30]"
              >
                Trình duyệt đang chặn cửa sổ bật lên (pop-up). Hãy cho phép mở
                tab mới hoặc bấm{" "}
                <strong className="font-semibold">Tải Sách kỷ niệm (.html)</strong>{" "}
                ngay bên trên để lưu và mở trực tiếp.
              </div>
            )}
          </div>
        </PaperCard>
      </div>
    </div>
  );
}
