import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetUser, mockRevalidatePath, mockUpdateSelect, mockDeleteSelect } =
  vi.hoisted(() => ({
    mockGetUser: vi.fn(),
    mockRevalidatePath: vi.fn(),
    mockUpdateSelect: vi.fn(),
    mockDeleteSelect: vi.fn(),
  }));

vi.mock("next/cache", () => ({ revalidatePath: mockRevalidatePath }));
vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: () => ({
      update: () => ({ eq: () => ({ select: mockUpdateSelect }) }),
      delete: () => ({ eq: () => ({ select: mockDeleteSelect }) }),
    }),
  })),
}));

import { deleteGiftIdeaAction, updateGiftIdeaAction } from "@/modules/gifts/actions";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("gifts actions guardrails", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects invalid UUID and 0-row delete/update", async () => {
    expect((await deleteGiftIdeaAction("bad")).error).toBe("Mã định danh không hợp lệ.");

    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockUpdateSelect.mockResolvedValue({ data: [], error: null });
    mockDeleteSelect.mockResolvedValue({ data: [], error: null });

    expect((await updateGiftIdeaAction(VALID_UUID, { title: "Hoa" })).error).toBe(
      "Không tìm thấy mục cần sửa hoặc bạn không có quyền sửa."
    );
    expect((await deleteGiftIdeaAction(VALID_UUID)).error).toBe(
      "Không tìm thấy mục cần xóa hoặc bạn không có quyền xóa."
    );
  });
});
