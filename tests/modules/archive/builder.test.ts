import { describe, expect, it } from "vitest";
import { buildArchiveBundle, buildKeepsakeHtml } from "@/modules/archive/builder";
import type { ArchiveSnapshot } from "@/modules/archive/types";
import type { CoupleArchiveBundle } from "@/modules/archive/types";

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
        title: "Những ngày đầu làm quen",
        subtitle: "Từ quán cà phê góc phố",
        startDate: "2024-05-01",
        endDate: "2024-08-14",
        coverMediaPath: null,
        sortOrder: 1,
      },
      {
        id: "ch-2",
        stage: "dating",
        title: "Chính thức bên nhau",
        subtitle: "Mùa thu đầu tiên",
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
        title: "Ngày tỏ tình dưới mưa",
        eventDate: "2024-08-15",
        description: "Khoảnh khắc cả hai gật đầu.",
        isAnnualRecurring: true,
        visibility: "shared",
        createdBy: "u-owner",
      },
      {
        id: "ms-secret",
        chapterId: "ch-2",
        title: "Kế hoạch cầu hôn bí mật",
        eventDate: "2027-02-14",
        description: "Đặt nhẫn riêng.",
        isAnnualRecurring: false,
        visibility: "owner_only",
        createdBy: "u-owner",
      },
    ],
    memories: [
      {
        id: "mem-1",
        chapterId: "ch-1",
        title: "Ly trà đào đầu tiên",
        content: "Ngồi nói chuyện đến khi quán đóng cửa.",
        happenedAt: "2024-05-12",
        locationName: "Quận 1, TP.HCM",
        latitude: 10.7769,
        longitude: 106.7009,
        mood: "cozy",
        tags: ["cà phê", "lần đầu"],
        visibility: "shared",
        createdBy: "u-owner",
        media: [],
      },
      {
        id: "mem-uncat",
        chapterId: null,
        title: "Buổi tối nấu ăn cùng nhau",
        content: "Món mì Ý hơi mặn nhưng rất vui.",
        happenedAt: "2025-01-10",
        locationName: "Nhà nhỏ",
        latitude: null,
        longitude: null,
        mood: "funny",
        tags: ["bếp"],
        visibility: "shared",
        createdBy: "u-partner",
        media: [],
      },
      {
        id: "mem-secret",
        chapterId: "ch-2",
        title: "Ghi chú riêng chọn quà kỷ niệm",
        content: "Cất kỹ trong ngăn kéo.",
        happenedAt: "2025-02-01",
        locationName: null,
        latitude: null,
        longitude: null,
        mood: "romantic",
        tags: [],
        visibility: "owner_only",
        createdBy: "u-owner",
        media: [],
      },
    ],
    herProfileItems: [
      {
        id: "hp-shared",
        category: "food_drink",
        label: "Đồ uống yêu thích",
        value: "Trà ô long ít đường",
        notes: "Thích uống ấm vào buổi tối",
        visibility: "shared",
        updatedBy: "u-owner",
      },
      {
        id: "hp-secret",
        category: "secret_notes",
        label: "Size nhẫn bí mật",
        value: "Size 11",
        notes: "Đo khi em ngủ",
        visibility: "owner_only",
        updatedBy: "u-owner",
      },
    ],
    careCycle: {
      id: "cc-1",
      lastPeriodStart: "2026-11-18",
      averageCycleDays: 28,
      averagePeriodDays: 5,
      comfortNotes: "Chuẩn bị túi chườm ấm và trà gừng.",
      visibility: "owner_only",
      updatedBy: "u-owner",
    },
    giftIdeas: [
      {
        id: "gf-shared",
        title: "Khăn choàng len",
        description: "Màu kem ấm áp",
        referenceUrl: null,
        estimatedPrice: 650000,
        occasion: "Sinh nhật",
        plannedDate: "2026-09-20",
        status: "gifted",
        giftedAt: "2026-09-20",
        herReaction: "Em đeo suốt tuần",
        visibility: "shared",
        createdBy: "u-owner",
      },
      {
        id: "gf-secret",
        title: "Nhẫn cầu hôn",
        description: "Vàng trắng 18k",
        referenceUrl: null,
        estimatedPrice: 15000000,
        occasion: "Cầu hôn",
        plannedDate: "2027-02-14",
        status: "planned",
        giftedAt: null,
        herReaction: null,
        visibility: "owner_only",
        createdBy: "u-owner",
      },
    ],
    letters: [
      {
        id: "let-unlocked",
        title: "Thư gửi em ngày nắng",
        body: "Cảm ơn em đã luôn kiên nhẫn và dịu dàng.",
        letterType: "reflection",
        unlockAt: null,
        unlockChapterId: null,
        visibility: "shared",
        createdBy: "u-owner",
        createdAt: "2026-06-01T10:00:00.000Z",
        isLocked: false,
      },
      {
        id: "let-locked",
        title: "Viên nang 5 năm",
        body: "Nội dung bí mật chưa tới ngày mở!",
        letterType: "time_capsule",
        unlockAt: "2029-08-15T00:00:00.000Z",
        unlockChapterId: null,
        visibility: "shared",
        createdBy: "u-owner",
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
        createdBy: "u-owner",
        createdAt: "2026-07-01T10:00:00.000Z",
        isLocked: false,
      },
    ],
    bucketItems: [
      {
        id: "bk-done",
        title: "Ngắm bình minh ở Đà Lạt",
        category: "travel",
        description: "Săn mây đồi chè Cầu Đất",
        targetDate: "2026-01-15",
        status: "completed",
        completedAt: "2026-01-16",
        completedMemoryId: "mem-1",
        visibility: "shared",
        createdBy: "u-owner",
      },
      {
        id: "bk-pending",
        title: "Học làm gốm cùng nhau",
        category: "experience",
        description: "Tự tay nặn hai chiếc cốc",
        targetDate: "2027-03-01",
        status: "pending",
        completedAt: null,
        completedMemoryId: null,
        visibility: "shared",
        createdBy: "u-partner",
      },
      {
        id: "bk-secret",
        title: "Đặt tiệc bất ngờ cho em",
        category: "other",
        description: "Mời bạn thân của em",
        targetDate: "2027-09-20",
        status: "pending",
        completedAt: null,
        completedMemoryId: null,
        visibility: "owner_only",
        createdBy: "u-owner",
      },
    ],
  };
}

describe("buildArchiveBundle", () => {
  it("strips owner_only records across all domains and keeps shared records when role is partner", () => {
    const snapshot = makeSnapshot();
    const bundle = buildArchiveBundle({
      ...snapshot,
      role: "partner",
      curtainEnabled: false,
      exportedAt: "2026-12-02",
    });

    expect(bundle.exportedAt).toBe("2026-12-02");
    expect(bundle.spaceTitle).toBe("Chuyện Của Hai Đứa");
    expect(bundle.chapters).toHaveLength(2);
    expect(bundle.milestones.map((m) => m.id)).toEqual(["ms-shared"]);
    expect(bundle.memories.map((m) => m.id)).toEqual(["mem-1", "mem-uncat"]);
    expect(bundle.herProfileItems.map((h) => h.id)).toEqual(["hp-shared"]);
    expect(bundle.careCycle).toBeNull();
    expect(bundle.giftIdeas.map((g) => g.id)).toEqual(["gf-shared"]);
    expect(bundle.letters.map((l) => l.id)).toEqual(["let-unlocked", "let-locked"]);
    expect(bundle.bucketItems.map((b) => b.id)).toEqual(["bk-done", "bk-pending"]);

    const lockedLetter = bundle.letters.find((l) => l.id === "let-locked");
    expect(lockedLetter?.body).toBeNull();

    const unlockedLetter = bundle.letters.find((l) => l.id === "let-unlocked");
    expect(unlockedLetter?.body).toBe("Cảm ơn em đã luôn kiên nhẫn và dịu dàng.");
  });

  it("strips owner_only records and careCycle when curtainEnabled is true even for owner", () => {
    const snapshot = makeSnapshot();
    const bundle = buildArchiveBundle({
      ...snapshot,
      role: "owner",
      curtainEnabled: true,
      exportedAt: "2026-12-02",
    });

    expect(bundle.milestones.map((m) => m.id)).toEqual(["ms-shared"]);
    expect(bundle.memories.map((m) => m.id)).toEqual(["mem-1", "mem-uncat"]);
    expect(bundle.herProfileItems.map((h) => h.id)).toEqual(["hp-shared"]);
    expect(bundle.careCycle).toBeNull();
    expect(bundle.giftIdeas.map((g) => g.id)).toEqual(["gf-shared"]);
    expect(bundle.letters.map((l) => l.id)).toEqual(["let-unlocked", "let-locked"]);
    expect(bundle.bucketItems.map((b) => b.id)).toEqual(["bk-done", "bk-pending"]);

    const lockedLetter = bundle.letters.find((l) => l.id === "let-locked");
    expect(lockedLetter?.body).toBeNull();
  });

  it("includes owner_only records for owner with curtain off, while still redacting locked letter body", () => {
    const snapshot = makeSnapshot();
    const bundle = buildArchiveBundle({
      ...snapshot,
      role: "owner",
      curtainEnabled: false,
      exportedAt: "2026-12-02",
    });

    expect(bundle.milestones).toHaveLength(2);
    expect(bundle.memories).toHaveLength(3);
    expect(bundle.herProfileItems).toHaveLength(2);
    expect(bundle.careCycle?.id).toBe("cc-1");
    expect(bundle.giftIdeas).toHaveLength(2);
    expect(bundle.letters).toHaveLength(3);
    expect(bundle.bucketItems).toHaveLength(3);

    const lockedLetter = bundle.letters.find((l) => l.id === "let-locked");
    expect(lockedLetter?.body).toBeNull();
  });

  it("falls back to default spaceTitle when settings is null", () => {
    const snapshot = makeSnapshot();
    const bundle = buildArchiveBundle({
      ...snapshot,
      settings: null,
      careCycle: null,
      role: "owner",
      curtainEnabled: false,
    });

    expect(bundle.spaceTitle).toBe("Hành Trình Của Chúng Mình");
    expect(bundle.careCycle).toBeNull();
    expect(bundle.exportedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("buildKeepsakeHtml", () => {
  it("escapes HTML/XSS payloads safely and renders editorial palette + print rules", () => {
    const snapshot = makeSnapshot();
    const bundle = buildArchiveBundle({
      ...snapshot,
      role: "partner",
      curtainEnabled: false,
      exportedAt: "2026-12-02",
    });

    const xssBundle: CoupleArchiveBundle = {
      ...bundle,
      spaceTitle: `Hành Trình <script>alert("xss")</script> & 'Mãi Mãi'`,
      memories: [
        {
          ...bundle.memories[0],
          title: `<img src=x onerror="alert(1)"> Kỷ niệm`,
          content: `Nội dung có <b>script</b> & "dấu ngoặc" 'đơn'`,
        },
        bundle.memories[1],
      ],
      letters: [
        {
          ...bundle.letters[0],
          body: `Anh yêu em <script>steal()</script>`,
        },
        {
          // Even if a caller manually passes a locked letter with a body, HTML must not leak it
          ...bundle.letters[1],
          body: "SECRET_SHOULD_NEVER_APPEAR",
          isLocked: true,
        },
      ],
    };

    const html = buildKeepsakeHtml(xssBundle);

    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain('<html lang="vi">');
    expect(html).toContain("#FAF6F0");
    expect(html).toContain("#2D2622");
    expect(html).toContain("#C86D5B");
    expect(html).toContain("#C49A45");
    expect(html).toContain("@media print");

    // XSS escaping
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;");
    expect(html).toContain("&#39;Mãi Mãi&#39;");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");

    // Sealed letter protection
    expect(html).not.toContain("SECRET_SHOULD_NEVER_APPEAR");
    expect(html).toContain("Viên nang 5 năm");

    // Vietnamese sections & content
    expect(html).toContain("Những ngày đầu làm quen");
    expect(html).toContain("Buổi tối nấu ăn cùng nhau");
    expect(html).toContain("Ngày tỏ tình dưới mưa");
    expect(html).toContain("Trà ô long ít đường");
    expect(html).toContain("Thư gửi em ngày nắng");
    expect(html).toContain("Ngắm bình minh ở Đà Lạt");
    expect(html).toContain("Đã hoàn thành");
    expect(html).toContain("Học làm gốm cùng nhau");
  });

  it("formats UTC timestamptz crossing midnight in Asia/Ho_Chi_Minh and sorts memories chronologically across offsets", () => {
    const snapshot = makeSnapshot();
    const bundle = buildArchiveBundle({
      ...snapshot,
      memories: [
        {
          ...snapshot.memories[0],
          id: "mem-later-utc",
          chapterId: "ch-1",
          title: "Kỷ niệm sau (18:00Z = 01:00 VN)",
          happenedAt: "2026-06-01T18:00:00.000Z",
        },
        {
          ...snapshot.memories[0],
          id: "mem-earlier-offset",
          chapterId: "ch-1",
          title: "Kỷ niệm trước (00:30+07:00 = 17:30Z)",
          happenedAt: "2026-06-02T00:30:00+07:00",
        },
      ],
      letters: [
        {
          ...snapshot.letters[0],
          createdAt: "2026-06-01T18:00:00.000Z",
        },
        {
          ...snapshot.letters[1],
          createdAt: "2026-06-01T18:00:00.000Z",
          unlockAt: "2029-08-14T17:00:00.000Z",
        },
      ],
      role: "partner",
      curtainEnabled: false,
      exportedAt: "2026-12-02",
    });

    const html = buildKeepsakeHtml(bundle);

    // Midnight rollover into UTC+7 calendar dates
    expect(html).toContain("2026-06-02");
    expect(html).toContain("Mở khóa vào 2029-08-15");
    expect(html).not.toContain("2026-06-01");
    expect(html).not.toContain("2029-08-14");

    // Chronological order across differing timezone offsets
    const earlierIdx = html.indexOf("Kỷ niệm trước (00:30+07:00 = 17:30Z)");
    const laterIdx = html.indexOf("Kỷ niệm sau (18:00Z = 01:00 VN)");
    expect(earlierIdx).toBeGreaterThan(-1);
    expect(laterIdx).toBeGreaterThan(earlierIdx);
  });
});
