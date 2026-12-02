"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CalendarClock,
  Clock,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MailOpen,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { PaperCard } from "@/components/ui/PaperCard";
import { VisibilityBadge } from "@/components/ui/VisibilityBadge";
import { usePrivacyCurtain } from "@/modules/auth/context";
import { filterByPrivacyCurtain } from "@/modules/auth/privacy";
import type { PrivacyVisibility } from "@/modules/auth/types";
import { getTodayIsoVietnam } from "@/modules/journey/counters";
import type { Chapter } from "@/modules/journey/types";
import {
  createLetterAction,
  deleteLetterAction,
  updateLetterAction,
} from "@/modules/letters/actions";
import type { LetterItem, LetterType } from "@/modules/letters/types";

type LetterTab = "all" | "time_capsule" | "secret";

interface LetterFormValues {
  title: string;
  letterType: LetterType;
  unlockAt: string;
  unlockChapterId: string;
  body: string;
  visibility: PrivacyVisibility;
}

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;
const DATETIME_LOCAL_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const DATETIME_SEC_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/;

function getVietnamDateParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const lookup = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = lookup.hour === "24" ? "00" : (lookup.hour ?? "00");
  return {
    year: lookup.year ?? "0000",
    month: lookup.month ?? "00",
    day: lookup.day ?? "00",
    hour,
    minute: lookup.minute ?? "00",
  };
}

function formatVietnamDate(iso: string): string {
  const trimmed = iso.trim();
  if (DATE_ONLY_RE.test(trimmed)) {
    const [y, m, d] = trimmed.split("-");
    return `${d}/${m}/${y}`;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return trimmed;
  const { day, month, year } = getVietnamDateParts(parsed);
  return `${day}/${month}/${year}`;
}

function formatVietnamDateTime(iso: string): string {
  const trimmed = iso.trim();
  if (DATE_ONLY_RE.test(trimmed)) {
    return formatVietnamDate(trimmed);
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return trimmed;
  const { day, month, year, hour, minute } = getVietnamDateParts(parsed);
  return `${hour}:${minute} · ${day}/${month}/${year}`;
}

function toVietnamDatetimeLocal(iso: string | null): string {
  if (!iso) return "";
  const trimmed = iso.trim();
  if (!trimmed) return "";
  if (DATE_ONLY_RE.test(trimmed)) {
    return `${trimmed}T09:00`;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return "";
  const { year, month, day, hour, minute } = getVietnamDateParts(parsed);
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

function toVietnamIsoSubmit(datetimeLocal: string): string | null {
  const trimmed = datetimeLocal.trim();
  if (!trimmed) return null;
  if (DATETIME_LOCAL_RE.test(trimmed)) {
    return `${trimmed}:00+07:00`;
  }
  if (DATETIME_SEC_RE.test(trimmed)) {
    return `${trimmed}+07:00`;
  }
  return trimmed;
}

function diffDaysSigned(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split("-").map(Number);
  const [ty, tm, td] = toIso.split("-").map(Number);
  const a = Date.UTC(fy, fm - 1, fd);
  const b = Date.UTC(ty, tm - 1, td);
  return Math.round((b - a) / 86_400_000);
}

function getUnlockCountdownLabel(unlockAt: string, todayIso: string): string {
  const trimmed = unlockAt.trim();
  let unlockDateIso: string;
  if (DATE_ONLY_RE.test(trimmed)) {
    unlockDateIso = trimmed;
  } else {
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return "Sắp mở khóa";
    unlockDateIso = getTodayIsoVietnam(parsed);
  }

  const daysUntil = diffDaysSigned(todayIso, unlockDateIso);
  if (daysUntil > 0) return `Mở khóa sau ${daysUntil} ngày`;
  if (daysUntil === 0) return "Mở khóa hôm nay";
  return "Sắp mở khóa";
}

function buildEmptyFormValues(
  defaultVisibility: PrivacyVisibility
): LetterFormValues {
  return {
    title: "",
    letterType: "reflection",
    unlockAt: "",
    unlockChapterId: "",
    body: "",
    visibility: defaultVisibility,
  };
}

function toFormValues(letter: LetterItem): LetterFormValues {
  return {
    title: letter.title,
    letterType: letter.letterType,
    unlockAt: toVietnamDatetimeLocal(letter.unlockAt),
    unlockChapterId: letter.unlockChapterId ?? "",
    body: letter.body ?? "",
    visibility: letter.visibility,
  };
}

function buildActionPayload(
  values: LetterFormValues,
  effectiveVisibility: PrivacyVisibility
) {
  const isTimeCapsule = values.letterType === "time_capsule";
  return {
    title: values.title.trim(),
    body: values.body.trim(),
    letterType: values.letterType,
    unlockAt: isTimeCapsule ? toVietnamIsoSubmit(values.unlockAt) : null,
    unlockChapterId:
      isTimeCapsule && values.unlockChapterId.trim()
        ? values.unlockChapterId.trim()
        : null,
    visibility: effectiveVisibility,
  };
}

function validateLetterForm(values: LetterFormValues): string | null {
  if (!values.title.trim()) {
    return "Vui lòng nhập tiêu đề thư.";
  }
  if (!values.body.trim()) {
    return "Vui lòng viết nội dung thư.";
  }
  if (
    values.letterType === "time_capsule" &&
    !values.unlockAt.trim() &&
    !values.unlockChapterId.trim()
  ) {
    return "Thư hẹn giờ cần chọn ngày mở hoặc Chương mở khóa.";
  }
  return null;
}

function LetterForm({
  idPrefix,
  heading,
  values,
  chapters,
  isOwner,
  canChooseVisibility,
  curtainEnabled,
  pending,
  error,
  submitLabel,
  onChange,
  onLetterTypeChange,
  onVisibilityChange,
  onSubmit,
  onCancel,
}: {
  idPrefix: string;
  heading: string;
  values: LetterFormValues;
  chapters: Chapter[];
  isOwner: boolean;
  canChooseVisibility: boolean;
  curtainEnabled: boolean;
  pending: boolean;
  error: string | null;
  submitLabel: string;
  onChange: (next: LetterFormValues) => void;
  onLetterTypeChange: (nextType: LetterType) => void;
  onVisibilityChange: (nextVisibility: PrivacyVisibility) => void;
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
            Tiêu đề thư
          </label>
          <input
            id={`${idPrefix}-title`}
            type="text"
            required
            disabled={pending}
            value={values.title}
            onChange={(e) => onChange({ ...values, title: e.target.value })}
            placeholder="Vd: Gửi em của một năm sau, Tâm sự một ngày mưa..."
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] placeholder:text-[#786B63]/60 focus:border-[#C86D5B] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-letter-type`}
            className="block text-xs font-medium text-[#786B63]"
          >
            Loại thư
          </label>
          <select
            id={`${idPrefix}-letter-type`}
            disabled={pending}
            value={values.letterType}
            onChange={(e) =>
              onLetterTypeChange(e.target.value as LetterType)
            }
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] focus:border-[#C86D5B] focus:outline-none"
          >
            <option value="reflection">Tâm sự</option>
            <option value="time_capsule">Hộp thư Tương lai</option>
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
                  onChange={() => onVisibilityChange("shared")}
                  className="accent-[#C86D5B]"
                />
                Chia sẻ cùng em
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#5C5470]/30 bg-[#5C5470]/5 px-3 py-2 text-xs font-medium text-[#5C5470]">
                <input
                  type="radio"
                  name={`${idPrefix}-visibility`}
                  value="owner_only"
                  disabled={pending}
                  checked={values.visibility === "owner_only"}
                  onChange={() => onVisibilityChange("owner_only")}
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
                ? "Rèm riêng tư đang bật — thư mới sẽ ở chế độ chia sẻ chung."
                : "Thư chia sẻ chung trong không gian của hai đứa."}
            </p>
          </div>
        )}

        {values.letterType === "time_capsule" && (
          <>
            <div>
              <label
                htmlFor={`${idPrefix}-unlock-at`}
                className="block text-xs font-medium text-[#786B63]"
              >
                Thời điểm mở khóa (giờ Việt Nam)
              </label>
              <input
                id={`${idPrefix}-unlock-at`}
                type="datetime-local"
                disabled={pending}
                value={values.unlockAt}
                onChange={(e) =>
                  onChange({ ...values, unlockAt: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] focus:border-[#C86D5B] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor={`${idPrefix}-unlock-chapter`}
                className="block text-xs font-medium text-[#786B63]"
              >
                Hoặc mở khóa ở Chương
              </label>
              <select
                id={`${idPrefix}-unlock-chapter`}
                disabled={pending}
                value={values.unlockChapterId}
                onChange={(e) =>
                  onChange({ ...values, unlockChapterId: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] focus:border-[#C86D5B] focus:outline-none"
              >
                <option value="">-- Không chọn chương --</option>
                {chapters.map((chapter) => (
                  <option key={chapter.id} value={chapter.id}>
                    {chapter.title}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        <div className="sm:col-span-2">
          <label
            htmlFor={`${idPrefix}-body`}
            className="block text-xs font-medium text-[#786B63]"
          >
            Nội dung bức thư
          </label>
          <textarea
            id={`${idPrefix}-body`}
            rows={5}
            required
            disabled={pending}
            value={values.body}
            onChange={(e) => onChange({ ...values, body: e.target.value })}
            placeholder="Viết những điều bạn muốn nhắn gửi..."
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#2D2622] placeholder:text-[#786B63]/60 focus:border-[#C86D5B] focus:outline-none"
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
 * Interactive client view for Tâm sự & Hộp thư Tương lai (`/letters`).
 */
export function LettersClient({
  letters,
  chapters,
  todayIso,
}: {
  letters: LetterItem[];
  chapters: Chapter[];
  todayIso: string;
}) {
  const router = useRouter();
  const { member, curtainEnabled } = usePrivacyCurtain();
  const isOwner = member.role === "owner";
  const canViewSecretLayer = isOwner && !curtainEnabled;

  const [tab, setTab] = useState<LetterTab>("all");
  const [prevCanViewSecretLayer, setPrevCanViewSecretLayer] =
    useState(canViewSecretLayer);
  if (prevCanViewSecretLayer !== canViewSecretLayer) {
    setPrevCanViewSecretLayer(canViewSecretLayer);
    if (!canViewSecretLayer && tab === "secret") {
      setTab("all");
    }
  }
  const activeTab: LetterTab =
    !canViewSecretLayer && tab === "secret" ? "all" : tab;

  // Create form state
  const [addOpen, setAddOpen] = useState(false);
  const [addVisibilityTouched, setAddVisibilityTouched] = useState(false);
  const [addValues, setAddValues] = useState<LetterFormValues>(() =>
    buildEmptyFormValues(canViewSecretLayer ? "owner_only" : "shared")
  );
  const [addPending, setAddPending] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Edit form state
  const [editingLetterId, setEditingLetterId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<LetterFormValues>(() =>
    buildEmptyFormValues("shared")
  );
  const [editPending, setEditPending] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Delete confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Open/collapsed tracking for unlocked letters and author-preview sealed capsules
  const [collapsedUnlockedIds, setCollapsedUnlockedIds] = useState<
    Record<string, boolean>
  >({});
  const [previewingSealedIds, setPreviewingSealedIds] = useState<
    Record<string, boolean>
  >({});

  const chapterById = useMemo(
    () => new Map(chapters.map((chapter) => [chapter.id, chapter])),
    [chapters]
  );

  const visibleByCurtain = useMemo(
    () => filterByPrivacyCurtain(letters, member.role, curtainEnabled),
    [letters, member.role, curtainEnabled]
  );

  const filteredLetters = useMemo(() => {
    return visibleByCurtain.filter((letter) => {
      if (activeTab === "time_capsule") {
        return letter.letterType === "time_capsule";
      }
      if (activeTab === "secret") {
        return letter.visibility === "owner_only";
      }
      return true;
    });
  }, [visibleByCurtain, activeTab]);

  function openAddForm() {
    setEditingLetterId(null);
    setConfirmDeleteId(null);
    setAddVisibilityTouched(false);
    setAddValues(
      buildEmptyFormValues(canViewSecretLayer ? "owner_only" : "shared")
    );
    setAddError(null);
    setAddOpen(true);
  }

  function openEditForm(letter: LetterItem) {
    setAddOpen(false);
    setConfirmDeleteId(null);
    setEditingLetterId(letter.id);
    setEditValues(toFormValues(letter));
    setEditError(null);
  }

  function handleAddLetterTypeChange(nextType: LetterType) {
    setAddValues((prev) => ({
      ...prev,
      letterType: nextType,
      visibility: addVisibilityTouched
        ? prev.visibility
        : nextType === "time_capsule"
          ? "shared"
          : canViewSecretLayer
            ? "owner_only"
            : "shared",
    }));
  }

  function handleEditLetterTypeChange(nextType: LetterType) {
    setEditValues((prev) => ({
      ...prev,
      letterType: nextType,
    }));
  }

  async function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validationError = validateLetterForm(addValues);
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
      const res = await createLetterAction(
        buildActionPayload(addValues, effectiveVisibility)
      );
      if (res.error) {
        setAddError(res.error);
        return;
      }
      setAddOpen(false);
      setAddVisibilityTouched(false);
      setAddValues(
        buildEmptyFormValues(canViewSecretLayer ? "owner_only" : "shared")
      );
      router.refresh();
    } catch {
      setAddError("Không thể lưu bức thư lúc này. Vui lòng thử lại.");
    } finally {
      setAddPending(false);
    }
  }

  async function handleEditSubmit(e: React.FormEvent, letter: LetterItem) {
    e.preventDefault();
    const validationError = validateLetterForm(editValues);
    if (validationError) {
      setEditError(validationError);
      return;
    }

    const effectiveVisibility: PrivacyVisibility = !isOwner
      ? "shared"
      : canViewSecretLayer
        ? editValues.visibility
        : letter.visibility;

    setEditError(null);
    setEditPending(true);
    try {
      const res = await updateLetterAction(
        letter.id,
        buildActionPayload(editValues, effectiveVisibility)
      );
      if (res.error) {
        setEditError(res.error);
        return;
      }
      setEditingLetterId(null);
      router.refresh();
    } catch {
      setEditError("Không thể cập nhật bức thư lúc này. Vui lòng thử lại.");
    } finally {
      setEditPending(false);
    }
  }

  async function handleDeleteLetter(id: string) {
    setDeleteError(null);
    setDeletingId(id);
    try {
      const res = await deleteLetterAction(id);
      if (res.error) {
        setDeleteError(res.error);
        return;
      }
      setConfirmDeleteId(null);
      router.refresh();
    } catch {
      setDeleteError("Không thể xóa bức thư lúc này. Vui lòng thử lại.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif-editorial text-2xl font-semibold text-[#2D2622] md:text-3xl">
            Tâm sự &amp; Hộp thư Tương lai
          </h1>
          <p className="mt-1 text-sm text-[#786B63]">
            Những dòng thư gửi lại cho hôm nay và phong bì hẹn ngày mở khóa trong tương lai.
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
            Viết thư mới
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Phân loại hộp thư"
        className="inline-flex flex-wrap rounded-2xl border border-[#EAE0D5] bg-[#FDFBF7] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "all"}
          onClick={() => setTab("all")}
          className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
            activeTab === "all"
              ? "bg-[#C86D5B] text-white shadow-xs"
              : "text-[#786B63] hover:text-[#2D2622]"
          }`}
        >
          Tất cả
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "time_capsule"}
          onClick={() => setTab("time_capsule")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
            activeTab === "time_capsule"
              ? "bg-[#C86D5B] text-white shadow-xs"
              : "text-[#786B63] hover:text-[#2D2622]"
          }`}
        >
          <CalendarClock className="h-3.5 w-3.5" />
          Hộp thư Tương lai
        </button>

        {canViewSecretLayer && (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "secret"}
            onClick={() => setTab("secret")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
              activeTab === "secret"
                ? "bg-[#5C5470] text-white shadow-xs"
                : "text-[#5C5470] hover:bg-[#5C5470]/10"
            }`}
          >
            <Lock className="h-3.5 w-3.5" />
            Tâm sự riêng
          </button>
        )}
      </div>

      {addOpen && (
        <PaperCard className="border-[#C86D5B]/35 bg-[#FDFBF7]">
          <LetterForm
            idPrefix="add-letter"
            heading="Viết một bức thư mới"
            values={addValues}
            chapters={chapters}
            isOwner={isOwner}
            canChooseVisibility={canViewSecretLayer}
            curtainEnabled={curtainEnabled}
            pending={addPending}
            error={addError}
            submitLabel="Gửi thư"
            onChange={setAddValues}
            onLetterTypeChange={handleAddLetterTypeChange}
            onVisibilityChange={(nextVisibility) => {
              setAddVisibilityTouched(true);
              setAddValues((prev) => ({ ...prev, visibility: nextVisibility }));
            }}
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

      {filteredLetters.length === 0 ? (
        <PaperCard className="py-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C86D5B]/10 text-[#C86D5B]">
            <Mail className="h-6 w-6" />
          </div>
          <p className="mt-3 font-serif-editorial text-base font-semibold text-[#2D2622]">
            Chưa có bức thư nào trong mục này
          </p>
          <p className="mt-1 text-sm text-[#786B63]">
            Hãy viết một lá thư tâm sự hoặc niêm phong một hộp thư cho tương lai.
          </p>
        </PaperCard>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredLetters.map((letter) => {
            const isEditing = editingLetterId === letter.id;
            const isConfirmingDelete = confirmDeleteId === letter.id;
            const targetChapter = letter.unlockChapterId
              ? chapterById.get(letter.unlockChapterId) ?? null
              : null;

            const isSealedForViewer =
              letter.isLocked &&
              (curtainEnabled || letter.createdBy !== member.userId);

            const isAuthorSealedCapsule =
              letter.isLocked &&
              !curtainEnabled &&
              letter.createdBy === member.userId;

            const canManage =
              !isSealedForViewer &&
              (isOwner || letter.createdBy === member.userId);

            const isPreviewing = Boolean(previewingSealedIds[letter.id]);
            const isUnlockedOpen = !collapsedUnlockedIds[letter.id];

            if (isEditing && !isSealedForViewer) {
              return (
                <PaperCard
                  key={letter.id}
                  className="border-[#C86D5B]/40 bg-[#FDFBF7] md:col-span-2"
                >
                  <LetterForm
                    idPrefix={`edit-letter-${letter.id}`}
                    heading={`Chỉnh sửa: ${letter.title}`}
                    values={editValues}
                    chapters={chapters}
                    isOwner={isOwner}
                    canChooseVisibility={canViewSecretLayer}
                    curtainEnabled={curtainEnabled}
                    pending={editPending}
                    error={editError}
                    submitLabel="Lưu thay đổi"
                    onChange={setEditValues}
                    onLetterTypeChange={handleEditLetterTypeChange}
                    onVisibilityChange={(nextVisibility) =>
                      setEditValues((prev) => ({
                        ...prev,
                        visibility: nextVisibility,
                      }))
                    }
                    onSubmit={(e) => handleEditSubmit(e, letter)}
                    onCancel={() => {
                      setEditingLetterId(null);
                      setEditError(null);
                    }}
                  />
                </PaperCard>
              );
            }

            if (isSealedForViewer) {
              return (
                <PaperCard
                  key={letter.id}
                  className="flex flex-col justify-between gap-4 border-[#C49A45]/40 bg-gradient-to-br from-[#FDFBF7] to-[#FAF3E6]"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C49A45]/15 text-[#8F6B21]">
                          <Lock className="h-4 w-4" />
                        </span>
                        <h3 className="font-serif-editorial text-lg font-semibold text-[#2D2622]">
                          {letter.title}
                        </h3>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#C49A45]/15 px-2.5 py-0.5 text-xs font-medium text-[#8F6B21]">
                        <Sparkles className="h-3 w-3" />
                        Đang niêm phong
                      </span>
                    </div>

                    <div className="space-y-1.5 rounded-xl border border-[#EAE0D5] bg-white/80 px-3.5 py-3 text-xs text-[#786B63]">
                      {letter.unlockAt && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[#2D2622]">
                            <CalendarClock className="h-3.5 w-3.5 text-[#C49A45]" />
                            Ngày mở: {formatVietnamDateTime(letter.unlockAt)}
                          </span>
                          <span className="font-semibold text-[#8F6B21]">
                            {getUnlockCountdownLabel(letter.unlockAt, todayIso)}
                          </span>
                        </div>
                      )}
                      {letter.unlockChapterId && (
                        <div className="flex items-center gap-1.5 text-[#8F6B21]">
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>
                            {targetChapter
                              ? `Mở khóa ở Chương: ${targetChapter.title}`
                              : "Mở khóa ở Chương sắp tới"}
                          </span>
                        </div>
                      )}
                      <p className="pt-1 text-[#786B63]">
                        Phong bì này đang được niêm phong và sẽ tự động mở khóa khi đến thời điểm hẹn.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#EAE0D5]/80 pt-3 text-xs text-[#786B63]">
                    <span>Viết ngày {formatVietnamDate(letter.createdAt)}</span>
                    <span>Hộp thư Tương lai</span>
                  </div>
                </PaperCard>
              );
            }

            return (
              <PaperCard
                key={letter.id}
                className={`flex flex-col justify-between gap-4 ${
                  isAuthorSealedCapsule
                    ? "border-[#C49A45]/40 bg-[#FDFBF7]"
                    : ""
                }`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          letter.letterType === "time_capsule"
                            ? "bg-[#C49A45]/12 text-[#8F6B21]"
                            : "bg-[#C86D5B]/12 text-[#C86D5B]"
                        }`}
                      >
                        {isAuthorSealedCapsule ? (
                          <Lock className="h-4 w-4" />
                        ) : (
                          <MailOpen className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-serif-editorial text-lg font-semibold text-[#2D2622]">
                          {letter.title}
                        </h3>
                        <p className="inline-flex items-center gap-1 text-xs text-[#786B63]">
                          <Clock className="h-3 w-3" />
                          {formatVietnamDateTime(letter.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          letter.letterType === "time_capsule"
                            ? "bg-[#C49A45]/12 text-[#8F6B21]"
                            : "bg-[#C86D5B]/12 text-[#C86D5B]"
                        }`}
                      >
                        {letter.letterType === "time_capsule"
                          ? "Hộp thư Tương lai"
                          : "Tâm sự"}
                      </span>
                      {isAuthorSealedCapsule && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#C49A45]/40 bg-[#C49A45]/10 px-2.5 py-0.5 text-xs font-medium text-[#8F6B21]">
                          {isOwner
                            ? "Đang niêm phong với cô ấy"
                            : "Đang niêm phong với người nhận"}
                        </span>
                      )}
                      <VisibilityBadge visibility={letter.visibility} />
                    </div>
                  </div>

                  {letter.letterType === "time_capsule" &&
                    (letter.unlockAt || letter.unlockChapterId) && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/75 px-3 py-2 text-xs text-[#786B63]">
                        {letter.unlockAt && (
                          <span className="inline-flex items-center gap-1 text-[#2D2622]">
                            <CalendarClock className="h-3.5 w-3.5 text-[#C49A45]" />
                            Mở khóa: {formatVietnamDateTime(letter.unlockAt)}
                          </span>
                        )}
                        {isAuthorSealedCapsule && letter.unlockAt && (
                          <span className="font-medium text-[#8F6B21]">
                            {getUnlockCountdownLabel(letter.unlockAt, todayIso)}
                          </span>
                        )}
                        {letter.unlockChapterId && (
                          <span className="inline-flex items-center gap-1 text-[#8F6B21]">
                            <BookOpen className="h-3.5 w-3.5" />
                            {targetChapter
                              ? `Mở khóa ở Chương: ${targetChapter.title}`
                              : "Mở khóa ở Chương"}
                          </span>
                        )}
                      </div>
                    )}

                  {isAuthorSealedCapsule ? (
                    <div className="space-y-2">
                      <button
                        type="button"
                        aria-expanded={isPreviewing}
                        onClick={() =>
                          setPreviewingSealedIds((prev) => ({
                            ...prev,
                            [letter.id]: !prev[letter.id],
                          }))
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#EAE0D5] bg-white px-3 py-1.5 text-xs font-medium text-[#786B63] hover:border-[#C49A45] hover:text-[#2D2622]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {isPreviewing
                          ? "Ẩn xem trước"
                          : "Xem trước nội dung"}
                      </button>
                      {isPreviewing && letter.body && (
                        <div className="rounded-xl border border-[#EAE0D5] bg-white/90 px-3.5 py-3">
                          <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#2D2622]">
                            {letter.body}
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <button
                        type="button"
                        aria-expanded={isUnlockedOpen}
                        onClick={() =>
                          setCollapsedUnlockedIds((prev) => ({
                            ...prev,
                            [letter.id]: !prev[letter.id],
                          }))
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C86D5B] hover:text-[#B35A49]"
                      >
                        <MailOpen className="h-3.5 w-3.5" />
                        {isUnlockedOpen ? "Thu gọn thư" : "Mở thư"}
                      </button>
                      {isUnlockedOpen && letter.body && (
                        <div className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/60 px-3.5 py-3">
                          <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#2D2622]">
                            {letter.body}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {canManage && (
                  <div className="flex flex-wrap items-center justify-end gap-1.5 border-t border-[#EAE0D5] pt-3">
                    {isConfirmingDelete ? (
                      <>
                        <button
                          type="button"
                          disabled={deletingId === letter.id}
                          onClick={() => handleDeleteLetter(letter.id)}
                          className="rounded-lg bg-[#C86D5B] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#B35A49] disabled:opacity-60"
                        >
                          {deletingId === letter.id
                            ? "Đang xóa..."
                            : "Xác nhận xóa"}
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === letter.id}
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
                          onClick={() => openEditForm(letter)}
                          aria-label={`Chỉnh sửa ${letter.title}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#EAE0D5] bg-white px-2.5 py-1 text-xs font-medium text-[#786B63] hover:border-[#C86D5B] hover:text-[#2D2622]"
                        >
                          <Pencil className="h-3 w-3" />
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteId(letter.id);
                            setDeleteError(null);
                          }}
                          aria-label={`Xóa ${letter.title}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#EAE0D5] bg-white px-2.5 py-1 text-xs font-medium text-[#786B63] hover:border-[#C86D5B] hover:text-[#C86D5B]"
                        >
                          <Trash2 className="h-3 w-3" />
                          Xóa
                        </button>
                      </>
                    )}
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
