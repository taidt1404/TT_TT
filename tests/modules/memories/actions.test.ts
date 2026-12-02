import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockGetUser,
  mockRevalidatePath,
  mockDeleteMedia,
  mockMemoriesDeleteSelect,
  mockMemoriesUpdateSelect,
  mockMediaSelectEq,
  mockMediaDeleteEq,
  mockMediaInsert,
  mockMilestonesDeleteSelect,
  mockChaptersUpdateSelect,
} = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockRevalidatePath: vi.fn(),
  mockDeleteMedia: vi.fn(),
  mockMemoriesDeleteSelect: vi.fn(),
  mockMemoriesUpdateSelect: vi.fn(),
  mockMediaSelectEq: vi.fn(),
  mockMediaDeleteEq: vi.fn(),
  mockMediaInsert: vi.fn(),
  mockMilestonesDeleteSelect: vi.fn(),
  mockChaptersUpdateSelect: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: mockRevalidatePath,
}));

vi.mock("@/modules/memories/storage/supabase-adapter", () => ({
  SupabaseStorageAdapter: class {
    deleteMedia = mockDeleteMedia;
  },
}));

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: (table: string) => {
      if (table === "memory_media") {
        return {
          select: () => ({
            eq: mockMediaSelectEq,
          }),
          delete: () => ({
            eq: mockMediaDeleteEq,
          }),
          insert: mockMediaInsert,
        };
      }
      if (table === "memories") {
        return {
          delete: () => ({
            eq: () => ({
              select: mockMemoriesDeleteSelect,
            }),
          }),
          update: () => ({
            eq: () => ({
              select: mockMemoriesUpdateSelect,
            }),
          }),
        };
      }
      if (table === "milestones") {
        return {
          delete: () => ({
            eq: () => ({
              select: mockMilestonesDeleteSelect,
            }),
          }),
        };
      }
      if (table === "chapters") {
        return {
          update: () => ({
            eq: () => ({
              select: mockChaptersUpdateSelect,
            }),
          }),
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    },
  })),
}));

import { deleteMemoryAction, updateMemoryAction } from "@/modules/memories/actions";
import { deleteMilestoneAction, updateChapterAction } from "@/modules/journey/actions";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("delete actions guardrails", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects invalid UUID without querying Supabase", async () => {
    const resMem = await deleteMemoryAction("bad-id");
    expect(resMem.error).toBe("Mã định danh không hợp lệ.");

    const resMs = await deleteMilestoneAction("bad-id");
    expect(resMs.error).toBe("Mã định danh không hợp lệ.");
    expect(mockGetUser).not.toHaveBeenCalled();
  });

  it("returns error when session is missing", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    const resMem = await deleteMemoryAction(VALID_UUID);
    expect(resMem.error).toBe("Phiên đăng nhập đã hết hạn.");

    const resMs = await deleteMilestoneAction(VALID_UUID);
    expect(resMs.error).toBe("Phiên đăng nhập đã hết hạn.");
  });

  it("returns error on 0-row delete and does not delete storage media", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockMediaSelectEq.mockResolvedValue({ data: [{ storage_path: "u1/a.webp" }] });
    mockMemoriesDeleteSelect.mockResolvedValue({ data: [], error: null });
    mockMilestonesDeleteSelect.mockResolvedValue({ data: [], error: null });

    const resMem = await deleteMemoryAction(VALID_UUID);
    expect(resMem.error).toBe("Không tìm thấy mục cần xóa hoặc bạn không có quyền xóa.");
    expect(mockDeleteMedia).not.toHaveBeenCalled();

    const resMs = await deleteMilestoneAction(VALID_UUID);
    expect(resMs.error).toBe("Không tìm thấy mục cần xóa hoặc bạn không có quyền xóa.");
    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });

  it("deletes storage media and revalidates when row is deleted", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
    mockMediaSelectEq.mockResolvedValue({ data: [{ storage_path: "u1/a.webp" }] });
    mockMemoriesDeleteSelect.mockResolvedValue({ data: [{ id: VALID_UUID }], error: null });

    const resMem = await deleteMemoryAction(VALID_UUID);
    expect(resMem.error).toBeUndefined();
    expect(mockDeleteMedia).toHaveBeenCalledWith(["u1/a.webp"]);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/timeline");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/bucket-map");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/archive");
  });
});

describe("update actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("updates chapter stage and title cleanly", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "owner-1" } } });
    mockChaptersUpdateSelect.mockResolvedValue({ data: [{ id: VALID_UUID }], error: null });

    const res = await updateChapterAction(VALID_UUID, {
      stage: "getting_to_know",
      title: "Chương 1: Mới quen",
      startDate: "2026-08-15",
    });

    expect(res.error).toBeUndefined();
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/settings");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/letters");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/archive");
  });

  it("returns error when chapter update is blocked by RLS (0 rows)", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "partner-1" } } });
    mockChaptersUpdateSelect.mockResolvedValue({ data: [], error: null });

    const res = await updateChapterAction(VALID_UUID, {
      stage: "getting_to_know",
      title: "Chương 1: Mới quen",
      startDate: "2026-08-15",
    });

    expect(res.error).toBe("Không thể cập nhật Chương (chỉ chủ sở hữu mới có quyền).");
  });

  it("updates memory and cleans up only removed storage images", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "owner-1" } } });
    mockMediaSelectEq.mockResolvedValue({
      data: [{ storage_path: "u1/old.webp" }, { storage_path: "u1/keep.webp" }],
    });
    mockMemoriesUpdateSelect.mockResolvedValue({ data: [{ id: VALID_UUID }], error: null });
    mockMediaDeleteEq.mockResolvedValue({ error: null });
    mockMediaInsert.mockResolvedValue({ error: null });

    const res = await updateMemoryAction(VALID_UUID, {
      title: "Cú sốc đầu tiên",
      content: "Nội dung đã sửa",
      happenedAt: "2026-08-15T11:31:00.000Z",
      visibility: "shared",
      media: [{ mediaType: "image", storagePath: "u1/keep.webp", caption: "Giữ lại" }],
    });

    expect(res.error).toBeUndefined();
    expect(mockDeleteMedia).toHaveBeenCalledWith(["u1/old.webp"]);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/bucket-map");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/archive");
    expect(mockRevalidatePath).toHaveBeenCalledWith(`/memories/${VALID_UUID}`);
  });
});
