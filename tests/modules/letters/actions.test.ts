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
  createLetterAction,
  deleteLetterAction,
  updateLetterAction,
} from "@/modules/letters/actions";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";
const CHAPTER_UUID = "22222222-2222-4222-8222-222222222222";

describe("letters actions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects unauthenticated requests for create, update, and delete", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    expect(
      (
        await createLetterAction({
          title: "Gửi em",
          body: "Nhớ em.",
        })
      ).error
    ).toBe("Phiên đăng nhập đã hết hạn.");

    expect(
      (
        await updateLetterAction(VALID_UUID, {
          title: "Gửi em",
          body: "Nhớ em.",
        })
      ).error
    ).toBe("Phiên đăng nhập đã hết hạn.");

    expect((await deleteLetterAction(VALID_UUID)).error).toBe(
      "Phiên đăng nhập đã hết hạn."
    );
  });

  it("rejects invalid UUID and 0-row update/delete", async () => {
    expect(
      (
        await updateLetterAction("bad-id", {
          title: "Gửi em",
          body: "Nhớ em.",
        })
      ).error
    ).toBe("Mã định danh không hợp lệ.");

    expect((await deleteLetterAction("bad-id")).error).toBe(
      "Mã định danh không hợp lệ."
    );

    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockUpdateSelect.mockResolvedValue({ data: [], error: null });
    mockDeleteSelect.mockResolvedValue({ data: [], error: null });

    expect(
      (
        await updateLetterAction(VALID_UUID, {
          title: "Gửi em",
          body: "Nhớ em.",
        })
      ).error
    ).toBe("Không tìm thấy mục cần sửa hoặc bạn không có quyền sửa.");

    expect((await deleteLetterAction(VALID_UUID)).error).toBe(
      "Không tìm thấy mục cần xóa hoặc bạn không có quyền xóa."
    );
  });

  it("rejects invalid time_capsule payload before calling database", async () => {
    const res = await createLetterAction({
      title: "Thư hẹn giờ",
      body: "Nội dung",
      letterType: "time_capsule",
    });

    expect(res.error).toBe(
      "Thư hẹn giờ cần chọn ngày mở hoặc Chương mở khóa."
    );
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it("creates time_capsule letter with normalized fields and revalidates paths", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockInsert.mockResolvedValue({ error: null });

    const res = await createLetterAction({
      title: "Thư cho ngày cưới",
      body: "Cảm ơn em đã đi cùng anh.",
      letterType: "time_capsule",
      unlockAt: "",
      unlockChapterId: CHAPTER_UUID,
      visibility: "shared",
    });

    expect(res).toEqual({});
    expect(mockInsert).toHaveBeenCalledWith({
      title: "Thư cho ngày cưới",
      body: "Cảm ơn em đã đi cùng anh.",
      letter_type: "time_capsule",
      unlock_at: null,
      unlock_chapter_id: CHAPTER_UUID,
      visibility: "shared",
      created_by: "u1",
    });
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/letters");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/archive");
  });

  it("updates and deletes letter on happy path and revalidates paths", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockUpdateSelect.mockResolvedValue({ data: [{ id: VALID_UUID }], error: null });

    const updateRes = await updateLetterAction(VALID_UUID, {
      title: "Cập nhật thư",
      body: "Nội dung mới",
      letterType: "time_capsule",
      unlockAt: "2026-12-25T09:00",
      unlockChapterId: "",
      visibility: "shared",
    });

    expect(updateRes).toEqual({});
    expect(mockUpdate).toHaveBeenCalledWith({
      title: "Cập nhật thư",
      body: "Nội dung mới",
      letter_type: "time_capsule",
      unlock_at: "2026-12-25T09:00",
      unlock_chapter_id: null,
      visibility: "shared",
    });
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/letters");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/archive");

    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockDeleteSelect.mockResolvedValue({ data: [{ id: VALID_UUID }], error: null });

    const deleteRes = await deleteLetterAction(VALID_UUID);
    expect(deleteRes).toEqual({});
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/letters");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/archive");
  });
});
