"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { EyeOff, ImagePlus, Lock, Sparkles, X } from "lucide-react";
import { PaperCard } from "@/components/ui/PaperCard";
import { usePrivacyCurtain } from "@/modules/auth/context";
import type { PrivacyVisibility } from "@/modules/auth/types";
import { createProfileItemAction } from "@/modules/her-profile/actions";
import { defaultVisibilityForCategory } from "@/modules/her-profile/schemas";
import type { HerProfileCategory } from "@/modules/her-profile/types";

const SHARED_CATEGORY_OPTIONS: ReadonlyArray<{
  value: HerProfileCategory;
  label: string;
}> = [
  { value: "food_drink", label: "Ăn uống & Đồ ngọt" },
  { value: "sizes_style", label: "Size đồ, giày, nhẫn & Gu" },
  { value: "habits", label: "Thói quen nhỏ" },
  { value: "dislikes_allergies", label: "Điều không thích / Dị ứng" },
];

const OWNER_ONLY_CATEGORY_OPTIONS: ReadonlyArray<{
  value: HerProfileCategory;
  label: string;
}> = [
  { value: "care_tips", label: "Bí kíp chăm sóc & Dỗ dành" },
  { value: "secret_notes", label: "Quan sát riêng & Chuẩn bị tương lai" },
];

export function QuickAddModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;
  return <QuickAddModalContent onClose={onClose} />;
}

function QuickAddModalContent({ onClose }: { onClose: () => void }) {
  const { member, curtainEnabled } = usePrivacyCurtain();
  const isOwner = member.role === "owner";
  const canUseSecretLayer = isOwner && !curtainEnabled;

  const [category, setCategory] = useState<HerProfileCategory>("food_drink");
  const [label, setLabel] = useState("");
  const [value, setValue] = useState("");
  const [visibility, setVisibility] = useState<PrivacyVisibility>(() =>
    canUseSecretLayer ? defaultVisibilityForCategory("food_drink") : "shared"
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const safeCategory: HerProfileCategory =
    !canUseSecretLayer && defaultVisibilityForCategory(category) === "owner_only"
      ? "food_drink"
      : category;
  const isSecretCategory =
    canUseSecretLayer &&
    defaultVisibilityForCategory(safeCategory) === "owner_only";
  const effectiveVisibility: PrivacyVisibility = !canUseSecretLayer
    ? "shared"
    : isSecretCategory
      ? "owner_only"
      : visibility;

  const categoryOptions = canUseSecretLayer
    ? [...SHARED_CATEGORY_OPTIONS, ...OWNER_ONLY_CATEGORY_OPTIONS]
    : SHARED_CATEGORY_OPTIONS;

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, pending]);

  function handleCategoryChange(nextCategory: HerProfileCategory) {
    const allowedCategory =
      !canUseSecretLayer &&
      defaultVisibilityForCategory(nextCategory) === "owner_only"
        ? "food_drink"
        : nextCategory;
    setCategory(allowedCategory);
    setVisibility(
      canUseSecretLayer
        ? defaultVisibilityForCategory(allowedCategory)
        : "shared"
    );
    setError(null);
    setSuccessMessage(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const trimmedLabel = label.trim();
    const trimmedValue = value.trim();

    if (!trimmedLabel) {
      setError("Vui lòng nhập tên mục (vd: Trà sữa, Size giày).");
      return;
    }
    if (!trimmedValue) {
      setError("Vui lòng nhập nội dung chi tiết.");
      return;
    }

    setPending(true);
    try {
      const res = await createProfileItemAction({
        category: safeCategory,
        label: trimmedLabel,
        value: trimmedValue,
        notes: null,
        visibility: effectiveVisibility,
      });

      if (res.error) {
        setError(res.error);
        return;
      }

      setSuccessMessage("Đã lưu ghi chú vào mục Về Cô ấy.");
      setLabel("");
      setValue("");
      setCategory("food_drink");
      setVisibility(
        canUseSecretLayer ? defaultVisibilityForCategory("food_drink") : "shared"
      );
    } catch {
      setError("Không thể lưu ghi chú lúc này. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-add-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D2622]/45 p-4 backdrop-blur-[2px]"
      onClick={() => {
        if (!pending) onClose();
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <PaperCard className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id="quick-add-modal-title"
                className="flex items-center gap-2 font-serif-editorial text-xl font-semibold text-[#2D2622]"
              >
                <Sparkles className="h-5 w-5 text-[#C86D5B]" />
                Ghi nhanh
              </h2>
              <p className="mt-1 text-xs text-[#786B63]">
                Lưu lại khoảnh khắc mới hoặc một điều nhỏ bé về cô ấy.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              aria-label="Đóng"
              className="rounded-full p-1.5 text-[#786B63] transition hover:bg-[#FAF6F0] hover:text-[#2D2622] disabled:opacity-50"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <Link
            href="/memories/new"
            onClick={onClose}
            className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#EAE0D5] bg-[#FAF6F0] px-4 py-3 text-sm transition hover:border-[#C86D5B]/50 hover:bg-[#C86D5B]/5"
          >
            <span className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#C86D5B]/12 text-[#C86D5B]">
                <ImagePlus className="h-4 w-4" />
              </span>
              <span>
                <span className="block font-semibold text-[#2D2622]">
                  Ghi kỷ niệm kèm ảnh
                </span>
                <span className="block text-xs text-[#786B63]">
                  Viết câu chuyện, cảm xúc và tải ảnh Polaroid
                </span>
              </span>
            </span>
            <span className="shrink-0 text-xs font-semibold text-[#C86D5B]">
              Mở trang →
            </span>
          </Link>

          <div className="my-5 flex items-center gap-3 text-xs text-[#786B63]">
            <span className="h-px flex-1 bg-[#EAE0D5]" />
            <span>hoặc</span>
            <span className="h-px flex-1 bg-[#EAE0D5]" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <h3 className="font-serif-editorial text-base font-semibold text-[#2D2622]">
              Ghi nhanh thói quen / sở thích của cô ấy
            </h3>

            <div>
              <label
                htmlFor="quick-add-category"
                className="block text-xs font-medium text-[#786B63]"
              >
                Nhóm thông tin
              </label>
              <select
                id="quick-add-category"
                value={safeCategory}
                onChange={(e) =>
                  handleCategoryChange(e.target.value as HerProfileCategory)
                }
                disabled={pending}
                className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] focus:border-[#C86D5B] focus:outline-none"
              >
                {categoryOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="quick-add-label"
                className="block text-xs font-medium text-[#786B63]"
              >
                Tên mục
              </label>
              <input
                id="quick-add-label"
                type="text"
                value={label}
                onChange={(e) => {
                  setLabel(e.target.value);
                  if (successMessage) setSuccessMessage(null);
                  if (error) setError(null);
                }}
                disabled={pending}
                required
                placeholder="Vd: Trà sữa, Size giày, Món hay ăn..."
                className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] placeholder:text-[#786B63]/60 focus:border-[#C86D5B] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="quick-add-value"
                className="block text-xs font-medium text-[#786B63]"
              >
                Nội dung chi tiết
              </label>
              <textarea
                id="quick-add-value"
                rows={2}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  if (successMessage) setSuccessMessage(null);
                  if (error) setError(null);
                }}
                disabled={pending}
                required
                placeholder="Vd: Hồng trà sữa ít đường, size 37, không ăn hành..."
                className="mt-1 w-full rounded-xl border border-[#EAE0D5] bg-white px-3.5 py-2 text-sm text-[#2D2622] placeholder:text-[#786B63]/60 focus:border-[#C86D5B] focus:outline-none"
              />
            </div>

            {canUseSecretLayer ? (
              <div>
                {isSecretCategory ? (
                  <p className="flex items-center gap-1.5 rounded-xl bg-[#5C5470]/10 px-3 py-2 text-xs font-medium text-[#5C5470]">
                    <Lock className="h-3.5 w-3.5 shrink-0" />
                    Mục này luôn ở chế độ riêng tư (chỉ mình bạn xem được).
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-[#786B63]">
                      Quyền riêng tư
                    </span>
                    <div className="flex flex-wrap gap-4">
                      <label className="flex cursor-pointer items-center gap-2 text-sm text-[#2D2622]">
                        <input
                          type="radio"
                          name="quick-add-visibility"
                          checked={effectiveVisibility === "shared"}
                          onChange={() => setVisibility("shared")}
                          disabled={pending}
                          className="accent-[#C86D5B]"
                        />
                        Chung hai đứa
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 text-sm text-[#5C5470]">
                        <input
                          type="radio"
                          name="quick-add-visibility"
                          checked={effectiveVisibility === "owner_only"}
                          onChange={() => setVisibility("owner_only")}
                          disabled={pending}
                          className="accent-[#5C5470]"
                        />
                        Chỉ mình tôi (Bí mật)
                      </label>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              isOwner &&
              curtainEnabled && (
                <p className="flex items-center gap-1.5 rounded-xl bg-[#5C5470]/10 px-3 py-2 text-xs font-medium text-[#5C5470]">
                  <EyeOff className="h-3.5 w-3.5 shrink-0" />
                  Rèm riêng tư đang bật — chỉ hiển thị các mục Chung hai đứa.
                </p>
              )
            )}

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-[#C86D5B]/10 px-3 py-2 text-sm text-[#C86D5B]"
              >
                {error}
              </p>
            )}

            {successMessage && (
              <p
                role="status"
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
              >
                {successMessage}
              </p>
            )}

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={pending}
                className="rounded-xl border border-[#EAE0D5] px-4 py-2 text-sm font-medium text-[#786B63] transition hover:bg-[#FAF6F0] hover:text-[#2D2622] disabled:opacity-50"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={pending}
                className="rounded-xl bg-[#C86D5B] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#B35A49] disabled:opacity-60"
              >
                {pending ? "Đang lưu..." : "Lưu ghi chú"}
              </button>
            </div>
          </form>
        </PaperCard>
      </div>
    </div>
  );
}
