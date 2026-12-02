import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockGetUser,
  mockRevalidatePath,
  mockInsert,
  mockUpdate,
  mockUpdateSelect,
  mockDeleteSelect,
} = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockRevalidatePath: vi.fn(),
  mockInsert: vi.fn(),
  mockUpdate: vi.fn(),
  mockUpdateSelect: vi.fn(),
  mockDeleteSelect: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mockRevalidatePath }));
vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: () => ({
      insert: mockInsert,
      update: (payload: unknown) => {
        mockUpdate(payload);
        return { eq: () => ({ select: mockUpdateSelect }) };
      },
      delete: () => ({ eq: () => ({ select: mockDeleteSelect }) }),
    }),
  })),
}));

import {
  createGiftIdeaAction,
  deleteGiftIdeaAction,
  updateGiftIdeaAction,
} from "@/modules/gifts/actions";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("gifts actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects unauthenticated requests for create, update, and delete", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    expect((await createGiftIdeaAction({ title: "Hoa" })).error).toBe(
      "Phiên đăng nhập đã hết hạn."
    );
    expect((await updateGiftIdeaAction(VALID_UUID, { title: "Hoa" })).error).toBe(
      "Phiên đăng nhập đã hết hạn."
    );
    expect((await deleteGiftIdeaAction(VALID_UUID)).error).toBe(
      "Phiên đăng nhập đã hết hạn."
    );
  });

  it("rejects invalid UUID and 0-row delete/update", async () => {
    expect((await updateGiftIdeaAction("bad", { title: "Hoa" })).error).toBe(
      "Mã định danh không hợp lệ."
    );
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

  it("creates gift idea with null estimatedPrice when empty string and revalidates", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockInsert.mockResolvedValue({ error: null });

    const res = await createGiftIdeaAction({
      title: "Son Dior 999",
      estimatedPrice: "",
      referenceUrl: "https://example.com/dior",
      status: "planned",
      visibility: "owner_only",
    });

    expect(res).toEqual({});
    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Son Dior 999",
        estimated_price: null,
        reference_url: "https://example.com/dior",
        status: "planned",
        visibility: "owner_only",
        created_by: "u1",
      })
    );
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/gifts");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/archive");
  });

  it("updates and deletes gift idea on happy path and revalidates", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockUpdateSelect.mockResolvedValue({ data: [{ id: VALID_UUID }], error: null });
    mockDeleteSelect.mockResolvedValue({ data: [{ id: VALID_UUID }], error: null });

    const updateRes = await updateGiftIdeaAction(VALID_UUID, {
      title: "Nước hoa",
      estimatedPrice: "1500000",
      status: "gifted",
      giftedAt: "2026-12-10",
    });
    expect(updateRes).toEqual({});
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Nước hoa",
        estimated_price: 1500000,
        status: "gifted",
        gifted_at: "2026-12-10",
      })
    );
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/gifts");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/archive");

    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockDeleteSelect.mockResolvedValue({ data: [{ id: VALID_UUID }], error: null });

    const deleteRes = await deleteGiftIdeaAction(VALID_UUID);
    expect(deleteRes).toEqual({});
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/gifts");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/archive");
  });
});
