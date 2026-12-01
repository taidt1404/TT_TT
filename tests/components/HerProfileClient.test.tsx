import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HerProfileClient } from "@/components/her-profile/HerProfileClient";
import { PrivacyCurtainProvider, usePrivacyCurtain } from "@/modules/auth/context";
import type { CoupleMember } from "@/modules/auth/types";
import type { HerCareCycle, HerProfileItem } from "@/modules/her-profile/types";

const routerRefreshMock = vi.fn();
const createProfileItemActionMock = vi.fn();
const updateProfileItemActionMock = vi.fn();
const deleteProfileItemActionMock = vi.fn();
const saveCareCycleActionMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: routerRefreshMock,
  }),
}));

vi.mock("@/modules/her-profile/actions", () => ({
  createProfileItemAction: (...args: unknown[]) =>
    createProfileItemActionMock(...args),
  updateProfileItemAction: (...args: unknown[]) =>
    updateProfileItemActionMock(...args),
  deleteProfileItemAction: (...args: unknown[]) =>
    deleteProfileItemActionMock(...args),
  saveCareCycleAction: (...args: unknown[]) => saveCareCycleActionMock(...args),
}));

const ownerMember: CoupleMember = {
  userId: "owner-1",
  displayName: "Anh",
  role: "owner",
  avatarPath: null,
};

const partnerMember: CoupleMember = {
  userId: "partner-1",
  displayName: "Em",
  role: "partner",
  avatarPath: null,
};

const sampleItems: HerProfileItem[] = [
  {
    id: "item-1",
    category: "food_drink",
    label: "Trà sữa quen",
    value: "Hồng trà sữa ít đường",
    notes: "Thích trân châu trắng vào cuối tuần",
    visibility: "shared",
    updatedBy: "owner-1",
  },
  {
    id: "item-2",
    category: "sizes_style",
    label: "Size nhẫn bí mật",
    value: "Size 9",
    notes: "Đo ngón áp út tay trái",
    visibility: "owner_only",
    updatedBy: "owner-1",
  },
  {
    id: "item-3",
    category: "care_tips",
    label: "Khi cô ấy mệt",
    value: "Pha trà gừng mật ong ấm",
    notes: "Nhắc uống từng ngụm nhỏ",
    visibility: "owner_only",
    updatedBy: "owner-1",
  },
  {
    id: "item-4",
    category: "secret_notes",
    label: "Quà kỷ niệm 1 năm",
    value: "Dây chuyền bạc mặt trăng",
    notes: "Cô ấy từng khen đẹp",
    visibility: "owner_only",
    updatedBy: "owner-1",
  },
];

const ownerOnlyCycle: HerCareCycle = {
  id: "cycle-1",
  lastPeriodStart: "2026-11-01",
  averageCycleDays: 28,
  averagePeriodDays: 5,
  comfortNotes: "Chuẩn bị túi chườm ấm",
  visibility: "owner_only",
  updatedBy: "owner-1",
};

function CurtainToggleHelper() {
  const { curtainEnabled, toggleCurtain } = usePrivacyCurtain();
  return (
    <button type="button" onClick={toggleCurtain}>
      {curtainEnabled ? "Tắt rèm" : "Bật rèm"}
    </button>
  );
}

function renderClient({
  member = ownerMember,
  items = sampleItems,
  careCycle = ownerOnlyCycle,
  todayIso = "2026-11-27",
  withCurtainToggle = false,
}: {
  member?: CoupleMember;
  items?: HerProfileItem[];
  careCycle?: HerCareCycle | null;
  todayIso?: string;
  withCurtainToggle?: boolean;
} = {}) {
  return render(
    <PrivacyCurtainProvider member={member}>
      {withCurtainToggle && <CurtainToggleHelper />}
      <HerProfileClient
        items={items}
        careCycle={careCycle}
        todayIso={todayIso}
      />
    </PrivacyCurtainProvider>
  );
}

describe("HerProfileClient", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    routerRefreshMock.mockReset();
    createProfileItemActionMock.mockReset();
    updateProfileItemActionMock.mockReset();
    deleteProfileItemActionMock.mockReset();
    saveCareCycleActionMock.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("shows both 2-layer tabs to owner and hides secret tab and owner_only items from partner", () => {
    const { unmount } = renderClient({ member: ownerMember });

    expect(screen.getByRole("tab", { name: "Hồ sơ chung" })).toBeTruthy();
    const secretTab = screen.getByRole("tab", { name: /Bí kíp & Quan tâm/i });
    expect(secretTab).toBeTruthy();

    // Owner sees shared and owner_only items in shared categories
    expect(screen.getByText("Trà sữa quen")).toBeTruthy();
    expect(screen.getByText("Size nhẫn bí mật")).toBeTruthy();

    // Switch to secret tab
    fireEvent.click(secretTab);
    expect(screen.getByText("Khi cô ấy mệt")).toBeTruthy();
    expect(screen.getByText("Quà kỷ niệm 1 năm")).toBeTruthy();
    expect(screen.getByText(/Chu kỳ chăm sóc/i)).toBeTruthy();
    expect(screen.getByText("2026-11-29")).toBeTruthy();
    expect(screen.getByText(/2 ngày/i)).toBeTruthy();
    expect(screen.getByText(/Chuẩn bị túi chườm ấm/i)).toBeTruthy();

    unmount();

    // Partner view: secret tab and owner_only items/cycle are completely hidden
    renderClient({ member: partnerMember });
    expect(screen.getByRole("tab", { name: "Hồ sơ chung" })).toBeTruthy();
    expect(screen.queryByRole("tab", { name: /Bí kíp & Quan tâm/i })).toBeNull();
    expect(screen.getByText("Trà sữa quen")).toBeTruthy();
    expect(screen.queryByText("Size nhẫn bí mật")).toBeNull();
    expect(screen.queryByText("Khi cô ấy mệt")).toBeNull();
    expect(screen.queryByText(/Chu kỳ chăm sóc/i)).toBeNull();
  });

  it("hides secret tab and owner_only items immediately when Privacy Curtain is enabled", () => {
    renderClient({ member: ownerMember, withCurtainToggle: true });

    const secretTab = screen.getByRole("tab", { name: /Bí kíp & Quan tâm/i });
    fireEvent.click(secretTab);
    expect(screen.getByText("Khi cô ấy mệt")).toBeTruthy();

    // Enable Privacy Curtain
    fireEvent.click(screen.getByRole("button", { name: "Bật rèm" }));

    expect(screen.queryByRole("tab", { name: /Bí kíp & Quan tâm/i })).toBeNull();
    expect(screen.queryByText("Khi cô ấy mệt")).toBeNull();
    expect(screen.queryByText("Size nhẫn bí mật")).toBeNull();
    expect(screen.getByText("Trà sữa quen")).toBeTruthy();
    expect(screen.getByText("Rèm riêng tư đang bật")).toBeTruthy();
  });

  it("shows shared care cycle read-only in shared tab for partner", () => {
    renderClient({
      member: partnerMember,
      careCycle: { ...ownerOnlyCycle, visibility: "shared" },
      todayIso: "2026-11-03",
    });

    expect(
      screen.getByText(/Đang trong kỳ chăm sóc · Ngày thứ 3/i)
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /Cập nhật chu kỳ/i })
    ).toBeNull();
  });

  it("filters items instantly across label, value, and notes case-insensitively", () => {
    renderClient({ member: ownerMember });

    const searchInput = screen.getByLabelText("Tìm kiếm hồ sơ cô ấy");

    // Match by notes
    fireEvent.change(searchInput, { target: { value: "NGÓN ÁP ÚT" } });
    expect(screen.getByText("Size nhẫn bí mật")).toBeTruthy();
    expect(screen.queryByText("Trà sữa quen")).toBeNull();

    // Match by value
    fireEvent.change(searchInput, { target: { value: "hồng trà" } });
    expect(screen.getByText("Trà sữa quen")).toBeTruthy();
    expect(screen.queryByText("Size nhẫn bí mật")).toBeNull();

    // Empty match
    fireEvent.change(searchInput, { target: { value: "không tồn tại xyz" } });
    expect(
      screen.getByText(/Không tìm thấy mục nào phù hợp/i)
    ).toBeTruthy();

    // Clear search
    fireEvent.click(screen.getByLabelText("Xóa tìm kiếm"));
    expect(screen.getByText("Trà sữa quen")).toBeTruthy();
    expect(screen.getByText("Size nhẫn bí mật")).toBeTruthy();
  });

  it("includes matching CareCycleCard in the search result summary count", () => {
    renderClient({ member: ownerMember });

    fireEvent.click(screen.getByRole("tab", { name: /Bí kíp & Quan tâm/i }));
    const searchInput = screen.getByLabelText("Tìm kiếm hồ sơ cô ấy");

    fireEvent.change(searchInput, { target: { value: "chu kỳ" } });
    expect(screen.getByText(/Chu kỳ chăm sóc/i)).toBeTruthy();
    expect(
      screen.getByText((_, element) =>
        element?.tagName === "P" &&
        /Tìm thấy\s*1\s*mục phù hợp với/i.test(element.textContent ?? "")
      )
    ).toBeTruthy();
  });

  it("supports creating, inline editing, deleting profile items, and saving care cycle", async () => {
    createProfileItemActionMock.mockResolvedValue({});
    updateProfileItemActionMock.mockResolvedValue({});
    deleteProfileItemActionMock.mockResolvedValue({});
    saveCareCycleActionMock.mockResolvedValue({});

    renderClient({ member: ownerMember });

    // Create item in food_drink
    fireEvent.click(
      screen.getByLabelText("Thêm mục vào Ăn uống & Đồ ngọt")
    );
    fireEvent.change(screen.getByLabelText("Tên mục"), {
      target: { value: "Cà phê sáng" },
    });
    fireEvent.change(screen.getByLabelText("Nội dung chi tiết"), {
      target: { value: "Bạc xỉu ít ngọt" },
    });
    fireEvent.change(screen.getByLabelText("Ghi chú thêm (tùy chọn)"), {
      target: { value: "Uống cuối tuần" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu mục" }));

    await waitFor(() => {
      expect(createProfileItemActionMock).toHaveBeenCalledWith({
        category: "food_drink",
        label: "Cà phê sáng",
        value: "Bạc xỉu ít ngọt",
        notes: "Uống cuối tuần",
        visibility: "shared",
      });
    });

    // Inline edit item-1
    fireEvent.click(screen.getByLabelText("Chỉnh sửa Trà sữa quen"));
    fireEvent.change(screen.getByLabelText("Nội dung chi tiết"), {
      target: { value: "Ô long sữa ít đá" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

    await waitFor(() => {
      expect(updateProfileItemActionMock).toHaveBeenCalledWith("item-1", {
        category: "food_drink",
        label: "Trà sữa quen",
        value: "Ô long sữa ít đá",
        notes: "Thích trân châu trắng vào cuối tuần",
        visibility: "shared",
      });
    });

    // Confirm and delete item-1
    fireEvent.click(screen.getByLabelText("Xóa Trà sữa quen"));
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận xóa" }));

    await waitFor(() => {
      expect(deleteProfileItemActionMock).toHaveBeenCalledWith("item-1");
    });

    // Save care cycle in secret tab
    fireEvent.click(screen.getByRole("tab", { name: /Bí kíp & Quan tâm/i }));
    fireEvent.click(screen.getByRole("button", { name: "Cập nhật chu kỳ" }));
    fireEvent.change(screen.getByLabelText("Độ dài chu kỳ TB (ngày)"), {
      target: { value: "29" },
    });
    fireEvent.change(screen.getByLabelText("Ghi chú chăm sóc / Dỗ dành"), {
      target: { value: "Socola đen và nước ấm" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu chu kỳ" }));

    await waitFor(() => {
      expect(saveCareCycleActionMock).toHaveBeenCalledWith({
        lastPeriodStart: "2026-11-01",
        averageCycleDays: 29,
        averagePeriodDays: 5,
        comfortNotes: "Socola đen và nước ấm",
        visibility: "owner_only",
      });
    });
    expect(screen.getByRole("status").textContent).toContain(
      "Đã lưu thông tin chu kỳ chăm sóc"
    );
    expect(routerRefreshMock).toHaveBeenCalled();
  });

  it("recovers pending state via try/finally when createProfileItemAction throws", async () => {
    createProfileItemActionMock.mockRejectedValue(new Error("Network failure"));
    renderClient({ member: ownerMember });

    fireEvent.click(
      screen.getByLabelText("Thêm mục vào Ăn uống & Đồ ngọt")
    );
    fireEvent.change(screen.getByLabelText("Tên mục"), {
      target: { value: "Trà đào" },
    });
    fireEvent.change(screen.getByLabelText("Nội dung chi tiết"), {
      target: { value: "Ít đá" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu mục" }));

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain(
        "Không thể lưu mục hồ sơ lúc này"
      );
    });

    const saveBtn = screen.getByRole("button", {
      name: "Lưu mục",
    }) as HTMLButtonElement;
    expect(saveBtn.disabled).toBe(false);
  });
});
