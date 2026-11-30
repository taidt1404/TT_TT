"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, MapPin, Pencil, Trash2 } from "lucide-react";
import { LightboxModal } from "@/components/ui/LightboxModal";
import { PaperCard } from "@/components/ui/PaperCard";
import { PolaroidCard } from "@/components/ui/PolaroidCard";
import { VisibilityBadge } from "@/components/ui/VisibilityBadge";
import { usePrivacyCurtain } from "@/modules/auth/context";
import { canViewVisibility } from "@/modules/auth/privacy";
import { deleteMemoryAction } from "@/modules/memories/actions";
import { isSafeHttpUrl } from "@/modules/memories/schemas";
import type { MemoryWithMedia } from "@/modules/memories/types";

export function MemoryDetailClient({ memory }: { memory: MemoryWithMedia }) {
  const router = useRouter();
  const { member, curtainEnabled } = usePrivacyCurtain();
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (!canViewVisibility(member.role, memory.visibility, curtainEnabled)) {
    return (
      <PaperCard>
        <p className="text-sm text-[#786B63]">
          Kỷ niệm này đang được ẩn bởi chế độ Riêng tư.
        </p>
      </PaperCard>
    );
  }

  const imageMedia = memory.media.filter((m) => m.mediaType === "image" && m.signedUrl);
  const videoMedia = memory.media.filter(
    (m) => m.mediaType === "video_link" && m.externalUrl && isSafeHttpUrl(m.externalUrl)
  );

  async function handleDelete() {
    if (!window.confirm("Bạn có chắc muốn xóa kỷ niệm này không?")) return;
    setDeleting(true);
    setDeleteError(null);
    const res = await deleteMemoryAction(memory.id);
    if (res.error) {
      setDeleteError(res.error);
      setDeleting(false);
      return;
    }
    router.push("/timeline");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <PaperCard>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#786B63]">
              <span>
                {new Date(memory.happenedAt).toLocaleString("vi-VN", {
                  timeZone: "Asia/Ho_Chi_Minh",
                })}
              </span>
              <VisibilityBadge visibility={memory.visibility} />
            </div>
            <h1 className="mt-2 font-serif-editorial text-2xl font-semibold md:text-3xl">
              {memory.title}
            </h1>
            {memory.locationName && (
              <p className="mt-1.5 inline-flex items-center gap-1 text-sm text-[#786B63]">
                <MapPin className="h-4 w-4 text-[#C86D5B]" />
                {memory.locationName}
              </p>
            )}
          </div>

          {(member.role === "owner" || memory.createdBy === member.userId) && (
            <div className="flex items-center gap-2">
              <Link
                href={`/memories/${memory.id}/edit`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE0D5] px-3 py-1.5 text-xs font-medium text-[#2D2622] hover:border-[#C86D5B] hover:text-[#C86D5B]"
              >
                <Pencil className="h-3.5 w-3.5" />
                Chỉnh sửa
              </Link>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE0D5] px-3 py-1.5 text-xs font-medium text-[#786B63] hover:border-[#C86D5B] hover:text-[#C86D5B]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deleting ? "Đang xóa..." : "Xóa"}
              </button>
            </div>
          )}
        </div>

        {deleteError && (
          <p className="mt-3 rounded-xl bg-[#C86D5B]/10 px-3 py-2 text-sm text-[#C86D5B]">
            {deleteError}
          </p>
        )}

        <div className="mt-5 whitespace-pre-wrap text-[15px] leading-relaxed text-[#2D2622]">
          {memory.content}
        </div>

        {videoMedia.length > 0 && (
          <div className="mt-5 space-y-2 border-t border-[#EAE0D5] pt-4">
            {videoMedia.map((v) => (
              <a
                key={v.id}
                href={v.externalUrl!}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm font-medium text-[#C86D5B] hover:underline"
              >
                <ExternalLink className="h-4 w-4" />
                Mở video kỷ niệm
              </a>
            ))}
          </div>
        )}
      </PaperCard>

      {imageMedia.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {imageMedia.map((img, idx) => (
            <PolaroidCard
              key={img.id}
              imageUrl={img.signedUrl!}
              caption={img.caption}
              onClick={() => setLightboxIdx(idx)}
            />
          ))}
        </div>
      )}

      <LightboxModal
        images={imageMedia.map((i) => ({ url: i.signedUrl!, caption: i.caption }))}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={setLightboxIdx}
      />
    </div>
  );
}
