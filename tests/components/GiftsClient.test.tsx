import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GiftsClient } from "@/components/gifts/GiftsClient";
import { PrivacyCurtainProvider, usePrivacyCurtain } from "@/modules/auth/context";
import type { CoupleMember } from "@/modules/auth/types";
import type { GiftIdea } from "@/modules/gifts/types";

const routerRefreshMock = vi.fn();
const createGiftIdeaActionMock = vi.fn();
const updateGiftIdeaActionMock = vi.fn();
const deleteGiftIdeaActionMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: routerRefreshMock,
  }),
}));

vi.mock("@/modules/gifts/actions", () => ({
  createGiftIdeaAction: (...args: unknown[]) =>
    createGiftIdeaActionMock(...args),
  updateGiftIdeaAction: (...args: unknown[]) =>
    updateGiftIdeaActionMock(...args),
  deleteGiftIdeaAction: (...args: unknown[]) =>
    deleteGiftIdeaActionMock(...args),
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

const sampleGifts: GiftIdea[] = [
  {
    id: "gift-1",
    title: "Túi xách màu kem",
    description: "Quai đeo mảnh đi chơi cuối tuần",
    referenceUrl: "https://example.com/bag",
    estimatedPrice: 950000,
    occasion: "Sinh nhật",
    plannedDate: "2026-12-20",
    status: "wishlist",
    giftedAt: null,
    herReaction: null,
    visibility: "shared",
    createdBy: "partner-1",
  },
  {
    id: "gift-2",
    title: "Nhẫn bạc khắc tên",
    description: "Bất ngờ kỷ niệm 1 năm",
    referenceUrl: "javascript:alert(1)",
    estimatedPrice: 1500000,
    occasion: "Kỷ niệm 1 năm",
    plannedDate: "2026-12-10",
    status: "planned",
    giftedAt: null,
    herReaction: null,
    visibility: "owner_only",
    createdBy: "owner-1",
  },
  {
    id: "gift-3",
    title: "Khăn len cashmere",
    description: "Màu be ấm áp",
    referenceUrl: "http://example.com/scarf",
    estimatedPrice: 650000,
    occasion: "Giáng sinh",
    plannedDate: "2026-12-24",
    status: "gifted",
    giftedAt: "2026-11-28",
    herReaction: "Cô ấy ôm chầm và khen rất mềm",
    visibility: "shared",
    createdBy: "owner-1",
  },
];

function CurtainToggleHelper() {
  const { curtainEnabled, toggleCurtain } = usePrivacyCurtain();
  return (
    <button type="button" onClick={toggleCurtain}>
      {curtainEnabled ? "Tắt rèm" : "Bật rèm"}
    </button>
  );
}

function renderGiftsClient({
  member = ownerMember,
  gifts = sampleGifts,
  todayIso = "2026-12-01",
  withCurtainToggle = false,
}: {
  member?: CoupleMember;
  gifts?: GiftIdea[];
  todayIso?: string;
  withCurtainToggle?: boolean;
} = {}) {
  return render(
    <PrivacyCurtainProvider member={member}>
      {withCurtainToggle && <CurtainToggleHelper />}
      <GiftsClient gifts={gifts} todayIso={todayIso} />
    </PrivacyCurtainProvider>
  );
}

describe("GiftsClient", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    routerRefreshMock.mockReset();
    createGiftIdeaActionMock.mockReset();
    updateGiftIdeaActionMock.mockReset();
    deleteGiftIdeaActionMock.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("enforces 2-layer visibility, resets layer filter to all when Privacy Curtain turns on, and gates Edit/Delete by role/creator", () => {
    const { unmount } = renderGiftsClient({
      member: ownerMember,
      withCurtainToggle: true,
    });

    const allTab = screen.getByRole("tab", { name: "Tất cả" });
    const sharedTab = screen.getByRole("tab", { name: "Gợi ý của cô ấy" });
    const secretTab = screen.getByRole("tab", { name: /Kế hoạch bí mật/i });

    expect(allTab).toBeTruthy();
    expect(sharedTab).toBeTruthy();
    expect(secretTab).toBeTruthy();

    // Switch to secret layer
    fireEvent.click(secretTab);
    expect(secretTab.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText("Nhẫn bạc khắc tên")).toBeTruthy();
    expect(screen.queryByText("Túi xách màu kem")).toBeNull();

    // Enable Privacy Curtain while viewing secret layer
    fireEvent.click(screen.getByRole("button", { name: "Bật rèm" }));

    expect(screen.queryByRole("tab", { name: /Kế hoạch bí mật/i })).toBeNull();
    expect(screen.queryByText("Nhẫn bạc khắc tên")).toBeNull();
    expect(screen.getByText("Túi xách màu kem")).toBeTruthy();
    expect(screen.getByText("Khăn len cashmere")).toBeTruthy();
    expect(
      screen.getByRole("tab", { name: "Tất cả" }).getAttribute("aria-selected")
    ).toBe("true");

    // Disable Privacy Curtain -> active layer stays "all", not stuck on "owner_only"
    fireEvent.click(screen.getByRole("button", { name: "Tắt rèm" }));
    expect(
      screen.getByRole("tab", { name: "Tất cả" }).getAttribute("aria-selected")
    ).toBe("true");
    expect(screen.getByText("Túi xách màu kem")).toBeTruthy();
    expect(screen.getByText("Nhẫn bạc khắc tên")).toBeTruthy();

    unmount();

    // Partner view: no secret tab, no owner_only gifts, Edit/Delete only on partner's own gift
    renderGiftsClient({ member: partnerMember });
    expect(screen.queryByRole("tab", { name: /Kế hoạch bí mật/i })).toBeNull();
    expect(screen.queryByText("Nhẫn bạc khắc tên")).toBeNull();
    expect(screen.getByText("Túi xách màu kem")).toBeTruthy();
    expect(screen.getByText("Khăn len cashmere")).toBeTruthy();

    // Partner can edit/delete her own gift-1, but NOT owner-created gift-3
    expect(screen.getByLabelText("Chỉnh sửa Túi xách màu kem")).toBeTruthy();
    expect(screen.getByLabelText("Xóa Túi xách màu kem")).toBeTruthy();
    expect(screen.queryByLabelText("Chỉnh sửa Khăn len cashmere")).toBeNull();
    expect(screen.queryByLabelText("Xóa Khăn len cashmere")).toBeNull();
  });

  it("renders referenceUrl link ONLY for safe http/https URLs and formats VND prices", () => {
    renderGiftsClient({
      member: ownerMember,
      gifts: [
        ...sampleGifts,
        {
          id: "gift-4",
          title: "Áo khoác len",
          description: null,
          referenceUrl: "data:text/html,<script>alert(1)</script>",
          estimatedPrice: 1200000,
          occasion: null,
          plannedDate: null,
          status: "wishlist",
          giftedAt: null,
          herReaction: null,
          visibility: "shared",
          createdBy: "owner-1",
        },
      ],
    });

    const links = screen.getAllByRole("link", { name: /Xem link tham khảo/i });
    expect(links).toHaveLength(2);
    expect(links[0].getAttribute("href")).toBe("https://example.com/bag");
    expect(links[0].getAttribute("target")).toBe("_blank");
    expect(links[0].getAttribute("rel")).toBe("noreferrer");
    expect(links[1].getAttribute("href")).toBe("http://example.com/scarf");

    expect(screen.getByText("950.000 đ")).toBeTruthy();
    expect(screen.getByText("1.500.000 đ")).toBeTruthy();
    expect(screen.getByText("650.000 đ")).toBeTruthy();
  });

  it("filters gifts by status pills and layer tabs", () => {
    renderGiftsClient({ member: ownerMember });

    fireEvent.click(screen.getByRole("button", { name: "Đã lên kế hoạch" }));
    expect(screen.getByText("Nhẫn bạc khắc tên")).toBeTruthy();
    expect(screen.queryByText("Túi xách màu kem")).toBeNull();
    expect(screen.queryByText("Khăn len cashmere")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Đã tặng" }));
    expect(screen.getByText("Khăn len cashmere")).toBeTruthy();
    expect(screen.queryByText("Nhẫn bạc khắc tên")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Tất cả" }));
    fireEvent.click(screen.getByRole("tab", { name: "Gợi ý của cô ấy" }));
    expect(screen.getByText("Túi xách màu kem")).toBeTruthy();
    expect(screen.getByText("Khăn len cashmere")).toBeTruthy();
    expect(screen.queryByText("Nhẫn bạc khắc tên")).toBeNull();
  });

  it("supports owner adding gift (default owner_only), quick mark-as-gifted, editing, and deleting", async () => {
    createGiftIdeaActionMock.mockResolvedValue({});
    updateGiftIdeaActionMock.mockResolvedValue({});
    deleteGiftIdeaActionMock.mockResolvedValue({});

    renderGiftsClient({ member: ownerMember, todayIso: "2026-12-01" });

    // 1. Add gift
    fireEvent.click(screen.getByRole("button", { name: "Thêm món quà" }));
    fireEvent.change(screen.getByLabelText("Tên món quà"), {
      target: { value: "Son Dior 999" },
    });
    fireEvent.change(screen.getByLabelText("Dịp tặng"), {
      target: { value: "Sinh nhật" },
    });
    fireEvent.change(screen.getByLabelText("Giá dự kiến (VNĐ)"), {
      target: { value: "950000" },
    });
    fireEvent.change(screen.getByLabelText("Link tham khảo"), {
      target: { value: "https://example.com/dior" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu món quà" }));

    await waitFor(() => {
      expect(createGiftIdeaActionMock).toHaveBeenCalledWith({
        title: "Son Dior 999",
        occasion: "Sinh nhật",
        estimatedPrice: 950000,
        plannedDate: null,
        referenceUrl: "https://example.com/dior",
        description: null,
        status: "wishlist",
        giftedAt: null,
        herReaction: null,
        visibility: "owner_only",
      });
    });

    // 2. Quick mark-as-gifted on planned gift-2
    const markGiftedBtns = screen.getAllByRole("button", {
      name: "Đánh dấu đã tặng",
    });
    fireEvent.click(markGiftedBtns[1]); // gift-2
    fireEvent.change(screen.getByLabelText("Cảm xúc của cô ấy (tùy chọn)"), {
      target: { value: "Rất bất ngờ và hạnh phúc" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận đã tặng" }));

    await waitFor(() => {
      expect(updateGiftIdeaActionMock).toHaveBeenCalledWith("gift-2", {
        title: "Nhẫn bạc khắc tên",
        description: "Bất ngờ kỷ niệm 1 năm",
        referenceUrl: "javascript:alert(1)",
        estimatedPrice: 1500000,
        occasion: "Kỷ niệm 1 năm",
        plannedDate: "2026-12-10",
        status: "gifted",
        giftedAt: "2026-12-01",
        herReaction: "Rất bất ngờ và hạnh phúc",
        visibility: "owner_only",
      });
    });

    // 3. Edit gift-1
    fireEvent.click(screen.getByLabelText("Chỉnh sửa Túi xách màu kem"));
    fireEvent.change(screen.getByLabelText("Tên món quà"), {
      target: { value: "Túi xách màu kem bản mới" },
    });
    fireEvent.change(screen.getByLabelText("Trạng thái"), {
      target: { value: "planned" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

    await waitFor(() => {
      expect(updateGiftIdeaActionMock).toHaveBeenCalledWith("gift-1", {
        title: "Túi xách màu kem bản mới",
        description: "Quai đeo mảnh đi chơi cuối tuần",
        referenceUrl: "https://example.com/bag",
        estimatedPrice: 950000,
        occasion: "Sinh nhật",
        plannedDate: "2026-12-20",
        status: "planned",
        giftedAt: null,
        herReaction: null,
        visibility: "shared",
      });
    });

    // 4. Delete gift-1
    fireEvent.click(screen.getByLabelText("Xóa Túi xách màu kem"));
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận xóa" }));

    await waitFor(() => {
      expect(deleteGiftIdeaActionMock).toHaveBeenCalledWith("gift-1");
    });
    expect(routerRefreshMock).toHaveBeenCalled();
  });

  it("allows partner to create shared suggestion with 'Gợi ý điều em thích' label and recovers pending via try/finally", async () => {
    createGiftIdeaActionMock
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce({});

    renderGiftsClient({ member: partnerMember });

    fireEvent.click(
      screen.getByRole("button", { name: "Gợi ý điều em thích" })
    );
    expect(
      screen.getByText(/Gợi ý điều em thích — chia sẻ chung/i)
    ).toBeTruthy();
    expect(
      screen.queryByLabelText(/Kế hoạch bí mật/i)
    ).toBeNull();

    fireEvent.change(screen.getByLabelText("Tên món quà"), {
      target: { value: "Gấu bông" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu món quà" }));

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain(
        "Không thể lưu ý tưởng quà tặng lúc này"
      );
    });
    const saveBtn = screen.getByRole("button", {
      name: "Lưu món quà",
    }) as HTMLButtonElement;
    expect(saveBtn.disabled).toBe(false);

    fireEvent.click(saveBtn);
    await waitFor(() => {
      expect(createGiftIdeaActionMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          title: "Gấu bông",
          visibility: "shared",
        })
      );
    });
  });
});
