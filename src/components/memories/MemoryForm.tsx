"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ImagePlus, LocateFixed, MapPin, RefreshCw, Trash2 } from "lucide-react";
import { PaperCard } from "@/components/ui/PaperCard";
import { createClient } from "@/lib/supabase/client";
import { usePrivacyCurtain } from "@/modules/auth/context";
import type { PrivacyVisibility } from "@/modules/auth/types";
import type { Chapter } from "@/modules/journey/types";
import { createMemoryAction, updateMemoryAction } from "@/modules/memories/actions";
import { clearMemoryDraft, loadMemoryDraft, saveMemoryDraft } from "@/modules/memories/draft";
import { compressImageToWebp } from "@/modules/memories/image-compression";
import { SupabaseStorageAdapter } from "@/modules/memories/storage/supabase-adapter";
import type { MemoryDraft, MemoryMood, MemoryWithMedia } from "@/modules/memories/types";

interface PendingImage {
  localId: string;
  file?: File;
  previewUrl: string;
  caption: string;
  status: "uploading" | "uploaded" | "error";
  storagePath?: string;
  errorMsg?: string;
}

const emptySubscribe = () => () => {};

function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

function parseCoordinate(
  raw: string,
  label: string,
  min: number,
  max: number
): { value: number | null; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { value: null };
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < min || num > max) {
    return {
      value: null,
      error: `${label} phải là số hợp lệ trong khoảng ${min} đến ${max}.`,
    };
  }
  return { value: num };
}

function formatVietnamDateTimeInput(date: Date): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
    .format(date)
    .replace(" ", "T");
}

export function MemoryForm({
  chapters,
  defaultChapterId,
  initialMemory,
}: {
  chapters: Chapter[];
  defaultChapterId: string | null;
  initialMemory?: MemoryWithMedia;
}) {
  const isClient = useIsClient();
  const { member } = usePrivacyCurtain();
  const isEdit = Boolean(initialMemory);
  const initialDraft = isClient && !isEdit ? loadMemoryDraft(member.userId) : null;
  const defaultHappenedAt = initialMemory
    ? formatVietnamDateTimeInput(new Date(initialMemory.happenedAt))
    : isClient
    ? formatVietnamDateTimeInput(new Date())
    : "";

  return (
    <MemoryFormInner
      key={
        initialMemory
          ? `edit-${initialMemory.id}`
          : isClient
          ? `client-${member.userId}`
          : "ssr"
      }
      chapters={chapters}
      defaultChapterId={defaultChapterId}
      initialDraft={initialDraft}
      initialMemory={initialMemory}
      defaultHappenedAt={defaultHappenedAt}
    />
  );
}

function MemoryFormInner({
  chapters,
  defaultChapterId,
  initialDraft,
  initialMemory,
  defaultHappenedAt,
}: {
  chapters: Chapter[];
  defaultChapterId: string | null;
  initialDraft: MemoryDraft | null;
  initialMemory?: MemoryWithMedia;
  defaultHappenedAt: string;
}) {
  const router = useRouter();
  const { member } = usePrivacyCurtain();
  const isEdit = Boolean(initialMemory);

  const [title, setTitle] = useState(
    () => initialMemory?.title ?? initialDraft?.title ?? ""
  );
  const [content, setContent] = useState(
    () => initialMemory?.content ?? initialDraft?.content ?? ""
  );
  const [happenedAt, setHappenedAt] = useState(
    () => initialDraft?.happenedAt || defaultHappenedAt
  );
  const [locationName, setLocationName] = useState(
    () => initialMemory?.locationName ?? initialDraft?.locationName ?? ""
  );
  const [latitude, setLatitude] = useState(
    () =>
      initialMemory?.latitude != null
        ? String(initialMemory.latitude)
        : initialDraft?.latitude ?? ""
  );
  const [longitude, setLongitude] = useState(
    () =>
      initialMemory?.longitude != null
        ? String(initialMemory.longitude)
        : initialDraft?.longitude ?? ""
  );
  const [coordsOpen, setCoordsOpen] = useState(() =>
    Boolean(
      initialMemory?.latitude != null ||
        initialMemory?.longitude != null ||
        initialDraft?.latitude ||
        initialDraft?.longitude
    )
  );
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [mood, setMood] = useState<MemoryMood | "">(
    () => initialMemory?.mood ?? initialDraft?.mood ?? "romantic"
  );
  const [chapterId, setChapterId] = useState<string>(
    () => initialMemory?.chapterId ?? initialDraft?.chapterId ?? defaultChapterId ?? ""
  );
  const [visibility, setVisibility] = useState<PrivacyVisibility>(() =>
    member.role === "owner"
      ? (initialMemory?.visibility ?? initialDraft?.visibility ?? "shared")
      : "shared"
  );
  const [videoLink, setVideoLink] = useState(
    () =>
      initialMemory?.media.find((m) => m.mediaType === "video_link")?.externalUrl ?? ""
  );
  const [images, setImages] = useState<PendingImage[]>(() =>
    (initialMemory?.media ?? [])
      .filter((m) => m.mediaType === "image" && m.storagePath && m.signedUrl)
      .map((m) => ({
        localId: m.id,
        previewUrl: m.signedUrl!,
        caption: m.caption ?? "",
        status: "uploaded" as const,
        storagePath: m.storagePath!,
      }))
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isEdit) return;
    if (!title && !content && !locationName && !latitude && !longitude) {
      clearMemoryDraft();
      return;
    }
    saveMemoryDraft({
      userId: member.userId,
      title,
      content,
      happenedAt,
      locationName,
      latitude,
      longitude,
      mood,
      visibility,
      chapterId: chapterId || null,
      updatedAt: Date.now(),
    });
  }, [
    isEdit,
    member.userId,
    title,
    content,
    happenedAt,
    locationName,
    latitude,
    longitude,
    mood,
    visibility,
    chapterId,
  ]);

  function handleGetCurrentLocation() {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setCoordsOpen(true);
      setGeoError("Trình duyệt không hỗ trợ lấy vị trí hiện tại.");
      return;
    }
    setCoordsOpen(true);
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(6));
        setLongitude(position.coords.longitude.toFixed(6));
        setLocating(false);
      },
      (err) => {
        if (err.code === 1) {
          setGeoError("Bạn chưa cấp quyền truy cập vị trí cho trình duyệt.");
        } else if (err.code === 2) {
          setGeoError("Không thể xác định vị trí hiện tại.");
        } else if (err.code === 3) {
          setGeoError("Quá thời gian chờ lấy vị trí. Vui lòng thử lại.");
        } else {
          setGeoError("Không thể lấy vị trí hiện tại.");
        }
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function uploadSingleImage(item: PendingImage) {
    if (!item.file) return;
    setImages((prev) =>
      prev.map((x) =>
        x.localId === item.localId ? { ...x, status: "uploading", errorMsg: undefined } : x
      )
    );
    try {
      const compressed = await compressImageToWebp(item.file);
      const adapter = new SupabaseStorageAdapter(createClient());
      const { storagePath } = await adapter.uploadImage(compressed, member.userId);
      setImages((prev) =>
        prev.map((x) =>
          x.localId === item.localId
            ? { ...x, status: "uploaded", storagePath }
            : x
        )
      );
    } catch (err) {
      setImages((prev) =>
        prev.map((x) =>
          x.localId === item.localId
            ? {
                ...x,
                status: "error",
                errorMsg: err instanceof Error ? err.message : "Lỗi tải ảnh",
              }
            : x
        )
      );
    }
  }

  function handleSelectFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    const newItems: PendingImage[] = files.map((file) => ({
      localId: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file),
      caption: "",
      status: "uploading",
    }));
    setImages((prev) => [...prev, ...newItems]);
    newItems.forEach((item) => {
      void uploadSingleImage(item);
    });
    e.target.value = "";
  }

  function handleRemoveImage(localId: string) {
    setImages((prev) => {
      const target = prev.find((x) => x.localId === localId);
      if (target?.file) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((x) => x.localId !== localId);
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (images.some((i) => i.status === "uploading")) {
      setError("Đang tải ảnh lên, vui lòng đợi một chút...");
      return;
    }
    if (images.some((i) => i.status === "error")) {
      setError("Có ảnh bị lỗi khi tải lên. Hãy bấm thử lại hoặc xóa ảnh lỗi.");
      return;
    }

    const normalizedDateInput = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(happenedAt)
      ? `${happenedAt}:00+07:00`
      : happenedAt;
    const parsedDate = new Date(normalizedDateInput);
    if (Number.isNaN(parsedDate.getTime())) {
      setError("Vui lòng chọn thời gian hợp lệ.");
      return;
    }

    const parsedLat = parseCoordinate(latitude, "Vĩ độ", -90, 90);
    if (parsedLat.error) {
      setCoordsOpen(true);
      setError(parsedLat.error);
      return;
    }

    const parsedLng = parseCoordinate(longitude, "Kinh độ", -180, 180);
    if (parsedLng.error) {
      setCoordsOpen(true);
      setError(parsedLng.error);
      return;
    }

    setSubmitting(true);
    setError(null);

    const media = [
      ...images
        .filter((i) => i.storagePath)
        .map((i) => ({
          mediaType: "image" as const,
          storagePath: i.storagePath!,
          caption: i.caption || null,
        })),
      ...(videoLink.trim()
        ? [
            {
              mediaType: "video_link" as const,
              externalUrl: videoLink.trim(),
              caption: "Video kỷ niệm",
            },
          ]
        : []),
    ];

    const payload = {
      chapterId: chapterId || null,
      title,
      content,
      happenedAt: parsedDate.toISOString(),
      locationName: locationName || null,
      latitude: parsedLat.value,
      longitude: parsedLng.value,
      mood: mood || null,
      tags: initialMemory?.tags ?? [],
      visibility: member.role === "owner" ? visibility : "shared",
      media,
    };

    if (initialMemory) {
      const res = await updateMemoryAction(initialMemory.id, payload);
      if (res.error) {
        setError(res.error);
        setSubmitting(false);
        return;
      }
      router.push(`/memories/${initialMemory.id}`);
      router.refresh();
      return;
    }

    const res = await createMemoryAction(payload);
    if (res.error) {
      setError(res.error);
      setSubmitting(false);
      return;
    }

    clearMemoryDraft();
    router.push(res.memoryId ? `/memories/${res.memoryId}` : "/timeline");
    router.refresh();
  }

  return (
    <PaperCard>
      <h1 className="font-serif-editorial text-2xl font-semibold">
        {isEdit ? "Chỉnh sửa kỷ niệm" : "Ghi lại một kỷ niệm"}
      </h1>
      <p className="mt-1 text-xs text-[#786B63]">
        {isEdit
          ? "Cập nhật nội dung, thời gian, chương hoặc ảnh cho kỷ niệm này."
          : "Nội dung đang gõ được lưu nháp tự động để tránh mất bài nếu rớt mạng."}
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium">Tiêu đề kỷ niệm</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="Ví dụ: Buổi tối đi dạo dưới mưa"
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium">Thời gian</label>
            <input
              type="datetime-local"
              value={happenedAt}
              onChange={(e) => setHappenedAt(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium">Thuộc Chương</label>
            <select
              value={chapterId}
              onChange={(e) => setChapterId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm"
            >
              <option value="">-- Không gắn chương --</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium">Địa điểm</label>
            <input
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              placeholder="Tên quán, con đường, thành phố..."
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium">Cảm xúc</label>
            <select
              value={mood}
              onChange={(e) => setMood(e.target.value as MemoryMood | "")}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm"
            >
              <option value="romantic">Lãng mạn</option>
              <option value="happy">Vui vẻ</option>
              <option value="cozy">Ấm áp / Bình yên</option>
              <option value="funny">Hài hước</option>
              <option value="emotional">Xúc động</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/50 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setCoordsOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2D2622] hover:text-[#C86D5B]"
            >
              <MapPin className="h-4 w-4 text-[#C86D5B]" />
              Tọa độ bản đồ (tùy chọn)
              <ChevronDown
                className={`h-4 w-4 text-[#786B63] transition-transform ${
                  coordsOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            <button
              type="button"
              onClick={handleGetCurrentLocation}
              disabled={locating}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#C86D5B]/40 bg-white px-2.5 py-1 text-xs font-medium text-[#C86D5B] hover:bg-[#C86D5B]/5 disabled:opacity-60"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              {locating ? "Đang lấy vị trí..." : "Lấy vị trí hiện tại"}
            </button>
          </div>

          {coordsOpen && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#786B63]">
                  Vĩ độ (Latitude)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="Ví dụ: 21.028511"
                  className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#786B63]">
                  Kinh độ (Longitude)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="Ví dụ: 105.804817"
                  className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {geoError && (
            <p className="mt-2 text-xs text-[#C86D5B]">{geoError}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium">Câu chuyện của hai bạn</label>
          <textarea
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            placeholder="Hôm nay có điều gì đáng nhớ, cô ấy đã nói gì hoặc thích món gì..."
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2.5 text-sm"
          />
        </div>

        {member.role === "owner" && (
          <div>
            <label className="block text-sm font-medium">Quyền riêng tư</label>
            <div className="mt-1.5 flex gap-3">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  checked={visibility === "shared"}
                  onChange={() => setVisibility("shared")}
                />
                Chung hai đứa
              </label>
              <label className="flex items-center gap-2 text-sm text-[#5C5470]">
                <input
                  type="radio"
                  checked={visibility === "owner_only"}
                  onChange={() => setVisibility("owner_only")}
                />
                Chỉ mình tôi (Bí mật)
              </label>
            </div>
          </div>
        )}

        {/* Image Uploader */}
        <div>
          <label className="block text-sm font-medium">Ảnh Polaroid (tự nén WebP)</label>
          <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#C86D5B]/50 bg-[#FAF6F0]/60 px-4 py-4 text-sm font-medium text-[#C86D5B] hover:bg-[#C86D5B]/5">
            <ImagePlus className="h-4 w-4" />
            Chọn ảnh từ máy hoặc điện thoại
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleSelectFiles}
              className="hidden"
            />
          </label>

          {images.length > 0 && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {images.map((img) => (
                <div
                  key={img.localId}
                  className="rounded-xl border border-[#EAE0D5] bg-white p-2.5"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.previewUrl}
                    alt="Preview"
                    className="h-36 w-full rounded-lg object-cover"
                  />
                  <input
                    value={img.caption}
                    maxLength={180}
                    onChange={(e) =>
                      setImages((prev) =>
                        prev.map((x) =>
                          x.localId === img.localId ? { ...x, caption: e.target.value } : x
                        )
                      )
                    }
                    placeholder="Chú thích Polaroid..."
                    className="mt-2 w-full rounded-lg border border-[#EAE0D5] px-2.5 py-1.5 text-xs"
                  />
                  <div className="mt-1.5 flex items-center justify-between text-xs">
                    <span
                      className={
                        img.status === "error"
                          ? "text-[#C86D5B]"
                          : img.status === "uploaded"
                          ? "text-emerald-700"
                          : "text-[#786B63]"
                      }
                    >
                      {img.status === "uploading" && "Đang nén & tải lên..."}
                      {img.status === "uploaded" && "Đã tải xong"}
                      {img.status === "error" && (img.errorMsg ?? "Lỗi")}
                    </span>

                    <div className="flex items-center gap-2">
                      {img.status === "error" && (
                        <button
                          type="button"
                          onClick={() => void uploadSingleImage(img)}
                          className="inline-flex items-center gap-1 text-[#C86D5B] hover:underline"
                        >
                          <RefreshCw className="h-3 w-3" /> Thử lại
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(img.localId)}
                        className="text-[#786B63] hover:text-[#C86D5B]"
                        aria-label="Xóa ảnh"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium">
            Link Video kỷ niệm (tùy chọn — YouTube Unlisted / Google Drive)
          </label>
          <input
            type="url"
            value={videoLink}
            onChange={(e) => setVideoLink(e.target.value)}
            placeholder="https://youtu.be/..."
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] px-3.5 py-2 text-sm"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-[#C86D5B]/10 px-3 py-2 text-sm text-[#C86D5B]">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-xl border border-[#EAE0D5] px-4 py-2.5 text-sm font-medium text-[#786B63]"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-[#C86D5B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B35A49] disabled:opacity-60"
          >
            {submitting
              ? "Đang lưu..."
              : isEdit
              ? "Lưu thay đổi"
              : "Lưu kỷ niệm"}
          </button>
        </div>
      </form>
    </PaperCard>
  );
}
