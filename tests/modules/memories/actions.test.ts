import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockGetUser,
  mockRevalidatePath,
  mockDeleteMedia,
  mockMemoriesDeleteSelect,
  mockMediaSelectEq,
  mockMilestonesDeleteSelect,
} = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockRevalidatePath: vi.fn(),
  mockDeleteMedia: vi.fn(),
  mockMemoriesDeleteSelect: vi.fn(),
  mockMediaSelectEq: vi.fn(),
  mockMilestonesDeleteSelect: vi.fn(),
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
        };
      }
      if (table === "memories") {
        return {
          delete: () => ({
            eq: () => ({
              select: mockMemoriesDeleteSelect,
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
      throw new Error(`Unexpected table: ${table}`);
    },
  })),
}));

import { deleteMemoryAction } from "@/modules/memories/actions";
import { deleteMilestoneAction } from "@/modules/journey/actions";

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
  });
});
