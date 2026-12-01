"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  EyeOff,
  Gift,
  Heart,
  Lock,
  Pencil,
  Plus,
  Sparkles,
  Tag,
  Trash2,
} from "lucide-react";
import { PaperCard } from "@/components/ui/PaperCard";
import { VisibilityBadge } from "@/components/ui/VisibilityBadge";
import { usePrivacyCurtain } from "@/modules/auth/context";
import { filterByPrivacyCurtain } from "@/modules/auth/privacy";
import type { PrivacyVisibility } from "@/modules/auth/types";
import {
  createGiftIdeaAction,
  deleteGiftIdeaAction,
  updateGiftIdeaAction,
} from "@/modules/gifts/actions";
import type { GiftIdea, GiftStatus } from "@/modules/gifts/types";
import { isSafeHttpUrl } from "@/modules/memories/schemas";

type LayerFilter = "all" | "shared" | "owner_only";
type StatusFilter = "all" | GiftStatus;

interface GiftFormValues {
  title: string;
  occasion: string;
  estimatedPrice: string;
  plannedDate: string;
  referenceUrl: string;
  description: string;
  status: GiftStatus;
  giftedAt: string;
  herReaction: string;
  visibility: PrivacyVisibility;
}

const STATUS_META: Record<
  GiftStatus,
  { label: string; badgeClass: string }
> = {
  wishlist: {
    label: "Wishlist",
    badgeClass: "bg-[#C49A45]/12 text-[#8F6B21]",
  },
  planned: {
    label: "Đã lên kế hoạch",
    badgeClass: "bg-[#C86D5B]/12 text-[#C86D5B]",
  },
  gifted: {
    label: "Đã tặng",
    badgeClass: "border border-emerald-200 bg-emerald-50 text-emerald-700",
  },
};

const STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: StatusFilter;
  label: string;
}> = [
  { value: "all", label: "Tất cả" },
  { value: "wishlist", label: "Wishlist" },
  { value: "planned", label: "Đã lên kế hoạch" },
  { value: "gifted", label: "Đã tặng" },
];

function formatVndPrice(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(amount)} đ`;
}

function buildEmptyFormValues(
  defaultVisibility: PrivacyVisibility
): GiftFormValues {
  return {
    title: "",
    occasion: "",
    estimatedPrice: "",
    plannedDate: "",
    referenceUrl: "",
    description: "",
    status: "wishlist",
    giftedAt: "",
    herReaction: "",
    visibility: defaultVisibility,
  };
}

function toFormValues(gift: GiftIdea): GiftFormValues {
  return {
    title: gift.title,
    occasion: gift.occasion ?? "",
    estimatedPrice:
      gift.estimatedPrice !== null ? String(gift.estimatedPrice) : "",
    plannedDate: gift.plannedDate ?? "",
    referenceUrl: gift.referenceUrl ?? "",
    description: gift.description ?? "",
    status: gift.status,
    giftedAt: gift.giftedAt ?? "",
    herReaction: gift.herReaction ?? "",
    visibility: gift.visibility,
  };
}

function buildActionPayload(
  values: GiftFormValues,
  effectiveVisibility: PrivacyVisibility
) {
  const trimmedPrice = values.estimatedPrice.trim();
  const isGifted = values.status === "gifted";

  return {
    title: values.title.trim(),
    occasion: values.occasion.trim() || null,
    estimatedPrice: trimmedPrice === "" ? null : Number(trimmedPrice),
    plannedDate: values.plannedDate.trim() || null,
    referenceUrl: values.referenceUrl.trim() || null,
    description: values.description.trim() || null,
    status: values.status,
    giftedAt: isGifted ? values.giftedAt.trim() || null : null,
    herReaction: isGifted ? values.herReaction.trim() || null : null,
    visibility: effectiveVisibility,
  };
}

function GiftForm({
  idPrefix,
  heading,
  values,
  todayIso,
  isOwner,
  canChooseVisibility,
  curtainEnabled,
  pending,
  error,
  submitLabel,
  onChange,
  onSubmit,
  onCancel,
}: {
  idPrefix: string;
  heading: string;
  values: GiftFormValues;
  todayIso: string;
  isOwner: boolean;
  canChooseVisibility: boolean;
  curtainEnabled: boolean;
  pending: boolean;
  error: string | null;
  submitLabel: string;
  onChange: (next: GiftFormValues) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}) {
  function handleStatusChange(nextStatus: GiftStatus) {
    onChange({
      ...values,
      status: nextStatus,
      giftedAt:
        nextStatus === "gifted" && !values.giftedAt
          ? todayIso
          : values.giftedAt,
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-serif-editorial text-lg font-semibold text-[#2D2622]">
          {heading}
        </h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor={`${idPrefix}-title`}
            className="block text-xs font-medium text-[#786B63]"
          >
            Tên món quà
          </label>
          <input
            id={`${idPrefix}-title`}
            type="text"
            required
            disabled={pending}
            value={values.title}
            onChange={(e) => onChange({ ...values, title: e.target.value })}
            placeholder="Vd: Son Dior 999, Bó hoa hướng dương, Vé concert..."
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] placeholder:text-[#786B63]/60 focus:border-[#C86D5B] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-occasion`}
            className="block text-xs font-medium text-[#786B63]"
          >
            Dịp tặng
          </label>
          <input
            id={`${idPrefix}-occasion`}
            type="text"
            maxLength={100}
            disabled={pending}
            value={values.occasion}
            onChange={(e) => onChange({ ...values, occasion: e.target.value })}
            placeholder="Vd: Sinh nhật, Kỷ niệm 1 năm, 8/3..."
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] placeholder:text-[#786B63]/60 focus:border-[#C86D5B] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-estimated-price`}
            className="block text-xs font-medium text-[#786B63]"
          >
            Giá dự kiến (VNĐ)
          </label>
          <input
            id={`${idPrefix}-estimated-price`}
            type="number"
            min={0}
            step={1}
            disabled={pending}
            value={values.estimatedPrice}
            onChange={(e) =>
              onChange({ ...values, estimatedPrice: e.target.value })
            }
            placeholder="Vd: 950000"
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] placeholder:text-[#786B63]/60 focus:border-[#C86D5B] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-planned-date`}
            className="block text-xs font-medium text-[#786B63]"
          >
            Ngày dự kiến
          </label>
          <input
            id={`${idPrefix}-planned-date`}
            type="date"
            disabled={pending}
            value={values.plannedDate}
            onChange={(e) =>
              onChange({ ...values, plannedDate: e.target.value })
            }
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] focus:border-[#C86D5B] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-status`}
            className="block text-xs font-medium text-[#786B63]"
          >
            Trạng thái
          </label>
          <select
            id={`${idPrefix}-status`}
            disabled={pending}
            value={values.status}
            onChange={(e) => handleStatusChange(e.target.value as GiftStatus)}
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] focus:border-[#C86D5B] focus:outline-none"
          >
            <option value="wishlist">Wishlist</option>
            <option value="planned">Đã lên kế hoạch</option>
            <option value="gifted">Đã tặng</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor={`${idPrefix}-reference-url`}
            className="block text-xs font-medium text-[#786B63]"
          >
            Link tham khảo
          </label>
          <input
            id={`${idPrefix}-reference-url`}
            type="text"
            inputMode="url"
            disabled={pending}
            value={values.referenceUrl}
            onChange={(e) =>
              onChange({ ...values, referenceUrl: e.target.value })
            }
            placeholder="https://..."
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] placeholder:text-[#786B63]/60 focus:border-[#C86D5B] focus:outline-none"
          />
        </div>

        {values.status === "gifted" && (
          <>
            <div>
              <label
                htmlFor={`${idPrefix}-gifted-at`}
                className="block text-xs font-medium text-[#786B63]"
              >
                Ngày đã tặng
              </label>
              <input
                id={`${idPrefix}-gifted-at`}
                type="date"
                disabled={pending}
                value={values.giftedAt}
                onChange={(e) =>
                  onChange({ ...values, giftedAt: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] focus:border-[#C86D5B] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor={`${idPrefix}-her-reaction`}
                className="block text-xs font-medium text-[#786B63]"
              >
                Cảm xúc của cô ấy
              </label>
              <textarea
                id={`${idPrefix}-her-reaction`}
                rows={2}
                maxLength={500}
                disabled={pending}
                value={values.herReaction}
                onChange={(e) =>
                  onChange({ ...values, herReaction: e.target.value })
                }
                placeholder="Ghi lại khoảnh khắc cô ấy mở quà..."
                className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] placeholder:text-[#786B63]/60 focus:border-[#C86D5B] focus:outline-none"
              />
            </div>
          </>
        )}

        <div className="sm:col-span-2">
          <label
            htmlFor={`${idPrefix}-description`}
            className="block text-xs font-medium text-[#786B63]"
          >
            Mô tả / Ghi chú
          </label>
          <textarea
            id={`${idPrefix}-description`}
            rows={2}
            maxLength={500}
            disabled={pending}
            value={values.description}
            onChange={(e) =>
              onChange({ ...values, description: e.target.value })
            }
            placeholder="Màu sắc, size, nơi mua hoặc lý do chọn món quà này..."
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] placeholder:text-[#786B63]/60 focus:border-[#C86D5B] focus:outline-none"
          />
        </div>
      </div>

      {canChooseVisibility ? (
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-xs font-medium text-[#786B63]">
            Lớp hiển thị:
          </span>
          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[#5C5470]">
            <input
              type="radio"
              name={`${idPrefix}-visibility`}
              checked={values.visibility === "owner_only"}
              onChange={() => onChange({ ...values, visibility: "owner_only" })}
              disabled={pending}
              className="accent-[#5C5470]"
            />
            Kế hoạch bí mật (Chỉ mình tôi)
          </label>
          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[#2D2622]">
            <input
              type="radio"
              name={`${idPrefix}-visibility`}
              checked={values.visibility === "shared"}
              onChange={() => onChange({ ...values, visibility: "shared" })}
              disabled={pending}
              className="accent-[#C86D5B]"
            />
            Gợi ý chung (Hai đứa cùng thấy)
          </label>
        </div>
      ) : isOwner && curtainEnabled ? (
        <p className="flex items-center gap-1.5 text-xs text-[#5C5470]">
          <EyeOff className="h-3.5 w-3.5" />
          Rèm riêng tư đang bật — mục tạo mới sẽ lưu ở lớp chung.
        </p>
      ) : (
        <p className="flex items-center gap-1.5 rounded-xl bg-[#C86D5B]/8 px-3 py-2 text-xs font-medium text-[#C86D5B]">
          <Heart className="h-3.5 w-3.5 shrink-0" />
          Gợi ý điều em thích — chia sẻ chung để anh luôn nhớ nhé.
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-[#C86D5B]/10 px-3 py-2 text-xs text-[#C86D5B]"
        >
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={onCancel}
          className="rounded-xl border border-[#EAE0D5] bg-white px-4 py-2 text-xs font-medium text-[#786B63] hover:text-[#2D2622] disabled:opacity-60"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl bg-[#C86D5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B35A49] disabled:opacity-60"
        >
          {pending ? "Đang lưu..." : submitLabel}
        </button>
      </div>
    </form>
  );
}

export function GiftsClient({
  gifts,
  todayIso,
}: {
  gifts: GiftIdea[];
  todayIso: string;
}) {
  const router = useRouter();
  const { member, curtainEnabled } = usePrivacyCurtain();
  const isOwner = member.role === "owner";
  const canViewSecretLayer = isOwner && !curtainEnabled;

  const [layerFilter, setLayerFilter] = useState<LayerFilter>("all");
  const [prevCanViewSecretLayer, setPrevCanViewSecretLayer] =
    useState(canViewSecretLayer);
  if (prevCanViewSecretLayer !== canViewSecretLayer) {
    setPrevCanViewSecretLayer(canViewSecretLayer);
    if (!canViewSecretLayer && layerFilter === "owner_only") {
      setLayerFilter("all");
    }
  }
  const activeLayer: LayerFilter =
    !canViewSecretLayer && layerFilter === "owner_only" ? "all" : layerFilter;

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  // Add form state
  const [addOpen, setAddOpen] = useState(false);
  const [addValues, setAddValues] = useState<GiftFormValues>(() =>
    buildEmptyFormValues(canViewSecretLayer ? "owner_only" : "shared")
  );
  const [addPending, setAddPending] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Edit form state
  const [editingGiftId, setEditingGiftId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<GiftFormValues>(() =>
    buildEmptyFormValues("shared")
  );
  const [editPending, setEditPending] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Quick mark-as-gifted state
  const [quickGiftId, setQuickGiftId] = useState<string | null>(null);
  const [quickGiftedAt, setQuickGiftedAt] = useState(todayIso);
  const [quickHerReaction, setQuickHerReaction] = useState("");
  const [quickPending, setQuickPending] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);

  // Delete confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const visibleByCurtain = useMemo(
    () => filterByPrivacyCurtain(gifts, member.role, curtainEnabled),
    [gifts, member.role, curtainEnabled]
  );

  const filteredGifts = useMemo(() => {
    return visibleByCurtain.filter((gift) => {
      if (activeLayer !== "all" && gift.visibility !== activeLayer) {
        return false;
      }
      if (statusFilter !== "all" && gift.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [visibleByCurtain, activeLayer, statusFilter]);

  function openAddForm() {
    setEditingGiftId(null);
    setQuickGiftId(null);
    setConfirmDeleteId(null);
    setAddValues(
      buildEmptyFormValues(canViewSecretLayer ? "owner_only" : "shared")
    );
    setAddError(null);
    setAddOpen(true);
  }

  function openEditForm(gift: GiftIdea) {
    setAddOpen(false);
    setQuickGiftId(null);
    setConfirmDeleteId(null);
    setEditingGiftId(gift.id);
    setEditValues(toFormValues(gift));
    setEditError(null);
  }

  function openQuickGift(gift: GiftIdea) {
    setAddOpen(false);
    setEditingGiftId(null);
    setConfirmDeleteId(null);
    setQuickGiftId(gift.id);
    setQuickGiftedAt(gift.giftedAt ?? todayIso);
    setQuickHerReaction(gift.herReaction ?? "");
    setQuickError(null);
  }

  function validateForm(values: GiftFormValues): string | null {
    if (!values.title.trim()) {
      return "Vui lòng nhập tên món quà.";
    }
    const trimmedUrl = values.referenceUrl.trim();
    if (trimmedUrl && !isSafeHttpUrl(trimmedUrl)) {
      return "Link tham khảo phải bắt đầu bằng http:// hoặc https://.";
    }
    return null;
  }

  async function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validationError = validateForm(addValues);
    if (validationError) {
      setAddError(validationError);
      return;
    }

    const effectiveVisibility: PrivacyVisibility = canViewSecretLayer
      ? addValues.visibility
      : "shared";

    setAddError(null);
    setAddPending(true);
    try {
      const res = await createGiftIdeaAction(
        buildActionPayload(addValues, effectiveVisibility)
      );
      if (res.error) {
        setAddError(res.error);
        return;
      }
      setAddOpen(false);
      setAddValues(
        buildEmptyFormValues(canViewSecretLayer ? "owner_only" : "shared")
      );
      router.refresh();
    } catch {
      setAddError("Không thể lưu ý tưởng quà tặng lúc này. Vui lòng thử lại.");
    } finally {
      setAddPending(false);
    }
  }

  async function handleEditSubmit(e: React.FormEvent, gift: GiftIdea) {
    e.preventDefault();
    const validationError = validateForm(editValues);
    if (validationError) {
      setEditError(validationError);
      return;
    }

    const effectiveVisibility: PrivacyVisibility = !isOwner
      ? "shared"
      : canViewSecretLayer
        ? editValues.visibility
        : gift.visibility;

    setEditError(null);
    setEditPending(true);
    try {
      const res = await updateGiftIdeaAction(
        gift.id,
        buildActionPayload(editValues, effectiveVisibility)
      );
      if (res.error) {
        setEditError(res.error);
        return;
      }
      setEditingGiftId(null);
      router.refresh();
    } catch {
      setEditError("Không thể cập nhật món quà lúc này. Vui lòng thử lại.");
    } finally {
      setEditPending(false);
    }
  }

  async function handleQuickMarkGifted(e: React.FormEvent, gift: GiftIdea) {
    e.preventDefault();
    setQuickError(null);
    setQuickPending(true);
    try {
      const res = await updateGiftIdeaAction(gift.id, {
        title: gift.title,
        description: gift.description,
        referenceUrl: gift.referenceUrl,
        estimatedPrice: gift.estimatedPrice,
        occasion: gift.occasion,
        plannedDate: gift.plannedDate,
        status: "gifted",
        giftedAt: quickGiftedAt.trim() || todayIso,
        herReaction: quickHerReaction.trim() || null,
        visibility: gift.visibility,
      });
      if (res.error) {
        setQuickError(res.error);
        return;
      }
      setQuickGiftId(null);
      router.refresh();
    } catch {
      setQuickError("Không thể cập nhật trạng thái đã tặng. Vui lòng thử lại.");
    } finally {
      setQuickPending(false);
    }
  }

  async function handleDeleteGift(id: string) {
    setDeleteError(null);
    setDeletingId(id);
    try {
      const res = await deleteGiftIdeaAction(id);
      if (res.error) {
        setDeleteError(res.error);
        return;
      }
      setConfirmDeleteId(null);
      router.refresh();
    } catch {
      setDeleteError("Không thể xóa món quà lúc này. Vui lòng thử lại.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif-editorial text-2xl font-semibold text-[#2D2622] md:text-3xl">
            Quà tặng &amp; Wishlist
          </h1>
          <p className="mt-1 text-sm text-[#786B63]">
            Nơi lưu giữ những điều em thích và kế hoạch bất ngờ cho những dịp đặc biệt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isOwner && curtainEnabled && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5C5470]/10 px-3 py-1 text-xs font-medium text-[#5C5470]">
              <EyeOff className="h-3.5 w-3.5" />
              Rèm riêng tư đang bật
            </span>
          )}
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#C86D5B] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#B35A49]"
          >
            <Plus className="h-4 w-4" />
            {isOwner ? "Thêm món quà" : "Gợi ý điều em thích"}
          </button>
        </div>
      </div>

      {/* 2-Layer Filter Tabs & Status Pills */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Lớp quà tặng"
          className="inline-flex flex-wrap rounded-2xl border border-[#EAE0D5] bg-[#FDFBF7] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeLayer === "all"}
            onClick={() => setLayerFilter("all")}
            className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
              activeLayer === "all"
                ? "bg-[#C86D5B] text-white shadow-xs"
                : "text-[#786B63] hover:text-[#2D2622]"
            }`}
          >
            Tất cả
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeLayer === "shared"}
            onClick={() => setLayerFilter("shared")}
            className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
              activeLayer === "shared"
                ? "bg-[#C86D5B] text-white shadow-xs"
                : "text-[#786B63] hover:text-[#2D2622]"
            }`}
          >
            Gợi ý của cô ấy
          </button>

          {canViewSecretLayer && (
            <button
              type="button"
              role="tab"
              aria-selected={activeLayer === "owner_only"}
              onClick={() => setLayerFilter("owner_only")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                activeLayer === "owner_only"
                  ? "bg-[#5C5470] text-white shadow-xs"
                  : "text-[#5C5470] hover:bg-[#5C5470]/10"
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              Kế hoạch bí mật
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label="Lọc theo trạng thái"
          className="flex flex-wrap gap-1.5"
        >
          {STATUS_FILTER_OPTIONS.map((opt) => {
            const active = statusFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(opt.value)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-[#2D2622] text-white"
                    : "border border-[#EAE0D5] bg-white text-[#786B63] hover:border-[#C86D5B] hover:text-[#2D2622]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {addOpen && (
        <PaperCard className="border-[#C86D5B]/35 bg-[#FDFBF7]">
          <GiftForm
            idPrefix="add-gift"
            heading={isOwner ? "Thêm ý tưởng quà tặng" : "Gợi ý điều em thích"}
            values={addValues}
            todayIso={todayIso}
            isOwner={isOwner}
            canChooseVisibility={canViewSecretLayer}
            curtainEnabled={curtainEnabled}
            pending={addPending}
            error={addError}
            submitLabel="Lưu món quà"
            onChange={setAddValues}
            onSubmit={handleAddSubmit}
            onCancel={() => {
              setAddOpen(false);
              setAddError(null);
            }}
          />
        </PaperCard>
      )}

      {deleteError && (
        <p
          role="alert"
          className="rounded-xl bg-[#C86D5B]/10 px-4 py-2.5 text-sm text-[#C86D5B]"
        >
          {deleteError}
        </p>
      )}

      {filteredGifts.length === 0 ? (
        <PaperCard className="py-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C86D5B]/10 text-[#C86D5B]">
            <Gift className="h-6 w-6" />
          </div>
          <p className="mt-3 font-serif-editorial text-base font-semibold text-[#2D2622]">
            Chưa có món quà nào trong mục này
          </p>
          <p className="mt-1 text-sm text-[#786B63]">
            Hãy lưu lại một gợi ý nhỏ hoặc kế hoạch quà tặng cho dịp sắp tới.
          </p>
        </PaperCard>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredGifts.map((gift) => {
            const isEditing = editingGiftId === gift.id;
            const isQuickGifting = quickGiftId === gift.id;
            const isConfirmingDelete = confirmDeleteId === gift.id;
            const canManage = isOwner || gift.createdBy === member.userId;
            const statusInfo = STATUS_META[gift.status];
            const hasSafeUrl =
              gift.referenceUrl !== null && isSafeHttpUrl(gift.referenceUrl);

            if (isEditing) {
              return (
                <PaperCard
                  key={gift.id}
                  className="border-[#C86D5B]/40 bg-[#FDFBF7] md:col-span-2"
                >
                  <GiftForm
                    idPrefix={`edit-gift-${gift.id}`}
                    heading={`Chỉnh sửa: ${gift.title}`}
                    values={editValues}
                    todayIso={todayIso}
                    isOwner={isOwner}
                    canChooseVisibility={canViewSecretLayer}
                    curtainEnabled={curtainEnabled}
                    pending={editPending}
                    error={editError}
                    submitLabel="Lưu thay đổi"
                    onChange={setEditValues}
                    onSubmit={(e) => handleEditSubmit(e, gift)}
                    onCancel={() => {
                      setEditingGiftId(null);
                      setEditError(null);
                    }}
                  />
                </PaperCard>
              );
            }

            return (
              <PaperCard key={gift.id} className="flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-serif-editorial text-lg font-semibold text-[#2D2622]">
                        {gift.title}
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusInfo.badgeClass}`}
                      >
                        {statusInfo.label}
                      </span>
                      <VisibilityBadge visibility={gift.visibility} />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#786B63]">
                    {gift.occasion && (
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="h-3.5 w-3.5 text-[#C49A45]" />
                        {gift.occasion}
                      </span>
                    )}
                    {gift.estimatedPrice !== null && (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#2D2622]">
                        <Tag className="h-3.5 w-3.5 text-[#C86D5B]" />
                        {formatVndPrice(gift.estimatedPrice)}
                      </span>
                    )}
                    {gift.plannedDate && gift.status !== "gifted" && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-[#786B63]" />
                        Dự kiến: {gift.plannedDate}
                      </span>
                    )}
                    {gift.status === "gifted" && gift.giftedAt && (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Đã tặng: {gift.giftedAt}
                      </span>
                    )}
                  </div>

                  {gift.description && (
                    <p className="text-sm leading-relaxed text-[#2D2622]">
                      {gift.description}
                    </p>
                  )}

                  {gift.status === "gifted" && gift.herReaction && (
                    <div className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/75 px-3.5 py-2.5 text-xs text-[#2D2622]">
                      <span className="font-semibold text-[#C86D5B]">
                        Cảm xúc của cô ấy:{" "}
                      </span>
                      {gift.herReaction}
                    </div>
                  )}

                  {hasSafeUrl && gift.referenceUrl && (
                    <div>
                      <a
                        href={gift.referenceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C86D5B] underline decoration-[#C86D5B]/40 underline-offset-2 hover:text-[#B35A49]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Xem link tham khảo
                      </a>
                    </div>
                  )}

                  {isQuickGifting && (
                    <form
                      onSubmit={(e) => handleQuickMarkGifted(e, gift)}
                      className="space-y-3 rounded-xl border border-[#C86D5B]/30 bg-[#FAF6F0] p-3.5"
                    >
                      <p className="text-xs font-semibold text-[#2D2622]">
                        Hoàn tất tặng quà
                      </p>
                      <div>
                        <label
                          htmlFor={`quick-gifted-at-${gift.id}`}
                          className="block text-xs font-medium text-[#786B63]"
                        >
                          Ngày đã tặng
                        </label>
                        <input
                          id={`quick-gifted-at-${gift.id}`}
                          type="date"
                          required
                          disabled={quickPending}
                          value={quickGiftedAt}
                          onChange={(e) => setQuickGiftedAt(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3 py-1.5 text-xs text-[#2D2622] focus:border-[#C86D5B] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`quick-reaction-${gift.id}`}
                          className="block text-xs font-medium text-[#786B63]"
                        >
                          Cảm xúc của cô ấy (tùy chọn)
                        </label>
                        <input
                          id={`quick-reaction-${gift.id}`}
                          type="text"
                          maxLength={500}
                          disabled={quickPending}
                          value={quickHerReaction}
                          onChange={(e) => setQuickHerReaction(e.target.value)}
                          placeholder="Cô ấy cười rạng rỡ và rất bất ngờ..."
                          className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3 py-1.5 text-xs text-[#2D2622] placeholder:text-[#786B63]/60 focus:border-[#C86D5B] focus:outline-none"
                        />
                      </div>

                      {quickError && (
                        <p
                          role="alert"
                          className="rounded-lg bg-[#C86D5B]/10 px-2.5 py-1.5 text-xs text-[#C86D5B]"
                        >
                          {quickError}
                        </p>
                      )}

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={quickPending}
                          onClick={() => setQuickGiftId(null)}
                          className="rounded-lg border border-[#EAE0D5] bg-white px-3 py-1.5 text-xs font-medium text-[#786B63] hover:text-[#2D2622] disabled:opacity-60"
                        >
                          Hủy
                        </button>
                        <button
                          type="submit"
                          disabled={quickPending}
                          className="rounded-lg bg-[#C86D5B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#B35A49] disabled:opacity-60"
                        >
                          {quickPending ? "Đang cập nhật..." : "Xác nhận đã tặng"}
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {canManage && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAE0D5] pt-3">
                    <div>
                      {gift.status !== "gifted" && !isQuickGifting && (
                        <button
                          type="button"
                          onClick={() => openQuickGift(gift)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#C86D5B]/10 px-3 py-1.5 text-xs font-semibold text-[#C86D5B] transition hover:bg-[#C86D5B] hover:text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Đánh dấu đã tặng
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {isConfirmingDelete ? (
                        <>
                          <button
                            type="button"
                            disabled={deletingId === gift.id}
                            onClick={() => handleDeleteGift(gift.id)}
                            className="rounded-lg bg-[#C86D5B] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#B35A49] disabled:opacity-60"
                          >
                            {deletingId === gift.id
                              ? "Đang xóa..."
                              : "Xác nhận xóa"}
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === gift.id}
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-[#EAE0D5] bg-white px-2.5 py-1 text-xs font-medium text-[#786B63] hover:text-[#2D2622]"
                          >
                            Hủy
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditForm(gift)}
                            aria-label={`Chỉnh sửa ${gift.title}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#EAE0D5] bg-white px-2.5 py-1 text-xs font-medium text-[#786B63] hover:border-[#C86D5B] hover:text-[#2D2622]"
                          >
                            <Pencil className="h-3 w-3" />
                            Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(gift.id);
                              setQuickGiftId(null);
                              setDeleteError(null);
                            }}
                            aria-label={`Xóa ${gift.title}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#EAE0D5] bg-white px-2.5 py-1 text-xs font-medium text-[#786B63] hover:border-[#C86D5B] hover:text-[#C86D5B]"
                          >
                            <Trash2 className="h-3 w-3" />
                            Xóa
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </PaperCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
