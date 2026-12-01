"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarHeart,
  Coffee,
  EyeOff,
  HeartHandshake,
  Lock,
  Pencil,
  Plus,
  Search,
  Shirt,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { PaperCard } from "@/components/ui/PaperCard";
import { VisibilityBadge } from "@/components/ui/VisibilityBadge";
import { usePrivacyCurtain } from "@/modules/auth/context";
import { canViewVisibility, filterByPrivacyCurtain } from "@/modules/auth/privacy";
import type { PrivacyVisibility } from "@/modules/auth/types";
import {
  createProfileItemAction,
  deleteProfileItemAction,
  saveCareCycleAction,
  updateProfileItemAction,
} from "@/modules/her-profile/actions";
import { predictNextCareCycle } from "@/modules/her-profile/cycle";
import { defaultVisibilityForCategory } from "@/modules/her-profile/schemas";
import type {
  HerCareCycle,
  HerProfileCategory,
  HerProfileItem,
} from "@/modules/her-profile/types";

interface CategoryMeta {
  category: HerProfileCategory;
  title: string;
  subtitle: string;
  labelPlaceholder: string;
  valuePlaceholder: string;
  notesPlaceholder: string;
  icon: typeof Coffee;
  isSecret: boolean;
}

const SHARED_CATEGORY_LIST: readonly CategoryMeta[] = [
  {
    category: "food_drink",
    title: "Ăn uống & Đồ ngọt",
    subtitle: "Món khoái khẩu, đồ uống quen và những hương vị cô ấy thích",
    labelPlaceholder: "Vd: Trà sữa, Món ăn sáng, Tráng miệng...",
    valuePlaceholder: "Vd: Hồng trà sữa ít đường, trân châu trắng",
    notesPlaceholder: "Ghi chú thêm (vd: hay gọi thêm topping gì)...",
    icon: Coffee,
    isSecret: false,
  },
  {
    category: "sizes_style",
    title: "Size đồ, giày, nhẫn & Gu",
    subtitle: "Số đo trang phục, cỡ giày, size nhẫn và phong cách yêu thích",
    labelPlaceholder: "Vd: Size giày, Size nhẫn, Gu màu sắc...",
    valuePlaceholder: "Vd: Giày 37, áo size S, thích tông kem & pastel",
    notesPlaceholder: "Ghi chú thêm (vd: giày mũi nhọn lấy 37.5)...",
    icon: Shirt,
    isSecret: false,
  },
  {
    category: "habits",
    title: "Thói quen nhỏ",
    subtitle: "Những thói quen hằng ngày và điều giúp cô ấy thấy dễ chịu",
    labelPlaceholder: "Vd: Buổi tối, Khi đi đường xa...",
    valuePlaceholder: "Vd: Thích nghe nhạc acoustic, hay uống nước ấm",
    notesPlaceholder: "Ghi chú thêm...",
    icon: Sparkles,
    isSecret: false,
  },
  {
    category: "dislikes_allergies",
    title: "Điều không thích / Dị ứng",
    subtitle: "Món cần tránh, dị ứng thực phẩm hoặc điều làm cô ấy khó chịu",
    labelPlaceholder: "Vd: Dị ứng hải sản, Không ăn được...",
    valuePlaceholder: "Vd: Không ăn hành lá, dị ứng tôm cua",
    notesPlaceholder: "Lưu ý mức độ hoặc cách tránh...",
    icon: ShieldAlert,
    isSecret: false,
  },
];

const SECRET_CATEGORY_LIST: readonly CategoryMeta[] = [
  {
    category: "care_tips",
    title: "Bí kíp chăm sóc & Dỗ dành",
    subtitle: "Cách quan tâm tinh tế khi cô ấy mệt, buồn hoặc giận dỗi",
    labelPlaceholder: "Vd: Khi mệt, Khi giận dỗi, Ngày mưa...",
    valuePlaceholder: "Vd: Pha trà gừng ấm, ôm trước rồi mới nói chuyện nhẹ nhàng",
    notesPlaceholder: "Ghi chú riêng cho mình...",
    icon: HeartHandshake,
    isSecret: true,
  },
  {
    category: "secret_notes",
    title: "Quan sát riêng & Chuẩn bị tương lai",
    subtitle: "Những điều anh âm thầm để ý để chuẩn bị bất ngờ cho cô ấy",
    labelPlaceholder: "Vd: Món đồ cô ấy hay ngắm, Dự định sắp tới...",
    valuePlaceholder: "Vd: Thích mẫu nhẫn mảnh ở tiệm X, muốn đi Đà Lạt mùa thu",
    notesPlaceholder: "Ghi chú thêm...",
    icon: Lock,
    isSecret: true,
  },
];

const ALL_CATEGORY_META: Record<HerProfileCategory, CategoryMeta> = {
  food_drink: SHARED_CATEGORY_LIST[0],
  sizes_style: SHARED_CATEGORY_LIST[1],
  habits: SHARED_CATEGORY_LIST[2],
  dislikes_allergies: SHARED_CATEGORY_LIST[3],
  care_tips: SECRET_CATEGORY_LIST[0],
  secret_notes: SECRET_CATEGORY_LIST[1],
};

function ProfileItemForm({
  idPrefix,
  meta,
  label,
  value,
  notes,
  visibility,
  canChooseVisibility,
  pending,
  error,
  submitLabel,
  onLabelChange,
  onValueChange,
  onNotesChange,
  onVisibilityChange,
  onSubmit,
  onCancel,
}: {
  idPrefix: string;
  meta: CategoryMeta;
  label: string;
  value: string;
  notes: string;
  visibility: PrivacyVisibility;
  canChooseVisibility: boolean;
  pending: boolean;
  error: string | null;
  submitLabel: string;
  onLabelChange: (next: string) => void;
  onValueChange: (next: string) => void;
  onNotesChange: (next: string) => void;
  onVisibilityChange: (next: PrivacyVisibility) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`${idPrefix}-label`}
            className="block text-xs font-medium text-[#786B63]"
          >
            Tên mục
          </label>
          <input
            id={`${idPrefix}-label`}
            type="text"
            required
            disabled={pending}
            value={label}
            onChange={(e) => onLabelChange(e.target.value)}
            placeholder={meta.labelPlaceholder}
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3 py-2 text-sm text-[#2D2622] placeholder:text-[#786B63]/60 focus:border-[#C86D5B] focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor={`${idPrefix}-value`}
            className="block text-xs font-medium text-[#786B63]"
          >
            Nội dung chi tiết
          </label>
          <input
            id={`${idPrefix}-value`}
            type="text"
            required
            disabled={pending}
            value={value}
            onChange={(e) => onValueChange(e.target.value)}
            placeholder={meta.valuePlaceholder}
            className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3 py-2 text-sm text-[#2D2622] placeholder:text-[#786B63]/60 focus:border-[#C86D5B] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-notes`}
          className="block text-xs font-medium text-[#786B63]"
        >
          Ghi chú thêm (tùy chọn)
        </label>
        <textarea
          id={`${idPrefix}-notes`}
          rows={2}
          maxLength={500}
          disabled={pending}
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder={meta.notesPlaceholder}
          className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3 py-2 text-sm text-[#2D2622] placeholder:text-[#786B63]/60 focus:border-[#C86D5B] focus:outline-none"
        />
      </div>

      {meta.isSecret ? (
        <p className="flex items-center gap-1.5 text-xs font-medium text-[#5C5470]">
          <Lock className="h-3.5 w-3.5" />
          Mục này luôn ở chế độ riêng tư (chỉ mình bạn xem được).
        </p>
      ) : (
        canChooseVisibility && (
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-xs font-medium text-[#786B63]">
              Quyền riêng tư:
            </span>
            <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[#2D2622]">
              <input
                type="radio"
                name={`${idPrefix}-visibility`}
                checked={visibility === "shared"}
                onChange={() => onVisibilityChange("shared")}
                disabled={pending}
                className="accent-[#C86D5B]"
              />
              Chung hai đứa
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[#5C5470]">
              <input
                type="radio"
                name={`${idPrefix}-visibility`}
                checked={visibility === "owner_only"}
                onChange={() => onVisibilityChange("owner_only")}
                disabled={pending}
                className="accent-[#5C5470]"
              />
              Chỉ mình tôi (Riêng tư)
            </label>
          </div>
        )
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
          className="rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-1.5 text-xs font-medium text-[#786B63] hover:text-[#2D2622] disabled:opacity-60"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl bg-[#C86D5B] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#B35A49] disabled:opacity-60"
        >
          {pending ? "Đang lưu..." : submitLabel}
        </button>
      </div>
    </form>
  );
}

function CareCycleCard({
  careCycle,
  todayIso,
  editable,
  onSaved,
}: {
  careCycle: HerCareCycle | null;
  todayIso: string;
  editable: boolean;
  onSaved: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [lastPeriodStart, setLastPeriodStart] = useState(
    careCycle?.lastPeriodStart ?? todayIso
  );
  const [averageCycleDays, setAverageCycleDays] = useState(
    String(careCycle?.averageCycleDays ?? 28)
  );
  const [averagePeriodDays, setAveragePeriodDays] = useState(
    String(careCycle?.averagePeriodDays ?? 5)
  );
  const [comfortNotes, setComfortNotes] = useState(careCycle?.comfortNotes ?? "");
  const [visibility, setVisibility] = useState<PrivacyVisibility>(
    careCycle?.visibility ?? "owner_only"
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const forecast = careCycle ? predictNextCareCycle(careCycle, todayIso) : null;

  function openEditForm() {
    setLastPeriodStart(careCycle?.lastPeriodStart ?? todayIso);
    setAverageCycleDays(String(careCycle?.averageCycleDays ?? 28));
    setAveragePeriodDays(String(careCycle?.averagePeriodDays ?? 5));
    setComfortNotes(careCycle?.comfortNotes ?? "");
    setVisibility(careCycle?.visibility ?? "owner_only");
    setError(null);
    setSuccessMessage(null);
    setEditing(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setPending(true);
    try {
      const res = await saveCareCycleAction({
        lastPeriodStart,
        averageCycleDays: Number(averageCycleDays),
        averagePeriodDays: Number(averagePeriodDays),
        comfortNotes: comfortNotes.trim() || null,
        visibility,
      });

      if (res.error) {
        setError(res.error);
        return;
      }

      setEditing(false);
      setSuccessMessage("Đã lưu thông tin chu kỳ chăm sóc.");
      onSaved();
    } catch {
      setError("Không thể lưu thông tin chu kỳ lúc này. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  }

  return (
    <PaperCard className="border-[#5C5470]/25 bg-gradient-to-br from-white to-[#FAF6F0]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#C86D5B]/12 text-[#C86D5B]">
              <CalendarHeart className="h-4 w-4" />
            </span>
            <h3 className="font-serif-editorial text-lg font-semibold text-[#2D2622]">
              Chu kỳ chăm sóc
            </h3>
            {careCycle && <VisibilityBadge visibility={careCycle.visibility} />}
          </div>
          <p className="mt-1 text-xs text-[#786B63]">
            Theo dõi nhẹ nhàng để chuẩn bị đồ ấm, trà gừng và sự quan tâm đúng lúc.
          </p>
        </div>

        {editable && !editing && (
          <button
            type="button"
            onClick={openEditForm}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE0D5] bg-white px-3 py-1.5 text-xs font-medium text-[#2D2622] transition hover:border-[#C86D5B] hover:text-[#C86D5B]"
          >
            <Pencil className="h-3.5 w-3.5" />
            {careCycle ? "Cập nhật chu kỳ" : "Thiết lập chu kỳ"}
          </button>
        )}
      </div>

      {successMessage && (
        <p
          role="status"
          className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          {successMessage}
        </p>
      )}

      {forecast && careCycle ? (
        <div className="mt-4 space-y-3">
          <div
            className={`rounded-xl border px-4 py-3 ${
              forecast.isCurrentlyInPeriod
                ? "border-[#C86D5B]/35 bg-[#C86D5B]/10"
                : "border-[#EAE0D5] bg-white"
            }`}
          >
            {forecast.isCurrentlyInPeriod ? (
              <p className="text-sm font-semibold text-[#C86D5B]">
                Đang trong kỳ chăm sóc · Ngày thứ {forecast.currentPeriodDay}
              </p>
            ) : forecast.daysUntilNext === 0 ? (
              <p className="text-sm font-semibold text-[#C86D5B]">
                Dự kiến bắt đầu hôm nay ({forecast.nextPeriodStartIso})
              </p>
            ) : (
              <p className="text-sm font-semibold text-[#2D2622]">
                Chu kỳ tiếp theo dự kiến sau{" "}
                <span className="text-[#C86D5B]">{forecast.daysUntilNext} ngày</span>
              </p>
            )}
            <p className="mt-1 text-xs text-[#786B63]">
              Dự kiến kỳ tới:{" "}
              <span className="font-medium text-[#2D2622]">
                {forecast.nextPeriodStartIso}
              </span>
              {" · "}Gần nhất: {careCycle.lastPeriodStart}
              {" · "}Chu kỳ {careCycle.averageCycleDays} ngày (
              {careCycle.averagePeriodDays} ngày hành kinh)
            </p>
          </div>

          {careCycle.comfortNotes && (
            <div className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/70 px-4 py-2.5 text-sm text-[#2D2622]">
              <span className="text-xs font-semibold text-[#786B63]">
                Lưu ý chăm sóc:{" "}
              </span>
              {careCycle.comfortNotes}
            </div>
          )}
        </div>
      ) : (
        !editing && (
          <p className="mt-3 text-sm text-[#786B63]">
            Chưa có dữ liệu chu kỳ chăm sóc. Bạn có thể thiết lập để nhận nhắc nhở dịu dàng trước kỳ 3 ngày.
          </p>
        )
      )}

      {editable && editing && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 grid gap-3 border-t border-[#EAE0D5] pt-4 md:grid-cols-3"
        >
          <div>
            <label
              htmlFor="care-cycle-start"
              className="block text-xs font-medium text-[#786B63]"
            >
              Ngày bắt đầu kỳ gần nhất
            </label>
            <input
              id="care-cycle-start"
              type="date"
              required
              disabled={pending}
              value={lastPeriodStart}
              onChange={(e) => setLastPeriodStart(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3 py-2 text-sm text-[#2D2622] focus:border-[#C86D5B] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="care-cycle-days"
              className="block text-xs font-medium text-[#786B63]"
            >
              Độ dài chu kỳ TB (ngày)
            </label>
            <input
              id="care-cycle-days"
              type="number"
              min={18}
              max={45}
              required
              disabled={pending}
              value={averageCycleDays}
              onChange={(e) => setAverageCycleDays(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3 py-2 text-sm text-[#2D2622] focus:border-[#C86D5B] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="care-period-days"
              className="block text-xs font-medium text-[#786B63]"
            >
              Số ngày hành kinh (ngày)
            </label>
            <input
              id="care-period-days"
              type="number"
              min={2}
              max={10}
              required
              disabled={pending}
              value={averagePeriodDays}
              onChange={(e) => setAveragePeriodDays(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3 py-2 text-sm text-[#2D2622] focus:border-[#C86D5B] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="care-comfort-notes"
              className="block text-xs font-medium text-[#786B63]"
            >
              Ghi chú chăm sóc / Dỗ dành
            </label>
            <textarea
              id="care-comfort-notes"
              rows={2}
              maxLength={500}
              disabled={pending}
              value={comfortNotes}
              onChange={(e) => setComfortNotes(e.target.value)}
              placeholder="Vd: Chuẩn bị túi chườm ấm, trà gừng mật ong, socola đen..."
              className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3 py-2 text-sm text-[#2D2622] placeholder:text-[#786B63]/60 focus:border-[#C86D5B] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <span className="block text-xs font-medium text-[#786B63]">
              Quyền hiển thị chu kỳ
            </span>
            <div className="mt-1.5 flex flex-wrap gap-4">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-[#5C5470]">
                <input
                  type="radio"
                  name="care-cycle-visibility"
                  checked={visibility === "owner_only"}
                  onChange={() => setVisibility("owner_only")}
                  disabled={pending}
                  className="accent-[#5C5470]"
                />
                Chỉ mình tôi (Riêng tư)
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-[#2D2622]">
                <input
                  type="radio"
                  name="care-cycle-visibility"
                  checked={visibility === "shared"}
                  onChange={() => setVisibility("shared")}
                  disabled={pending}
                  className="accent-[#C86D5B]"
                />
                Chung hai đứa
              </label>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="md:col-span-3 rounded-xl bg-[#C86D5B]/10 px-3 py-2 text-sm text-[#C86D5B]"
            >
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 md:col-span-3">
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setEditing(false);
                setError(null);
              }}
              className="rounded-xl border border-[#EAE0D5] bg-white px-4 py-2 text-xs font-medium text-[#786B63] hover:text-[#2D2622] disabled:opacity-60"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={pending}
              className="rounded-xl bg-[#C86D5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B35A49] disabled:opacity-60"
            >
              {pending ? "Đang lưu..." : "Lưu chu kỳ"}
            </button>
          </div>
        </form>
      )}
    </PaperCard>
  );
}

export function HerProfileClient({
  items,
  careCycle,
  todayIso,
}: {
  items: HerProfileItem[];
  careCycle: HerCareCycle | null;
  todayIso: string;
}) {
  const router = useRouter();
  const { member, curtainEnabled } = usePrivacyCurtain();
  const isOwner = member.role === "owner";
  const canViewSecretTab = isOwner && !curtainEnabled;

  const [activeTab, setActiveTab] = useState<"shared" | "secret">("shared");
  const currentTab: "shared" | "secret" = canViewSecretTab ? activeTab : "shared";

  const [searchQuery, setSearchQuery] = useState("");

  // Add item state
  const [addingCategory, setAddingCategory] = useState<HerProfileCategory | null>(
    null
  );
  const [addLabel, setAddLabel] = useState("");
  const [addValue, setAddValue] = useState("");
  const [addNotes, setAddNotes] = useState("");
  const [addVisibility, setAddVisibility] = useState<PrivacyVisibility>("shared");
  const [addPending, setAddPending] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Inline edit state
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editValue, setEditValue] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editVisibility, setEditVisibility] = useState<PrivacyVisibility>("shared");
  const [editPending, setEditPending] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Delete state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const tabCategories =
    currentTab === "secret" ? SECRET_CATEGORY_LIST : SHARED_CATEGORY_LIST;

  const visibleItems = useMemo(() => {
    const allowed = filterByPrivacyCurtain(items, member.role, curtainEnabled);
    const allowedCategories = new Set(
      (currentTab === "secret" ? SECRET_CATEGORY_LIST : SHARED_CATEGORY_LIST).map(
        (c) => c.category
      )
    );

    return allowed.filter((item) => {
      if (!allowedCategories.has(item.category)) return false;
      if (!normalizedQuery) return true;
      return (
        item.label.toLowerCase().includes(normalizedQuery) ||
        item.value.toLowerCase().includes(normalizedQuery) ||
        (item.notes ?? "").toLowerCase().includes(normalizedQuery)
      );
    });
  }, [items, member.role, curtainEnabled, currentTab, normalizedQuery]);

  const itemsByCategory = useMemo(() => {
    const map = new Map<HerProfileCategory, HerProfileItem[]>();
    for (const item of visibleItems) {
      const list = map.get(item.category);
      if (list) {
        list.push(item);
      } else {
        map.set(item.category, [item]);
      }
    }
    return map;
  }, [visibleItems]);

  const matchesCareCycleQuery =
    !normalizedQuery ||
    "chu kỳ chăm sóc".includes(normalizedQuery) ||
    (careCycle?.comfortNotes ?? "").toLowerCase().includes(normalizedQuery);

  const showSharedCareCycleInSharedTab =
    currentTab === "shared" &&
    careCycle !== null &&
    careCycle.visibility === "shared" &&
    canViewVisibility(member.role, careCycle.visibility, curtainEnabled) &&
    matchesCareCycleQuery;

  const showCareCycleInSecretTab =
    currentTab === "secret" && canViewSecretTab && matchesCareCycleQuery;

  const searchResultCount =
    visibleItems.length +
    (showCareCycleInSecretTab || showSharedCareCycleInSharedTab ? 1 : 0);

  function openAddForm(category: HerProfileCategory) {
    setAddingCategory(category);
    setAddLabel("");
    setAddValue("");
    setAddNotes("");
    setAddVisibility(
      canViewSecretTab ? defaultVisibilityForCategory(category) : "shared"
    );
    setAddError(null);
  }

  async function handleCreateItem(
    e: React.FormEvent,
    category: HerProfileCategory
  ) {
    e.preventDefault();
    setAddError(null);
    const meta = ALL_CATEGORY_META[category];
    const effectiveVisibility: PrivacyVisibility = meta.isSecret
      ? "owner_only"
      : canViewSecretTab
        ? addVisibility
        : "shared";

    setAddPending(true);
    try {
      const res = await createProfileItemAction({
        category,
        label: addLabel,
        value: addValue,
        notes: addNotes.trim() || null,
        visibility: effectiveVisibility,
      });

      if (res.error) {
        setAddError(res.error);
        return;
      }

      setAddingCategory(null);
      setAddLabel("");
      setAddValue("");
      setAddNotes("");
      router.refresh();
    } catch {
      setAddError("Không thể lưu mục hồ sơ lúc này. Vui lòng thử lại.");
    } finally {
      setAddPending(false);
    }
  }

  function startEditItem(item: HerProfileItem) {
    setEditingItemId(item.id);
    setEditLabel(item.label);
    setEditValue(item.value);
    setEditNotes(item.notes ?? "");
    setEditVisibility(item.visibility);
    setEditError(null);
    setConfirmDeleteId(null);
  }

  async function handleUpdateItem(e: React.FormEvent, item: HerProfileItem) {
    e.preventDefault();
    setEditError(null);
    const meta = ALL_CATEGORY_META[item.category];
    const effectiveVisibility: PrivacyVisibility = meta.isSecret
      ? "owner_only"
      : canViewSecretTab
        ? editVisibility
        : item.visibility;

    setEditPending(true);
    try {
      const res = await updateProfileItemAction(item.id, {
        category: item.category,
        label: editLabel,
        value: editValue,
        notes: editNotes.trim() || null,
        visibility: effectiveVisibility,
      });

      if (res.error) {
        setEditError(res.error);
        return;
      }

      setEditingItemId(null);
      router.refresh();
    } catch {
      setEditError("Không thể cập nhật mục hồ sơ lúc này. Vui lòng thử lại.");
    } finally {
      setEditPending(false);
    }
  }

  async function handleDeleteItem(id: string) {
    setDeleteError(null);
    setDeletingId(id);
    try {
      const res = await deleteProfileItemAction(id);
      if (res.error) {
        setDeleteError(res.error);
        return;
      }
      setConfirmDeleteId(null);
      router.refresh();
    } catch {
      setDeleteError("Không thể xóa mục này lúc này. Vui lòng thử lại.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif-editorial text-2xl font-semibold text-[#2D2622] md:text-3xl">
            Về Cô ấy
          </h1>
          <p className="mt-1 text-sm text-[#786B63]">
            Tất cả những điều nhỏ bé tạo nên cô ấy — để nhớ, thương và chăm sóc tinh tế hơn mỗi ngày.
          </p>
        </div>

        {isOwner && curtainEnabled && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5C5470]/10 px-3 py-1 text-xs font-medium text-[#5C5470]">
            <EyeOff className="h-3.5 w-3.5" />
            Rèm riêng tư đang bật
          </span>
        )}
      </div>

      {/* 2-Layer Tabs & Instant Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Lớp hồ sơ Về Cô ấy"
          className="inline-flex rounded-2xl border border-[#EAE0D5] bg-[#FDFBF7] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={currentTab === "shared"}
            onClick={() => setActiveTab("shared")}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              currentTab === "shared"
                ? "bg-[#C86D5B] text-white shadow-xs"
                : "text-[#786B63] hover:text-[#2D2622]"
            }`}
          >
            Hồ sơ chung
          </button>

          {canViewSecretTab && (
            <button
              type="button"
              role="tab"
              aria-selected={currentTab === "secret"}
              onClick={() => setActiveTab("secret")}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                currentTab === "secret"
                  ? "bg-[#5C5470] text-white shadow-xs"
                  : "text-[#5C5470] hover:bg-[#5C5470]/10"
              }`}
            >
              🔒 Bí kíp &amp; Quan tâm
            </button>
          )}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#786B63]" />
          <input
            type="search"
            aria-label="Tìm kiếm hồ sơ cô ấy"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm size, món thích, ghi chú..."
            className="w-full rounded-xl border border-[#EAE0D5] bg-white py-2 pr-9 pl-10 text-sm text-[#2D2622] placeholder:text-[#786B63]/65 focus:border-[#C86D5B] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Xóa tìm kiếm"
              onClick={() => setSearchQuery("")}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-[#786B63] hover:bg-[#FAF6F0] hover:text-[#2D2622]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {deleteError && (
        <p
          role="alert"
          className="rounded-xl bg-[#C86D5B]/10 px-4 py-2.5 text-sm text-[#C86D5B]"
        >
          {deleteError}
        </p>
      )}

      <div role="tabpanel" className="space-y-5">
        {normalizedQuery && (
          <p className="text-xs text-[#786B63]">
            Tìm thấy{" "}
            <span className="font-semibold text-[#2D2622]">
              {searchResultCount}
            </span>{" "}
            mục phù hợp với &ldquo;{searchQuery.trim()}&rdquo;.
          </p>
        )}

        {showCareCycleInSecretTab && (
          <CareCycleCard
            careCycle={careCycle}
            todayIso={todayIso}
            editable={isOwner}
            onSaved={() => router.refresh()}
          />
        )}

        {showSharedCareCycleInSharedTab && (
          <CareCycleCard
            careCycle={careCycle}
            todayIso={todayIso}
            editable={false}
            onSaved={() => router.refresh()}
          />
        )}

        {tabCategories.map((meta) => {
          const categoryItems = itemsByCategory.get(meta.category) ?? [];
          const isAddingHere = addingCategory === meta.category;
          const Icon = meta.icon;

          if (normalizedQuery && categoryItems.length === 0 && !isAddingHere) {
            return null;
          }

          return (
            <PaperCard key={meta.category}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      meta.isSecret
                        ? "bg-[#5C5470]/12 text-[#5C5470]"
                        : "bg-[#C86D5B]/12 text-[#C86D5B]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="font-serif-editorial text-lg font-semibold text-[#2D2622]">
                      {meta.title}
                    </h2>
                    <p className="text-xs text-[#786B63]">{meta.subtitle}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openAddForm(meta.category)}
                  aria-label={`Thêm mục vào ${meta.title}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/70 px-3 py-1.5 text-xs font-semibold text-[#2D2622] transition hover:border-[#C86D5B] hover:text-[#C86D5B]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Thêm mục
                </button>
              </div>

              {isAddingHere && (
                <div className="mt-4 rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/70 p-4">
                  <ProfileItemForm
                    idPrefix={`add-${meta.category}`}
                    meta={meta}
                    label={addLabel}
                    value={addValue}
                    notes={addNotes}
                    visibility={addVisibility}
                    canChooseVisibility={canViewSecretTab}
                    pending={addPending}
                    error={addError}
                    submitLabel="Lưu mục"
                    onLabelChange={setAddLabel}
                    onValueChange={setAddValue}
                    onNotesChange={setAddNotes}
                    onVisibilityChange={setAddVisibility}
                    onSubmit={(e) => handleCreateItem(e, meta.category)}
                    onCancel={() => {
                      setAddingCategory(null);
                      setAddError(null);
                    }}
                  />
                </div>
              )}

              {categoryItems.length === 0 ? (
                !isAddingHere && (
                  <p className="mt-3 text-sm text-[#786B63]">
                    Chưa có ghi chú nào trong mục này.
                  </p>
                )
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {categoryItems.map((item) => {
                    const isEditing = editingItemId === item.id;
                    const isConfirmingDelete = confirmDeleteId === item.id;
                    const canDelete = isOwner || item.updatedBy === member.userId;

                    if (isEditing) {
                      return (
                        <li
                          key={item.id}
                          className="rounded-xl border border-[#C86D5B]/40 bg-[#FAF6F0]/70 p-4"
                        >
                          <ProfileItemForm
                            idPrefix={`edit-${item.id}`}
                            meta={meta}
                            label={editLabel}
                            value={editValue}
                            notes={editNotes}
                            visibility={editVisibility}
                            canChooseVisibility={canViewSecretTab}
                            pending={editPending}
                            error={editError}
                            submitLabel="Lưu thay đổi"
                            onLabelChange={setEditLabel}
                            onValueChange={setEditValue}
                            onNotesChange={setEditNotes}
                            onVisibilityChange={setEditVisibility}
                            onSubmit={(e) => handleUpdateItem(e, item)}
                            onCancel={() => {
                              setEditingItemId(null);
                              setEditError(null);
                            }}
                          />
                        </li>
                      );
                    }

                    return (
                      <li
                        key={item.id}
                        className="rounded-xl border border-[#EAE0D5] bg-[#FAF6F0]/45 px-4 py-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-[#2D2622]">
                                {item.label}
                              </span>
                              <VisibilityBadge visibility={item.visibility} />
                            </div>
                            <p className="mt-1 text-sm text-[#2D2622]">
                              {item.value}
                            </p>
                            {item.notes && (
                              <p className="mt-1 text-xs text-[#786B63]">
                                {item.notes}
                              </p>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {isConfirmingDelete ? (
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
                                <button
                                  type="button"
                                  onClick={() => startEditItem(item)}
                                  aria-label={`Chỉnh sửa ${item.label}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#EAE0D5] bg-white px-2.5 py-1 text-xs font-medium text-[#786B63] hover:border-[#C86D5B] hover:text-[#2D2622]"
                                >
                                  <Pencil className="h-3 w-3" />
                                  Sửa
                                </button>
                                {canDelete && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmDeleteId(item.id);
                                      setDeleteError(null);
                                    }}
                                    aria-label={`Xóa ${item.label}`}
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
                      </li>
                    );
                  })}
                </ul>
              )}
            </PaperCard>
          );
        })}

        {normalizedQuery &&
          visibleItems.length === 0 &&
          !showCareCycleInSecretTab &&
          !showSharedCareCycleInSharedTab && (
            <PaperCard>
              <p className="text-center text-sm text-[#786B63]">
                Không tìm thấy mục nào phù hợp với &ldquo;{searchQuery.trim()}&rdquo;.
              </p>
            </PaperCard>
          )}
      </div>
    </div>
  );
}
