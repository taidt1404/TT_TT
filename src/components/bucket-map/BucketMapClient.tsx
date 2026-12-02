"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  Compass,
  EyeOff,
  ListTodo,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { MemoriesMap } from "@/components/bucket-map/MemoriesMap";
import { PaperCard } from "@/components/ui/PaperCard";
import { VisibilityBadge } from "@/components/ui/VisibilityBadge";
import { usePrivacyCurtain } from "@/modules/auth/context";
import { filterByPrivacyCurtain } from "@/modules/auth/privacy";
import type { PrivacyVisibility } from "@/modules/auth/types";
import {
  createBucketItemAction,
  deleteBucketItemAction,
  updateBucketItemAction,
} from "@/modules/bucket-map/actions";
import type {
  BucketCategory,
  BucketItem,
  BucketStatus,
  MemoryMapPin,
} from "@/modules/bucket-map/types";
import { getTodayIsoVietnam } from "@/modules/journey/counters";
import type { MemoryWithMedia } from "@/modules/memories/types";

type ActiveTab = "bucket" | "map";
type CategoryFilter = "all" | BucketCategory;
type StatusFilter = "all" | BucketStatus;

interface BucketFormValues {
  title: string;
  category: BucketCategory;
  targetDate: string;
  description: string;
  status: BucketStatus;
  completedAt: string;
  completedMemoryId: string;
  visibility: PrivacyVisibility;
}

const CATEGORY_META: Record<
  BucketCategory,
  { label: string; badgeClass: string }
> = {
  travel: {
    label: "Du lịch",
    badgeClass: "bg-[#C86D5B]/12 text-[#C86D5B]",
  },
  food: {
    label: "Ẩm thực",
    badgeClass: "bg-[#C49A45]/12 text-[#8F6B21]",
  },
  experience: {
    label: "Trải nghiệm",
    badgeClass: "bg-[#EAE0D5]/70 text-[#2D2622]",
  },
  before_wedding: {
    label: "Trước ngày cưới",
    badgeClass: "bg-[#C86D5B]/18 text-[#9E4938]",
  },
  other: {
    label: "Khác",
    badgeClass: "bg-[#786B63]/12 text-[#786B63]",
  },
};

const CATEGORY_OPTIONS: ReadonlyArray<{
  value: BucketCategory;
  label: string;
}> = [
  { value: "travel", label: CATEGORY_META.travel.label },
  { value: "food", label: CATEGORY_META.food.label },
  { value: "experience", label: CATEGORY_META.experience.label },
  { value: "before_wedding", label: CATEGORY_META.before_wedding.label },
  { value: "other", label: CATEGORY_META.other.label },
];

const CATEGORY_FILTER_OPTIONS: ReadonlyArray<{
  value: CategoryFilter;
  label: string;
}> = [{ value: "all", label: "Tất cả" }, ...CATEGORY_OPTIONS];

const STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: StatusFilter;
  label: string;
}> = [
  { value: "all", label: "Tất cả" },
  { value: "pending", label: "Chưa hoàn thành" },
  { value: "completed", label: "Đã hoàn thành" },
];

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

function formatDateLabel(value: string): string {
  const trimmed = value.trim();
  if (DATE_ONLY_RE.test(trimmed)) {
    const [y, m, d] = trimmed.split("-");
    return `${d}/${m}/${y}`;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return trimmed;
  const iso = getTodayIsoVietnam(parsed);
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function buildEmptyFormValues(
  defaultVisibility: PrivacyVisibility
): BucketFormValues {
  return {
    title: "",
    category: "experience",
    targetDate: "",
    description: "",
    status: "pending",
    completedAt: "",
    completedMemoryId: "",
    visibility: defaultVisibility,
  };
}

function toFormValues(item: BucketItem): BucketFormValues {
  return {
    title: item.title,
    category: item.category,
    targetDate: item.targetDate ?? "",
    description: item.description ?? "",
    status: item.status,
    completedAt: item.completedAt ?? "",
    completedMemoryId: item.completedMemoryId ?? "",
    visibility: item.visibility,
  };
}

function buildActionPayload(
  values: BucketFormValues,
  effectiveVisibility: PrivacyVisibility
) {
  const isCompleted = values.status === "completed";
  return {
    title: values.title.trim(),
    category: values.category,
    description: values.description.trim() || null,
    targetDate: values.targetDate.trim() || null,
    status: values.status,
    completedAt: isCompleted ? values.completedAt.trim() || null : null,
    completedMemoryId: isCompleted
      ? values.completedMemoryId.trim() || null
      : null,
    visibility: effectiveVisibility,
  };
}

function BucketItemForm({
  idPrefix,
  heading,
  values,
  todayIso,
  memories,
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
  values: BucketFormValues;
  todayIso: string;
  memories: MemoryWithMedia[];
  isOwner: boolean;
  canChooseVisibility: boolean;
  curtainEnabled: boolean;
  pending: boolean;
  error: string | null;
  submitLabel: string;
  onChange: (next: BucketFormValues) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <h2 className="font-serif-editorial text-lg font-semibold text-[#2D2622]">
        {heading}
      </h2>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor={`${idPrefix}-title`}
            className="block text-xs font-medium text-[#786B63]"
          >
            Tên dự định
          </label>
          <input
            id={`${idPrefix}-title`}
            type="text"
            required
            disabled={pending}
            value={values.title}
            onChange={(e) => onChange({ ...values, title: e.target.value })}
            placeholder="Vd: Ngắm bình minh ở Đà Lạt, Nấu một bữa tối bên nhau..."
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] placeholder:text-[#786B63]/60 focus:border-[#C86D5B] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-category`}
            className="block text-xs font-medium text-[#786B63]"
          >
            Danh mục
          </label>
          <select
            id={`${idPrefix}-category`}
            disabled={pending}
            value={values.category}
            onChange={(e) =>
              onChange({
                ...values,
                category: e.target.value as BucketCategory,
              })
            }
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] focus:border-[#C86D5B] focus:outline-none"
          >
            {CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-target-date`}
            className="block text-xs font-medium text-[#786B63]"
          >
            Ngày dự kiến
          </label>
          <input
            id={`${idPrefix}-target-date`}
            type="date"
            disabled={pending}
            value={values.targetDate}
            onChange={(e) =>
              onChange({ ...values, targetDate: e.target.value })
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
            onChange={(e) => {
              const nextStatus = e.target.value as BucketStatus;
              onChange({
                ...values,
                status: nextStatus,
                completedAt:
                  nextStatus === "completed" && !values.completedAt
                    ? todayIso
                    : values.completedAt,
              });
            }}
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] focus:border-[#C86D5B] focus:outline-none"
          >
            <option value="pending">Chưa hoàn thành</option>
            <option value="completed">Đã hoàn thành</option>
          </select>
        </div>

        {canChooseVisibility ? (
          <div>
            <span className="block text-xs font-medium text-[#786B63]">
              Quyền hiển thị
            </span>
            <div className="mt-1 flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#EAE0D5] bg-white px-3 py-2 text-xs font-medium text-[#2D2622]">
                <input
                  type="radio"
                  name={`${idPrefix}-visibility`}
                  value="shared"
                  disabled={pending}
                  checked={values.visibility === "shared"}
                  onChange={() => onChange({ ...values, visibility: "shared" })}
                  className="accent-[#C86D5B]"
                />
                Chung hai đứa
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#5C5470]/30 bg-[#5C5470]/5 px-3 py-2 text-xs font-medium text-[#5C5470]">
                <input
                  type="radio"
                  name={`${idPrefix}-visibility`}
                  value="owner_only"
                  disabled={pending}
                  checked={values.visibility === "owner_only"}
                  onChange={() =>
                    onChange({ ...values, visibility: "owner_only" })
                  }
                  className="accent-[#5C5470]"
                />
                Chỉ mình anh xem
              </label>
            </div>
          </div>
        ) : (
          <div className="flex items-end">
            <p className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/80 px-3 py-2 text-xs text-[#786B63]">
              {isOwner && curtainEnabled
                ? "Rèm riêng tư đang bật — dự định mới sẽ ở chế độ chia sẻ chung."
                : "Dự định chia sẻ chung trong không gian của hai đứa."}
            </p>
          </div>
        )}

        {values.status === "completed" && (
          <>
            <div>
              <label
                htmlFor={`${idPrefix}-completed-at`}
                className="block text-xs font-medium text-[#786B63]"
              >
                Ngày hoàn thành
              </label>
              <input
                id={`${idPrefix}-completed-at`}
                type="date"
                disabled={pending}
                value={values.completedAt}
                onChange={(e) =>
                  onChange({ ...values, completedAt: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] focus:border-[#C86D5B] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-completed-memory`}
                className="block text-xs font-medium text-[#786B63]"
              >
                Kỷ niệm liên kết
              </label>
              <select
                id={`${idPrefix}-completed-memory`}
                disabled={pending}
                value={values.completedMemoryId}
                onChange={(e) =>
                  onChange({ ...values, completedMemoryId: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] focus:border-[#C86D5B] focus:outline-none"
              >
                <option value="">-- Không liên kết kỷ niệm --</option>
                {memories.map((memory) => (
                  <option key={memory.id} value={memory.id}>
                    {memory.title} ({formatDateLabel(memory.happenedAt)})
                  </option>
                ))}
              </select>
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
            rows={3}
            maxLength={500}
            disabled={pending}
            value={values.description}
            onChange={(e) =>
              onChange({ ...values, description: e.target.value })
            }
            placeholder="Chi tiết nhỏ, địa điểm mơ ước hoặc điều cần chuẩn bị..."
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] placeholder:text-[#786B63]/60 focus:border-[#C86D5B] focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-[#C86D5B]/10 px-3.5 py-2 text-xs text-[#C86D5B]"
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

/**
 * Interactive client view for Bucket List & Bản đồ Kỷ niệm (`/bucket-map`).
 */
export function BucketMapClient({
  items,
  memories,
  todayIso,
}: {
  items: BucketItem[];
  memories: MemoryWithMedia[];
  todayIso: string;
}) {
  const router = useRouter();
  const { member, curtainEnabled } = usePrivacyCurtain();
  const isOwner = member.role === "owner";
  const canChooseVisibility = isOwner && !curtainEnabled;

  const [activeTab, setActiveTab] = useState<ActiveTab>("bucket");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  // Add form state
  const [addOpen, setAddOpen] = useState(false);
  const [addValues, setAddValues] = useState<BucketFormValues>(() =>
    buildEmptyFormValues("shared")
  );
  const [addPending, setAddPending] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Edit form state
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<BucketFormValues>(() =>
    buildEmptyFormValues("shared")
  );
  const [editPending, setEditPending] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Quick complete state
  const [quickCompleteId, setQuickCompleteId] = useState<string | null>(null);
  const [quickCompletedAt, setQuickCompletedAt] = useState(todayIso);
  const [quickCompletedMemoryId, setQuickCompletedMemoryId] = useState("");
  const [quickPending, setQuickPending] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);

  // Delete confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const visibleItems = useMemo(
    () => filterByPrivacyCurtain(items, member.role, curtainEnabled),
    [items, member.role, curtainEnabled]
  );

  const visibleMemories = useMemo(
    () => filterByPrivacyCurtain(memories, member.role, curtainEnabled),
    [memories, member.role, curtainEnabled]
  );

  const visibleMemoryById = useMemo(
    () => new Map(visibleMemories.map((memory) => [memory.id, memory])),
    [visibleMemories]
  );

  const mapPins = useMemo<MemoryMapPin[]>(() => {
    return visibleMemories
      .filter(
        (
          memory
        ): memory is MemoryWithMedia & {
          latitude: number;
          longitude: number;
        } => memory.latitude !== null && memory.longitude !== null
      )
      .map((memory) => {
        const coverMedia = memory.media.find(
          (media) => media.mediaType === "image" && Boolean(media.signedUrl)
        );
        return {
          id: memory.id,
          title: memory.title,
          locationName: memory.locationName,
          latitude: memory.latitude,
          longitude: memory.longitude,
          happenedAt: memory.happenedAt,
          visibility: memory.visibility,
          coverSignedUrl: coverMedia?.signedUrl ?? null,
        };
      });
  }, [visibleMemories]);

  const filteredItems = useMemo(() => {
    return visibleItems.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }
      if (statusFilter !== "all" && item.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [visibleItems, categoryFilter, statusFilter]);

  const completedCount = useMemo(
    () => visibleItems.filter((item) => item.status === "completed").length,
    [visibleItems]
  );

  function openAddForm() {
    setActiveTab("bucket");
    setEditingItemId(null);
    setQuickCompleteId(null);
    setConfirmDeleteId(null);
    setAddValues(buildEmptyFormValues("shared"));
    setAddError(null);
    setAddOpen(true);
  }

  function openEditForm(item: BucketItem) {
    setAddOpen(false);
    setQuickCompleteId(null);
    setConfirmDeleteId(null);
    setEditingItemId(item.id);
    setEditValues(toFormValues(item));
    setEditError(null);
  }

  function openQuickComplete(item: BucketItem) {
    setAddOpen(false);
    setEditingItemId(null);
    setConfirmDeleteId(null);
    setQuickCompleteId(item.id);
    setQuickCompletedAt(item.completedAt ?? todayIso);
    setQuickCompletedMemoryId(
      item.completedMemoryId && visibleMemoryById.has(item.completedMemoryId)
        ? item.completedMemoryId
        : ""
    );
    setQuickError(null);
  }

  function validateForm(values: BucketFormValues): string | null {
    if (!values.title.trim()) {
      return "Vui lòng nhập tên dự định.";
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

    const effectiveVisibility: PrivacyVisibility = canChooseVisibility
      ? addValues.visibility
      : "shared";

    setAddError(null);
    setAddPending(true);
    try {
      const res = await createBucketItemAction(
        buildActionPayload(addValues, effectiveVisibility)
      );
      if (res.error) {
        setAddError(res.error);
        return;
      }
      setAddOpen(false);
      setAddValues(buildEmptyFormValues("shared"));
      router.refresh();
    } catch {
      setAddError("Không thể lưu dự định lúc này. Vui lòng thử lại.");
    } finally {
      setAddPending(false);
    }
  }

  async function handleEditSubmit(e: React.FormEvent, item: BucketItem) {
    e.preventDefault();
    const validationError = validateForm(editValues);
    if (validationError) {
      setEditError(validationError);
      return;
    }

    const effectiveVisibility: PrivacyVisibility = !isOwner
      ? "shared"
      : canChooseVisibility
        ? editValues.visibility
        : item.visibility;

    setEditError(null);
    setEditPending(true);
    try {
      const res = await updateBucketItemAction(
        item.id,
        buildActionPayload(editValues, effectiveVisibility)
      );
      if (res.error) {
        setEditError(res.error);
        return;
      }
      setEditingItemId(null);
      router.refresh();
    } catch {
      setEditError("Không thể cập nhật dự định lúc này. Vui lòng thử lại.");
    } finally {
      setEditPending(false);
    }
  }

  async function handleQuickCompleteSubmit(
    e: React.FormEvent,
    item: BucketItem
  ) {
    e.preventDefault();
    setQuickError(null);
    setQuickPending(true);
    try {
      const res = await updateBucketItemAction(item.id, {
        title: item.title,
        category: item.category,
        description: item.description,
        targetDate: item.targetDate,
        status: "completed",
        completedAt: quickCompletedAt.trim() || todayIso,
        completedMemoryId: quickCompletedMemoryId.trim() || null,
        visibility: item.visibility,
      });
      if (res.error) {
        setQuickError(res.error);
        return;
      }
      setQuickCompleteId(null);
      router.refresh();
    } catch {
      setQuickError(
        "Không thể đánh dấu hoàn thành lúc này. Vui lòng thử lại."
      );
    } finally {
      setQuickPending(false);
    }
  }

  async function handleDeleteItem(id: string) {
    setDeleteError(null);
    setDeletingId(id);
    try {
      const res = await deleteBucketItemAction(id);
      if (res.error) {
        setDeleteError(res.error);
        return;
      }
      setConfirmDeleteId(null);
      router.refresh();
    } catch {
      setDeleteError("Không thể xóa dự định lúc này. Vui lòng thử lại.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif-editorial text-2xl font-semibold text-[#2D2622] md:text-3xl">
            Bucket List &amp; Bản đồ Kỷ niệm
          </h1>
          <p className="mt-1 text-sm text-[#786B63]">
            Những ước hẹn muốn cùng nhau thực hiện và bản đồ các nơi hai đứa đã đi qua.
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
            Thêm dự định
          </button>
        </div>
      </div>

      {/* Main Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Chế độ xem Dự định và Bản đồ"
          className="inline-flex flex-wrap rounded-2xl border border-[#EAE0D5] bg-[#FDFBF7] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "bucket"}
            onClick={() => setActiveTab("bucket")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition ${
              activeTab === "bucket"
                ? "bg-[#C86D5B] text-white shadow-xs"
                : "text-[#786B63] hover:text-[#2D2622]"
            }`}
          >
            <ListTodo className="h-4 w-4" />
            Bucket List
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "map"}
            onClick={() => setActiveTab("map")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition ${
              activeTab === "map"
                ? "bg-[#C86D5B] text-white shadow-xs"
                : "text-[#786B63] hover:text-[#2D2622]"
            }`}
          >
            <Compass className="h-4 w-4" />
            {`Bản đồ Kỷ niệm (${mapPins.length} địa điểm)`}
          </button>
        </div>

        <p className="text-xs font-medium text-[#786B63]">
          Đã hoàn thành{" "}
          <span className="font-semibold text-[#2D2622]">
            {completedCount}/{visibleItems.length}
          </span>{" "}
          dự định
        </p>
      </div>

      {activeTab === "map" ? (
        <PaperCard className="bg-[#FDFBF7]">
          <MemoriesMap pins={mapPins} />
        </PaperCard>
      ) : (
        <>
          {/* Category & Status Filters */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="group"
              aria-label="Lọc theo danh mục"
              className="flex flex-wrap gap-1.5"
            >
              {CATEGORY_FILTER_OPTIONS.map((opt) => {
                const active = categoryFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategoryFilter(opt.value)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? "bg-[#C86D5B] text-white"
                        : "border border-[#EAE0D5] bg-white text-[#786B63] hover:border-[#C86D5B] hover:text-[#2D2622]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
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
              <BucketItemForm
                idPrefix="add-bucket"
                heading="Thêm dự định mới"
                values={addValues}
                todayIso={todayIso}
                memories={visibleMemories}
                isOwner={isOwner}
                canChooseVisibility={canChooseVisibility}
                curtainEnabled={curtainEnabled}
                pending={addPending}
                error={addError}
                submitLabel="Lưu dự định"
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

          {filteredItems.length === 0 ? (
            <PaperCard className="py-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C86D5B]/10 text-[#C86D5B]">
                <Sparkles className="h-6 w-6" />
              </div>
              <p className="mt-3 font-serif-editorial text-base font-semibold text-[#2D2622]">
                Chưa có dự định nào trong mục này
              </p>
              <p className="mt-1 text-sm text-[#786B63]">
                Hãy thêm một chuyến đi, món ngon hoặc trải nghiệm hai đứa muốn cùng làm.
              </p>
            </PaperCard>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredItems.map((item) => {
                const isEditing = editingItemId === item.id;
                const isQuickCompleting = quickCompleteId === item.id;
                const isConfirmingDelete = confirmDeleteId === item.id;
                const categoryMeta = CATEGORY_META[item.category];
                const canEdit = isOwner || item.visibility === "shared";
                const canDelete = isOwner || item.createdBy === member.userId;
                const linkedMemory = item.completedMemoryId
                  ? visibleMemoryById.get(item.completedMemoryId) ?? null
                  : null;

                if (isEditing && canEdit) {
                  return (
                    <PaperCard
                      key={item.id}
                      className="border-[#C86D5B]/40 bg-[#FDFBF7] md:col-span-2"
                    >
                      <BucketItemForm
                        idPrefix={`edit-bucket-${item.id}`}
                        heading={`Chỉnh sửa: ${item.title}`}
                        values={editValues}
                        todayIso={todayIso}
                        memories={visibleMemories}
                        isOwner={isOwner}
                        canChooseVisibility={canChooseVisibility}
                        curtainEnabled={curtainEnabled}
                        pending={editPending}
                        error={editError}
                        submitLabel="Lưu thay đổi"
                        onChange={setEditValues}
                        onSubmit={(e) => handleEditSubmit(e, item)}
                        onCancel={() => {
                          setEditingItemId(null);
                          setEditError(null);
                        }}
                      />
                    </PaperCard>
                  );
                }

                return (
                  <PaperCard
                    key={item.id}
                    className={`flex flex-col justify-between gap-4 ${
                      item.status === "completed"
                        ? "border-emerald-200/80 bg-[#FDFBF7]"
                        : ""
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1 space-y-1">
                          <h3 className="font-serif-editorial text-lg font-semibold text-[#2D2622]">
                            {item.title}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${categoryMeta.badgeClass}`}
                            >
                              {categoryMeta.label}
                            </span>

                            {item.status === "completed" ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                <CheckCircle2 className="h-3 w-3" />
                                Đã hoàn thành
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full bg-[#C49A45]/12 px-2.5 py-0.5 text-xs font-medium text-[#8F6B21]">
                                Chưa hoàn thành
                              </span>
                            )}

                            <VisibilityBadge visibility={item.visibility} />
                          </div>
                        </div>
                      </div>

                      {item.description && (
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#2D2622]/90">
                          {item.description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#786B63]">
                        {item.targetDate && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-[#C86D5B]" />
                            Dự kiến: {formatDateLabel(item.targetDate)}
                          </span>
                        )}
                        {item.status === "completed" && item.completedAt && (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Hoàn thành: {formatDateLabel(item.completedAt)}
                          </span>
                        )}
                      </div>

                      {item.status === "completed" &&
                        item.completedMemoryId &&
                        linkedMemory && (
                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <Link
                              href={`/memories/${item.completedMemoryId}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#EAE0D5] bg-[#FAF6F0] px-3 py-1.5 text-xs font-medium text-[#C86D5B] transition hover:border-[#C86D5B] hover:bg-[#C86D5B]/8"
                            >
                              <MapPin className="h-3.5 w-3.5" />
                              Xem kỷ niệm liên kết
                            </Link>
                            <span className="text-xs text-[#786B63]">
                              {linkedMemory.title}
                            </span>
                          </div>
                        )}

                      {isQuickCompleting && canEdit && (
                        <form
                          onSubmit={(e) => handleQuickCompleteSubmit(e, item)}
                          className="space-y-3 rounded-xl border border-[#C86D5B]/30 bg-[#FAF6F0] p-3.5"
                        >
                          <p className="text-xs font-semibold text-[#2D2622]">
                            Ghi nhận hoàn thành dự định
                          </p>
                          <div className="grid gap-2.5 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor={`quick-complete-date-${item.id}`}
                                className="block text-xs font-medium text-[#786B63]"
                              >
                                Ngày hoàn thành
                              </label>
                              <input
                                id={`quick-complete-date-${item.id}`}
                                type="date"
                                disabled={quickPending}
                                value={quickCompletedAt}
                                onChange={(e) =>
                                  setQuickCompletedAt(e.target.value)
                                }
                                className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3 py-1.5 text-xs text-[#2D2622] focus:border-[#C86D5B] focus:outline-none"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={`quick-complete-memory-${item.id}`}
                                className="block text-xs font-medium text-[#786B63]"
                              >
                                Kỷ niệm liên kết
                              </label>
                              <select
                                id={`quick-complete-memory-${item.id}`}
                                disabled={quickPending}
                                value={quickCompletedMemoryId}
                                onChange={(e) =>
                                  setQuickCompletedMemoryId(e.target.value)
                                }
                                className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3 py-1.5 text-xs text-[#2D2622] focus:border-[#C86D5B] focus:outline-none"
                              >
                                <option value="">
                                  -- Không liên kết kỷ niệm --
                                </option>
                                {visibleMemories.map((memory) => (
                                  <option key={memory.id} value={memory.id}>
                                    {memory.title} (
                                    {formatDateLabel(memory.happenedAt)})
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {quickError && (
                            <p
                              role="alert"
                              className="rounded-lg bg-[#C86D5B]/10 px-3 py-1.5 text-xs text-[#C86D5B]"
                            >
                              {quickError}
                            </p>
                          )}

                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              disabled={quickPending}
                              onClick={() => {
                                setQuickCompleteId(null);
                                setQuickError(null);
                              }}
                              className="rounded-lg border border-[#EAE0D5] bg-white px-3 py-1.5 text-xs font-medium text-[#786B63] hover:text-[#2D2622] disabled:opacity-60"
                            >
                              Hủy
                            </button>
                            <button
                              type="submit"
                              disabled={quickPending}
                              className="rounded-lg bg-[#C86D5B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#B35A49] disabled:opacity-60"
                            >
                              {quickPending
                                ? "Đang lưu..."
                                : "Xác nhận hoàn thành"}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>

                    {(canEdit || canDelete) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAE0D5] pt-3">
                        <div>
                          {canEdit &&
                            item.status === "pending" &&
                            !isQuickCompleting && (
                              <button
                                type="button"
                                onClick={() => openQuickComplete(item)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#C86D5B]/12 px-2.5 py-1 text-xs font-semibold text-[#C86D5B] transition hover:bg-[#C86D5B]/20"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Đánh dấu hoàn thành
                              </button>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {isConfirmingDelete && canDelete ? (
                            <>
                              <button
                                type="button"
                                disabled={deletingId === item.id}
                                onClick={() => handleDeleteItem(item.id)}
                                className="rounded-lg bg-[#C86D5B] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#B35A49] disabled:opacity-60"
                              >
                                {deletingId === item.id
                                  ? "Đang xóa..."
                                  : "Xác nhận xóa"}
                              </button>
                              <button
                                type="button"
                                disabled={deletingId === item.id}
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-[#EAE0D5] bg-white px-2.5 py-1 text-xs font-medium text-[#786B63] hover:text-[#2D2622]"
                              >
                                Hủy
                              </button>
                            </>
                          ) : (
                            <>
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => openEditForm(item)}
                                  aria-label={`Chỉnh sửa ${item.title}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#EAE0D5] bg-white px-2.5 py-1 text-xs font-medium text-[#786B63] hover:border-[#C86D5B] hover:text-[#2D2622]"
                                >
                                  <Pencil className="h-3 w-3" />
                                  Sửa
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfirmDeleteId(item.id);
                                    setDeleteError(null);
                                  }}
                                  aria-label={`Xóa ${item.title}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#EAE0D5] bg-white px-2.5 py-1 text-xs font-medium text-[#786B63] hover:border-[#C86D5B] hover:text-[#C86D5B]"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  Xóa
                                </button>
                              )}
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
        </>
      )}
    </div>
  );
}
