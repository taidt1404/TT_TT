import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LettersClient } from "@/components/letters/LettersClient";
import {
  PrivacyCurtainProvider,
  usePrivacyCurtain,
} from "@/modules/auth/context";
import type { CoupleMember } from "@/modules/auth/types";
import type { Chapter } from "@/modules/journey/types";
import type { LetterItem } from "@/modules/letters/types";

const routerRefreshMock = vi.fn();
const createLetterActionMock = vi.fn();
const updateLetterActionMock = vi.fn();
const deleteLetterActionMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: routerRefreshMock,
  }),
}));

vi.mock("@/modules/letters/actions", () => ({
  createLetterAction: (...args: unknown[]) => createLetterActionMock(...args),
  updateLetterAction: (...args: unknown[]) => updateLetterActionMock(...args),
  deleteLetterAction: (...args: unknown[]) => deleteLetterActionMock(...args),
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

const sampleChapters: Chapter[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    stage: "dating",
    title: "Yêu nhau",
    subtitle: null,
    startDate: "2025-01-01",
    endDate: null,
    coverMediaPath: null,
    sortOrder: 1,
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    stage: "married",
    title: "Về chung nhà",
    subtitle: null,
    startDate: "2027-01-01",
    endDate: null,
    coverMediaPath: null,
    sortOrder: 2,
  },
];

const sampleLetters: LetterItem[] = [
  {
    id: "letter-secret",
    title: "Tâm sự đêm khuya của anh",
    body: "Anh muốn giữ riêng cảm xúc hôm nay lại cho mình.",
    letterType: "reflection",
    unlockAt: null,
    unlockChapterId: null,
    visibility: "owner_only",
    createdBy: "owner-1",
    createdAt: "2026-12-01T14:30:00Z",
    isLocked: false,
  },
  {
    id: "letter-sealed-date",
    title: "Thư Giáng Sinh 2026",
    body: "Bí mật Giáng Sinh sẽ mở vào ngày lễ.",
    letterType: "time_capsule",
    unlockAt: "2026-12-25T02:00:00Z", // 09:00 +07:00 on 25/12/2026
    unlockChapterId: null,
    visibility: "shared",
    createdBy: "owner-1",
    createdAt: "2026-11-20T05:00:00Z",
    isLocked: true,
  },
  {
    id: "letter-sealed-chapter",
    title: "Gửi ngày về chung nhà",
    body: null,
    letterType: "time_capsule",
    unlockAt: null,
    unlockChapterId: "22222222-2222-4222-8222-222222222222",
    visibility: "shared",
    createdBy: "owner-1",
    createdAt: "2026-11-25T05:00:00Z",
    isLocked: true,
  },
  {
    id: "letter-unlocked-shared",
    title: "Lời cảm ơn đầu tiên",
    body: "Cảm ơn em đã luôn bên anh những ngày qua.",
    letterType: "reflection",
    unlockAt: null,
    unlockChapterId: null,
    visibility: "shared",
    createdBy: "partner-1",
    createdAt: "2026-11-15T10:15:00Z",
    isLocked: false,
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

function renderLettersClient({
  member = ownerMember,
  letters = sampleLetters,
  chapters = sampleChapters,
  todayIso = "2026-12-01",
  withCurtainToggle = false,
}: {
  member?: CoupleMember;
  letters?: LetterItem[];
  chapters?: Chapter[];
  todayIso?: string;
  withCurtainToggle?: boolean;
} = {}) {
  return render(
    <PrivacyCurtainProvider member={member}>
      {withCurtainToggle && <CurtainToggleHelper />}
      <LettersClient
        letters={letters}
        chapters={chapters}
        todayIso={todayIso}
      />
    </PrivacyCurtainProvider>
  );
}

describe("LettersClient", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    routerRefreshMock.mockReset();
    createLetterActionMock.mockReset();
    updateLetterActionMock.mockReset();
    deleteLetterActionMock.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("enforces 2-layer Privacy Curtain gating and resets secret tab to all when curtain turns on", () => {
    const { unmount } = renderLettersClient({
      member: ownerMember,
      withCurtainToggle: true,
    });

    const allTab = screen.getByRole("tab", { name: "Tất cả" });
    const capsuleTab = screen.getByRole("tab", {
      name: /Hộp thư Tương lai/i,
    });
    const secretTab = screen.getByRole("tab", { name: /Tâm sự riêng/i });

    expect(allTab).toBeTruthy();
    expect(capsuleTab).toBeTruthy();
    expect(secretTab).toBeTruthy();

    // Switch to secret tab
    fireEvent.click(secretTab);
    expect(secretTab.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText("Tâm sự đêm khuya của anh")).toBeTruthy();
    expect(screen.queryByText("Lời cảm ơn đầu tiên")).toBeNull();

    // Turn Privacy Curtain ON -> hides secret tab, hides owner_only letters, resets tab to "all"
    fireEvent.click(screen.getByRole("button", { name: "Bật rèm" }));

    expect(screen.queryByRole("tab", { name: /Tâm sự riêng/i })).toBeNull();
    expect(screen.queryByText("Tâm sự đêm khuya của anh")).toBeNull();
    expect(screen.getByText("Lời cảm ơn đầu tiên")).toBeTruthy();
    expect(
      screen.getByRole("tab", { name: "Tất cả" }).getAttribute("aria-selected")
    ).toBe("true");
    // While curtain is ON, owner's own sealed capsule must NOT show preview or body
    expect(screen.queryByText("Bí mật Giáng Sinh sẽ mở vào ngày lễ.")).toBeNull();
    expect(screen.queryByText("Xem trước nội dung")).toBeNull();

    // Turn Privacy Curtain OFF -> stays on "all" tab
    fireEvent.click(screen.getByRole("button", { name: "Tắt rèm" }));
    expect(
      screen.getByRole("tab", { name: "Tất cả" }).getAttribute("aria-selected")
    ).toBe("true");
    expect(screen.getByText("Tâm sự đêm khuya của anh")).toBeTruthy();

    unmount();

    // Partner view: no secret tab, no owner_only letters
    renderLettersClient({ member: partnerMember });
    expect(screen.queryByRole("tab", { name: /Tâm sự riêng/i })).toBeNull();
    expect(screen.queryByText("Tâm sự đêm khuya của anh")).toBeNull();
    expect(screen.getByText("Lời cảm ơn đầu tiên")).toBeTruthy();
  });

  it("renders sealed time capsule with countdown and chapter name without body for partner, and allows owner preview", () => {
    const { unmount } = renderLettersClient({
      member: partnerMember,
      todayIso: "2026-12-01",
    });

    // Partner sees sealed envelopes with Asia/Ho_Chi_Minh date, countdown & chapter, NO body
    expect(screen.getByText("Thư Giáng Sinh 2026")).toBeTruthy();
    expect(screen.getByText(/09:00 · 25\/12\/2026/)).toBeTruthy();
    expect(screen.getByText("Mở khóa sau 24 ngày")).toBeTruthy();
    expect(screen.queryByText("Bí mật Giáng Sinh sẽ mở vào ngày lễ.")).toBeNull();

    expect(screen.getByText("Gửi ngày về chung nhà")).toBeTruthy();
    expect(screen.getByText("Mở khóa ở Chương: Về chung nhà")).toBeTruthy();

    // Unlocked letter shows Asia/Ho_Chi_Minh created date & body
    expect(screen.getByText(/17:15 · 15\/11\/2026/)).toBeTruthy();
    expect(
      screen.getByText("Cảm ơn em đã luôn bên anh những ngày qua.")
    ).toBeTruthy();

    // Filter tab: Hộp thư Tương lai
    fireEvent.click(
      screen.getByRole("tab", { name: /Hộp thư Tương lai/i })
    );
    expect(screen.getByText("Thư Giáng Sinh 2026")).toBeTruthy();
    expect(screen.queryByText("Lời cảm ơn đầu tiên")).toBeNull();

    unmount();

    // Owner view (curtain OFF): sees "Đang niêm phong với cô ấy" badge and can preview own sealed capsule
    renderLettersClient({ member: ownerMember, todayIso: "2026-12-01" });
    expect(screen.getAllByText("Đang niêm phong với cô ấy")).toHaveLength(2);
    expect(screen.queryByText("Bí mật Giáng Sinh sẽ mở vào ngày lễ.")).toBeNull();

    const previewButtons = screen.getAllByRole("button", {
      name: "Xem trước nội dung",
    });
    fireEvent.click(previewButtons[0]);
    expect(screen.getByText("Bí mật Giáng Sinh sẽ mở vào ngày lễ.")).toBeTruthy();
  });

  it("creates a time_capsule letter with +07:00 ISO timestamp and deletes an unlocked letter", async () => {
    createLetterActionMock
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce({});
    deleteLetterActionMock.mockResolvedValue({});

    renderLettersClient({ member: ownerMember, todayIso: "2026-12-01" });

    // 1. Open create form & create time_capsule
    fireEvent.click(screen.getByRole("button", { name: "Viết thư mới" }));
    fireEvent.change(screen.getByLabelText("Tiêu đề thư"), {
      target: { value: "Thư năm mới 2027" },
    });
    fireEvent.change(screen.getByLabelText("Loại thư"), {
      target: { value: "time_capsule" },
    });
    fireEvent.change(
      screen.getByLabelText("Thời điểm mở khóa (giờ Việt Nam)"),
      {
        target: { value: "2027-01-01T08:30" },
      }
    );
    fireEvent.change(screen.getByLabelText("Hoặc mở khóa ở Chương"), {
      target: { value: "22222222-2222-4222-8222-222222222222" },
    });
    fireEvent.change(screen.getByLabelText("Nội dung bức thư"), {
      target: { value: "Chúc mừng năm mới hai đứa mình." },
    });

    // First attempt fails -> recovers via try/finally & displays role="alert"
    fireEvent.click(screen.getByRole("button", { name: "Gửi thư" }));
    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain(
        "Không thể lưu bức thư lúc này"
      );
    });
    const submitBtn = screen.getByRole("button", {
      name: "Gửi thư",
    }) as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(false);

    // Retry succeeds with +07:00 ISO timestamp
    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(createLetterActionMock).toHaveBeenLastCalledWith({
        title: "Thư năm mới 2027",
        body: "Chúc mừng năm mới hai đứa mình.",
        letterType: "time_capsule",
        unlockAt: "2027-01-01T08:30:00+07:00",
        unlockChapterId: "22222222-2222-4222-8222-222222222222",
        visibility: "shared",
      });
    });
    expect(routerRefreshMock).toHaveBeenCalled();

    // 2. Delete unlocked letter
    fireEvent.click(screen.getByLabelText("Xóa Lời cảm ơn đầu tiên"));
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận xóa" }));

    await waitFor(() => {
      expect(deleteLetterActionMock).toHaveBeenCalledWith(
        "letter-unlocked-shared"
      );
    });
    expect(routerRefreshMock).toHaveBeenCalledTimes(2);
  });

  it("allows partner to preview, edit, and delete her own future time_capsule while keeping owner's capsule sealed", async () => {
    updateLetterActionMock.mockResolvedValue({});
    deleteLetterActionMock.mockResolvedValue({});

    const lettersWithPartnerCapsule: LetterItem[] = [
      ...sampleLetters,
      {
        id: "letter-partner-capsule",
        title: "Thư em gửi kỷ niệm 2 năm",
        body: "Em mong ngày này sẽ thật đặc biệt.",
        letterType: "time_capsule",
        unlockAt: "2027-05-01T02:00:00Z",
        unlockChapterId: null,
        visibility: "shared",
        createdBy: "partner-1",
        createdAt: "2026-12-01T10:00:00Z",
        isLocked: true,
      },
    ];

    renderLettersClient({
      member: partnerMember,
      letters: lettersWithPartnerCapsule,
      todayIso: "2026-12-01",
    });

    // Owner's future capsules remain sealed to partner (no preview/edit/delete, no body)
    expect(screen.queryByText("Bí mật Giáng Sinh sẽ mở vào ngày lễ.")).toBeNull();
    expect(screen.queryByLabelText("Chỉnh sửa Thư Giáng Sinh 2026")).toBeNull();
    expect(screen.queryByLabelText("Xóa Thư Giáng Sinh 2026")).toBeNull();

    // Partner's own future capsule shows recipient-sealed badge and allows preview
    expect(screen.getByText("Đang niêm phong với người nhận")).toBeTruthy();
    expect(screen.queryByText("Em mong ngày này sẽ thật đặc biệt.")).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: "Xem trước nội dung" })
    );
    expect(screen.getByText("Em mong ngày này sẽ thật đặc biệt.")).toBeTruthy();

    // Partner can edit her own future capsule
    fireEvent.click(screen.getByLabelText("Chỉnh sửa Thư em gửi kỷ niệm 2 năm"));
    fireEvent.change(screen.getByLabelText("Tiêu đề thư"), {
      target: { value: "Thư em gửi kỷ niệm 2 năm (đã sửa)" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));

    await waitFor(() => {
      expect(updateLetterActionMock).toHaveBeenCalledWith(
        "letter-partner-capsule",
        {
          title: "Thư em gửi kỷ niệm 2 năm (đã sửa)",
          body: "Em mong ngày này sẽ thật đặc biệt.",
          letterType: "time_capsule",
          unlockAt: "2027-05-01T09:00:00+07:00",
          unlockChapterId: null,
          visibility: "shared",
        }
      );
    });
    expect(routerRefreshMock).toHaveBeenCalledTimes(1);

    // Partner can delete her own future capsule
    fireEvent.click(screen.getByLabelText("Xóa Thư em gửi kỷ niệm 2 năm"));
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận xóa" }));

    await waitFor(() => {
      expect(deleteLetterActionMock).toHaveBeenCalledWith(
        "letter-partner-capsule"
      );
    });
    expect(routerRefreshMock).toHaveBeenCalledTimes(2);
  });
});
