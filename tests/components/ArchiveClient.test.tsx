import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ArchiveClient } from "@/components/archive/ArchiveClient";
import type { ArchiveSnapshot, CoupleArchiveBundle } from "@/modules/archive/types";
import { PrivacyCurtainProvider, usePrivacyCurtain } from "@/modules/auth/context";
import type { CoupleMember } from "@/modules/auth/types";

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

function makeSnapshot(): ArchiveSnapshot {
  return {
    settings: {
      id: "set-1",
      spaceTitle: "Chuyện Của Hai Đứa",
      metDate: "2024-05-01",
      datingStartDate: "2024-08-15",
      engagedDate: null,
      marriedDate: null,
      partnerBirthday: "2000-09-20",
      activeChapterId: "ch-2",
    },
    chapters: [
      {
        id: "ch-1",
        stage: "getting_to_know",
        title: "Những ngày đầu",
        subtitle: "Quán cà phê nhỏ",
        startDate: "2024-05-01",
        endDate: "2024-08-14",
        coverMediaPath: null,
        sortOrder: 1,
      },
      {
        id: "ch-2",
        stage: "dating",
        title: "Chính thức bên nhau",
        subtitle: null,
        startDate: "2024-08-15",
        endDate: null,
        coverMediaPath: null,
        sortOrder: 2,
      },
    ],
    milestones: [
      {
        id: "ms-shared",
        chapterId: "ch-2",
        title: "Ngày tỏ tình",
        eventDate: "2024-08-15",
        description: "Dưới cơn mưa chiều.",
        isAnnualRecurring: true,
        visibility: "shared",
        createdBy: "owner-1",
      },
      {
        id: "ms-secret",
        chapterId: "ch-2",
        title: "Kế hoạch cầu hôn bí mật",
        eventDate: "2027-02-14",
        description: "Đặt nhẫn riêng.",
        isAnnualRecurring: false,
        visibility: "owner_only",
        createdBy: "owner-1",
      },
    ],
    memories: [
      {
        id: "mem-1",
        chapterId: "ch-1",
        title: "Ly trà đào đầu tiên",
        content: "Nói chuyện đến tối muộn.",
        happenedAt: "2024-05-12",
        locationName: "Quận 1",
        latitude: 10.7769,
        longitude: 106.7009,
        mood: "cozy",
        tags: ["cà phê"],
        visibility: "shared",
        createdBy: "owner-1",
        media: [],
      },
      {
        id: "mem-secret",
        chapterId: "ch-2",
        title: "Ghi chú chọn nhẫn bí mật",
        content: "Cất kỹ trong ngăn kéo.",
        happenedAt: "2026-11-20",
        locationName: null,
        latitude: null,
        longitude: null,
        mood: "romantic",
        tags: [],
        visibility: "owner_only",
        createdBy: "owner-1",
        media: [],
      },
    ],
    herProfileItems: [
      {
        id: "hp-shared",
        category: "food_drink",
        label: "Đồ uống",
        value: "Trà ô long ít đường",
        notes: null,
        visibility: "shared",
        updatedBy: "owner-1",
      },
      {
        id: "hp-secret",
        category: "secret_notes",
        label: "Size nhẫn bí mật",
        value: "Size 11",
        notes: "Giữ bí mật",
        visibility: "owner_only",
        updatedBy: "owner-1",
      },
    ],
    careCycle: {
      id: "cc-1",
      lastPeriodStart: "2026-11-18",
      averageCycleDays: 28,
      averagePeriodDays: 5,
      comfortNotes: "Trà gừng ấm.",
      visibility: "owner_only",
      updatedBy: "owner-1",
    },
    giftIdeas: [
      {
        id: "gf-shared",
        title: "Khăn choàng len",
        description: "Màu kem",
        referenceUrl: null,
        estimatedPrice: 650000,
        occasion: "Sinh nhật",
        plannedDate: "2026-09-20",
        status: "gifted",
        giftedAt: "2026-09-20",
        herReaction: "Rất thích",
        visibility: "shared",
        createdBy: "owner-1",
      },
      {
        id: "gf-secret",
        title: "Nhẫn bất ngờ",
        description: "Vàng trắng",
        referenceUrl: null,
        estimatedPrice: 12000000,
        occasion: "Cầu hôn",
        plannedDate: "2027-02-14",
        status: "planned",
        giftedAt: null,
        herReaction: null,
        visibility: "owner_only",
        createdBy: "owner-1",
      },
    ],
    letters: [
      {
        id: "let-unlocked",
        title: "Thư ngày nắng",
        body: "Cảm ơn em đã luôn bên anh.",
        letterType: "reflection",
        unlockAt: null,
        unlockChapterId: null,
        visibility: "shared",
        createdBy: "owner-1",
        createdAt: "2026-06-01T10:00:00.000Z",
        isLocked: false,
      },
      {
        id: "let-locked",
        title: "Viên nang 5 năm",
        body: "Bí mật chưa mở khóa!",
        letterType: "time_capsule",
        unlockAt: "2029-08-15T00:00:00.000Z",
        unlockChapterId: null,
        visibility: "shared",
        createdBy: "owner-1",
        createdAt: "2026-08-15T10:00:00.000Z",
        isLocked: true,
      },
      {
        id: "let-secret",
        title: "Nhật ký riêng của anh",
        body: "Suy nghĩ riêng tư.",
        letterType: "reflection",
        unlockAt: null,
        unlockChapterId: null,
        visibility: "owner_only",
        createdBy: "owner-1",
        createdAt: "2026-07-01T10:00:00.000Z",
        isLocked: false,
      },
    ],
    bucketItems: [
      {
        id: "bk-shared",
        title: "Ngắm bình minh Đà Lạt",
        category: "travel",
        description: "Đồi chè Cầu Đất",
        targetDate: "2026-01-15",
        status: "completed",
        completedAt: "2026-01-16",
        completedMemoryId: "mem-1",
        visibility: "shared",
        createdBy: "owner-1",
      },
      {
        id: "bk-secret",
        title: "Đặt tiệc bất ngờ",
        category: "other",
        description: "Mời bạn thân của em",
        targetDate: "2027-09-20",
        status: "pending",
        completedAt: null,
        completedMemoryId: null,
        visibility: "owner_only",
        createdBy: "owner-1",
      },
    ],
  };
}

function CurtainToggleHelper() {
  const { curtainEnabled, toggleCurtain } = usePrivacyCurtain();
  return (
    <button type="button" onClick={toggleCurtain}>
      {curtainEnabled ? "Tắt rèm" : "Bật rèm"}
    </button>
  );
}

function renderArchiveClient({
  member = ownerMember,
  snapshot = makeSnapshot(),
  exportedAtIso = "2026-12-02",
  withCurtainToggle = false,
}: {
  member?: CoupleMember;
  snapshot?: ArchiveSnapshot;
  exportedAtIso?: string;
  withCurtainToggle?: boolean;
} = {}) {
  return render(
    <PrivacyCurtainProvider member={member}>
      {withCurtainToggle && <CurtainToggleHelper />}
      <ArchiveClient snapshot={snapshot} exportedAtIso={exportedAtIso} />
    </PrivacyCurtainProvider>
  );
}

function getStatCount(key: string): string {
  const card = screen.getByTestId(`archive-stat-${key}`);
  const dd = card.querySelector("dd");
  return dd?.textContent?.trim() ?? "";
}

describe("ArchiveClient", () => {
  const createdBlobs: Blob[] = [];
  let createObjectURLMock: ReturnType<typeof vi.fn>;
  let revokeObjectURLMock: ReturnType<typeof vi.fn>;
  let anchorClickMock: ReturnType<typeof vi.spyOn>;
  let downloadedFiles: Array<{ href: string; download: string }>;

  beforeEach(() => {
    window.sessionStorage.clear();
    createdBlobs.length = 0;
    downloadedFiles = [];

    createObjectURLMock = vi.fn((blob: Blob) => {
      createdBlobs.push(blob);
      return `blob:mock-${createdBlobs.length}`;
    });
    revokeObjectURLMock = vi.fn();

    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      writable: true,
      value: createObjectURLMock,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      writable: true,
      value: revokeObjectURLMock,
    });

    anchorClickMock = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        downloadedFiles.push({
          href: this.href,
          download: this.download,
        });
      });
  });

  afterEach(() => {
    anchorClickMock.mockRestore();
    vi.restoreAllMocks();
    cleanup();
  });

  it("updates summary counts dynamically for owner, Privacy Curtain, and partner", () => {
    const { unmount } = renderArchiveClient({
      member: ownerMember,
      withCurtainToggle: true,
    });

    // Owner with curtain OFF: includes owner_only items (unlocked letters = let-unlocked + let-secret = 2)
    expect(getStatCount("chapters")).toBe("2");
    expect(getStatCount("milestones")).toBe("2");
    expect(getStatCount("memories")).toBe("2");
    expect(getStatCount("her-profile")).toBe("2");
    expect(getStatCount("gifts")).toBe("2");
    expect(getStatCount("letters")).toBe("2");
    expect(getStatCount("bucket-list")).toBe("2");
    expect(screen.getByTestId("archive-stat-her-profile").textContent).toContain(
      "Kèm chu kỳ chăm sóc"
    );
    expect(screen.queryByRole("status")).toBeNull();

    // Enable Privacy Curtain -> owner_only items excluded and notice appears
    fireEvent.click(screen.getByRole("button", { name: "Bật rèm" }));

    expect(screen.getByRole("status").textContent).toContain("Rèm riêng tư đang bật");
    expect(screen.getByRole("status").textContent).toContain("owner_only");
    expect(getStatCount("chapters")).toBe("2");
    expect(getStatCount("milestones")).toBe("1");
    expect(getStatCount("memories")).toBe("1");
    expect(getStatCount("her-profile")).toBe("1");
    expect(getStatCount("gifts")).toBe("1");
    expect(getStatCount("letters")).toBe("1");
    expect(getStatCount("bucket-list")).toBe("1");
    expect(
      screen.getByTestId("archive-stat-her-profile").textContent
    ).not.toContain("Kèm chu kỳ chăm sóc");

    unmount();

    // Partner view: owner_only excluded, no owner Privacy Curtain notice
    renderArchiveClient({ member: partnerMember });
    expect(screen.queryByRole("status")).toBeNull();
    expect(getStatCount("chapters")).toBe("2");
    expect(getStatCount("milestones")).toBe("1");
    expect(getStatCount("memories")).toBe("1");
    expect(getStatCount("her-profile")).toBe("1");
    expect(getStatCount("gifts")).toBe("1");
    expect(getStatCount("letters")).toBe("1");
    expect(getStatCount("bucket-list")).toBe("1");
  });

  it("downloads privacy-filtered JSON backup with expected filename and redactions", async () => {
    renderArchiveClient({
      member: ownerMember,
      withCurtainToggle: true,
    });

    // Enable Privacy Curtain before exporting
    fireEvent.click(screen.getByRole("button", { name: "Bật rèm" }));
    fireEvent.click(screen.getByRole("button", { name: "Tải bản sao lưu JSON" }));

    expect(createObjectURLMock).toHaveBeenCalledTimes(1);
    expect(revokeObjectURLMock).toHaveBeenCalledWith("blob:mock-1");
    expect(downloadedFiles).toEqual([
      {
        href: "blob:mock-1",
        download: "hanh-trinh-archive-2026-12-02.json",
      },
    ]);

    const blob = createdBlobs[0];
    expect(blob.type).toBe("application/json;charset=utf-8");
    const parsed = JSON.parse(await blob.text()) as CoupleArchiveBundle;

    expect(parsed.exportedAt).toBe("2026-12-02");
    expect(parsed.spaceTitle).toBe("Chuyện Của Hai Đứa");
    expect(parsed.careCycle).toBeNull();
    expect(parsed.milestones.map((m) => m.id)).toEqual(["ms-shared"]);
    expect(parsed.memories.map((m) => m.id)).toEqual(["mem-1"]);
    expect(parsed.herProfileItems.map((h) => h.id)).toEqual(["hp-shared"]);
    expect(parsed.giftIdeas.map((g) => g.id)).toEqual(["gf-shared"]);
    expect(parsed.bucketItems.map((b) => b.id)).toEqual(["bk-shared"]);
    expect(parsed.letters.map((l) => l.id)).toEqual(["let-unlocked", "let-locked"]);
    expect(parsed.letters.find((l) => l.id === "let-locked")?.body).toBeNull();
  });

  it("opens Keepsake HTML in a new tab, handles popup-blocked fallback, and supports direct HTML download", async () => {
    const fakePopup: { opener: unknown } = { opener: window };
    const openSpy = vi
      .spyOn(window, "open")
      .mockReturnValueOnce(fakePopup as unknown as Window)
      .mockReturnValueOnce(null);

    renderArchiveClient({ member: partnerMember });

    // 1. Successful popup open
    fireEvent.click(
      screen.getByRole("button", { name: "Mở Sách kỷ niệm để In / Lưu PDF" })
    );

    expect(openSpy).toHaveBeenCalledWith("blob:mock-1", "_blank");
    expect(fakePopup.opener).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();

    const openedHtml = await createdBlobs[0].text();
    expect(createdBlobs[0].type).toBe("text/html;charset=utf-8");
    expect(openedHtml).toContain("Chuyện Của Hai Đứa — Sách Kỷ Niệm");
    expect(openedHtml).toContain("Ly trà đào đầu tiên");
    expect(openedHtml).not.toContain("Ghi chú chọn nhẫn bí mật");
    expect(openedHtml).not.toContain("Bí mật chưa mở khóa!");

    // 2. Blocked popup -> revokes URL and shows Vietnamese fallback notice
    fireEvent.click(
      screen.getByRole("button", { name: "Mở Sách kỷ niệm để In / Lưu PDF" })
    );
    expect(revokeObjectURLMock).toHaveBeenCalledWith("blob:mock-2");
    expect(screen.getByRole("alert").textContent).toContain(
      "Trình duyệt đang chặn cửa sổ bật lên"
    );

    // 3. Direct HTML download for mobile / blocked popups
    fireEvent.click(
      screen.getByRole("button", { name: "Tải Sách kỷ niệm (.html)" })
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(downloadedFiles).toEqual([
      {
        href: "blob:mock-3",
        download: "sach-ky-niem-2026-12-02.html",
      },
    ]);
    expect(revokeObjectURLMock).toHaveBeenCalledWith("blob:mock-3");
    const downloadedHtml = await createdBlobs[2].text();
    expect(downloadedHtml).toContain("Ngắm bình minh Đà Lạt");
    expect(downloadedHtml).not.toContain("Đặt tiệc bất ngờ");
  });
});
