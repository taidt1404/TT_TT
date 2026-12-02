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
  createBucketItemAction,
  deleteBucketItemAction,
  updateBucketItemAction,
} from "@/modules/bucket-map/actions";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";
const MEMORY_UUID = "22222222-2222-4222-8222-222222222222";

describe("bucket-map actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects unauthenticated requests for create, update, and delete", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    expect((await createBucketItemAction({ title: "Đi Đà Lạt" })).error).toBe(
      "Phiên đăng nhập đã hết hạn."
    );
    expect(
      (await updateBucketItemAction(VALID_UUID, { title: "Đi Đà Lạt" })).error
    ).toBe("Phiên đăng nhập đã hết hạn.");
    expect((await deleteBucketItemAction(VALID_UUID)).error).toBe(
      "Phiên đăng nhập đã hết hạn."
    );
  });

  it("rejects invalid UUID and 0-row update/delete", async () => {
    expect(
      (await updateBucketItemAction("bad-id", { title: "Đi Đà Lạt" })).error
    ).toBe("Mã định danh không hợp lệ.");
    expect((await deleteBucketItemAction("bad-id")).error).toBe(
      "Mã định danh không hợp lệ."
    );

    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockUpdateSelect.mockResolvedValue({ data: [], error: null });
    mockDeleteSelect.mockResolvedValue({ data: [], error: null });

    expect(
      (await updateBucketItemAction(VALID_UUID, { title: "Đi Đà Lạt" })).error
    ).toBe("Không tìm thấy mục cần sửa hoặc bạn không có quyền sửa.");
    expect((await deleteBucketItemAction(VALID_UUID)).error).toBe(
      "Không tìm thấy mục cần xóa hoặc bạn không có quyền xóa."
    );
    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });

  it("rejects invalid payload before calling database", async () => {
    const res = await createBucketItemAction({
      title: "Chụp ảnh cưới",
      completedMemoryId: "not-a-uuid",
    });

    expect(res.error).toBe("Mã kỷ niệm liên kết không hợp lệ.");
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it("creates bucket item with normalized defaults and revalidates paths", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockInsert.mockResolvedValue({ error: null });

    const res = await createBucketItemAction({
      title: "  Ngắm sao ở Măng Đen  ",
      description: "",
      targetDate: "2026-10-12",
      completedAt: "",
      completedMemoryId: "",
    });

    expect(res).toEqual({});
    expect(mockInsert).toHaveBeenCalledWith({
      title: "Ngắm sao ở Măng Đen",
      category: "experience",
      description: null,
      target_date: "2026-10-12",
      status: "pending",
      completed_at: null,
      completed_memory_id: null,
      visibility: "shared",
      created_by: "u1",
    });
    expect(mockRevalidatePath).toHaveBeenCalledWith("/bucket-map");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/archive");
  });

  it("updates and deletes bucket item on happy path and revalidates paths", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockUpdateSelect.mockResolvedValue({
      data: [{ id: VALID_UUID }],
      error: null,
    });

    const updateRes = await updateBucketItemAction(VALID_UUID, {
      title: "Đi Phú Quốc",
      category: "travel",
      description: "Ngắm hoàng hôn trên biển.",
      targetDate: "2026-11-20",
      status: "completed",
      completedAt: "2026-11-21",
      completedMemoryId: MEMORY_UUID,
      visibility: "shared",
    });

    expect(updateRes).toEqual({});
    expect(mockUpdate).toHaveBeenCalledWith({
      title: "Đi Phú Quốc",
      category: "travel",
      description: "Ngắm hoàng hôn trên biển.",
      target_date: "2026-11-20",
      status: "completed",
      completed_at: "2026-11-21",
      completed_memory_id: MEMORY_UUID,
      visibility: "shared",
    });
    expect(mockRevalidatePath).toHaveBeenCalledWith("/bucket-map");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/archive");

    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockDeleteSelect.mockResolvedValue({
      data: [{ id: VALID_UUID }],
      error: null,
    });

    const deleteRes = await deleteBucketItemAction(VALID_UUID);
    expect(deleteRes).toEqual({});
    expect(mockRevalidatePath).toHaveBeenCalledWith("/bucket-map");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/archive");
  });
});
