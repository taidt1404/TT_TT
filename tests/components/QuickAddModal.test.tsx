import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QuickAddModal } from "@/components/layout/QuickAddModal";
import { PrivacyCurtainProvider, usePrivacyCurtain } from "@/modules/auth/context";
import type { CoupleMember } from "@/modules/auth/types";

const createProfileItemActionMock = vi.fn();

vi.mock("@/modules/her-profile/actions", () => ({
  createProfileItemAction: (...args: unknown[]) =>
    createProfileItemActionMock(...args),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    onClick,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    onClick?: () => void;
    className?: string;
  }) => (
    <a href={href} onClick={onClick} className={className}>
      {children}
    </a>
  ),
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

function CurtainToggleHelper() {
  const { curtainEnabled, toggleCurtain } = usePrivacyCurtain();
  return (
    <button type="button" onClick={toggleCurtain}>
      {curtainEnabled ? "Tắt rèm" : "Bật rèm"}
    </button>
  );
}

function renderWithMember(
  member: CoupleMember,
  props: { open: boolean; onClose: () => void },
  withCurtainToggle = false
) {
  return render(
    <PrivacyCurtainProvider member={member}>
      {withCurtainToggle && <CurtainToggleHelper />}
      <QuickAddModal {...props} />
    </PrivacyCurtainProvider>
  );
}

describe("QuickAddModal", () => {
  beforeEach(() => {
    createProfileItemActionMock.mockReset();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders nothing when closed", () => {
    const { container } = renderWithMember(ownerMember, {
      open: false,
      onClose: vi.fn(),
    });
    expect(container.innerHTML).toBe("");
  });

  it("allows owner to submit shared and secret categories, shows Vietnamese confirmation, and resets", async () => {
    createProfileItemActionMock.mockResolvedValue({});
    renderWithMember(ownerMember, { open: true, onClose: vi.fn() });

    const memoryLink = screen.getByRole("link", {
      name: /Ghi kỷ niệm kèm ảnh/i,
    });
    expect(memoryLink.getAttribute("href")).toBe("/memories/new");

    const categorySelect = screen.getByLabelText("Nhóm thông tin");
    expect(screen.getByRole("option", { name: "Bí kíp chăm sóc & Dỗ dành" })).toBeTruthy();
    expect(
      screen.getByRole("option", { name: "Quan sát riêng & Chuẩn bị tương lai" })
    ).toBeTruthy();

    fireEvent.change(categorySelect, { target: { value: "care_tips" } });
    expect(
      screen.getByText(/Mục này luôn ở chế độ riêng tư/i)
    ).toBeTruthy();

    const labelInput = screen.getByLabelText("Tên mục") as HTMLInputElement;
    const valueInput = screen.getByLabelText(
      "Nội dung chi tiết"
    ) as HTMLTextAreaElement;

    fireEvent.change(labelInput, { target: { value: "Khi mệt" } });
    fireEvent.change(valueInput, { target: { value: "Pha trà gừng ấm" } });

    fireEvent.click(screen.getByRole("button", { name: "Lưu ghi chú" }));

    await waitFor(() => {
      expect(createProfileItemActionMock).toHaveBeenCalledWith({
        category: "care_tips",
        label: "Khi mệt",
        value: "Pha trà gừng ấm",
        notes: null,
        visibility: "owner_only",
      });
    });

    expect(screen.getByRole("status").textContent).toContain("Đã lưu ghi chú");
    expect(labelInput.value).toBe("");
    expect(valueInput.value).toBe("");
    expect((categorySelect as HTMLSelectElement).value).toBe("food_drink");
  });

  it("hides secret categories and owner-only visibility from partner", async () => {
    createProfileItemActionMock.mockResolvedValue({});
    renderWithMember(partnerMember, { open: true, onClose: vi.fn() });

    expect(
      screen.queryByRole("option", { name: "Bí kíp chăm sóc & Dỗ dành" })
    ).toBeNull();
    expect(
      screen.queryByRole("option", {
        name: "Quan sát riêng & Chuẩn bị tương lai",
      })
    ).toBeNull();
    expect(screen.queryByText(/Chỉ mình tôi/i)).toBeNull();

    fireEvent.change(screen.getByLabelText("Tên mục"), {
      target: { value: "Trà sữa" },
    });
    fireEvent.change(screen.getByLabelText("Nội dung chi tiết"), {
      target: { value: "Ít đường, trân châu trắng" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu ghi chú" }));

    await waitFor(() => {
      expect(createProfileItemActionMock).toHaveBeenCalledWith({
        category: "food_drink",
        label: "Trà sữa",
        value: "Ít đường, trân châu trắng",
        notes: null,
        visibility: "shared",
      });
    });
  });

  it("recovers pending state via try/finally when action throws", async () => {
    createProfileItemActionMock.mockRejectedValue(new Error("Network error"));
    renderWithMember(ownerMember, { open: true, onClose: vi.fn() });

    fireEvent.change(screen.getByLabelText("Tên mục"), {
      target: { value: "Size giày" },
    });
    fireEvent.change(screen.getByLabelText("Nội dung chi tiết"), {
      target: { value: "37" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu ghi chú" }));

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain(
        "Không thể lưu ghi chú lúc này"
      );
    });

    const submitBtn = screen.getByRole("button", {
      name: "Lưu ghi chú",
    }) as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(false);
  });

  it("hides secret categories and owner-only visibility when Privacy Curtain is enabled and submits as shared", async () => {
    window.sessionStorage.setItem("couple_privacy_curtain", "1");
    createProfileItemActionMock.mockResolvedValue({});
    renderWithMember(ownerMember, { open: true, onClose: vi.fn() });

    expect(
      screen.queryByRole("option", { name: "Bí kíp chăm sóc & Dỗ dành" })
    ).toBeNull();
    expect(
      screen.queryByRole("option", {
        name: "Quan sát riêng & Chuẩn bị tương lai",
      })
    ).toBeNull();
    expect(screen.queryByText(/Chỉ mình tôi/i)).toBeNull();
    expect(screen.getByText(/Rèm riêng tư đang bật/i)).toBeTruthy();
    expect(screen.getByText(/Chung hai đứa/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Tên mục"), {
      target: { value: "Món thích" },
    });
    fireEvent.change(screen.getByLabelText("Nội dung chi tiết"), {
      target: { value: "Matcha latte ít đá" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu ghi chú" }));

    await waitFor(() => {
      expect(createProfileItemActionMock).toHaveBeenCalledWith({
        category: "food_drink",
        label: "Món thích",
        value: "Matcha latte ít đá",
        notes: null,
        visibility: "shared",
      });
    });
  });

  it("immediately switches active secret selection to shared when Privacy Curtain is toggled on", async () => {
    createProfileItemActionMock.mockResolvedValue({});
    renderWithMember(ownerMember, { open: true, onClose: vi.fn() }, true);

    fireEvent.change(screen.getByLabelText("Nhóm thông tin"), {
      target: { value: "care_tips" },
    });
    expect(
      screen.getByText(/Mục này luôn ở chế độ riêng tư/i)
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Bật rèm" }));

    expect(
      screen.queryByRole("option", { name: "Bí kíp chăm sóc & Dỗ dành" })
    ).toBeNull();
    expect(screen.queryByText(/Chỉ mình tôi/i)).toBeNull();
    expect(screen.getByText(/Rèm riêng tư đang bật/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Tên mục"), {
      target: { value: "Đồ uống" },
    });
    fireEvent.change(screen.getByLabelText("Nội dung chi tiết"), {
      target: { value: "Trà hoa cúc ấm" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu ghi chú" }));

    await waitFor(() => {
      expect(createProfileItemActionMock).toHaveBeenCalledWith({
        category: "food_drink",
        label: "Đồ uống",
        value: "Trà hoa cúc ấm",
        notes: null,
        visibility: "shared",
      });
    });
  });
});
