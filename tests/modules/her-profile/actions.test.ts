import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockGetUser,
  mockRevalidatePath,
  mockProfileInsert,
  mockProfileUpdateSelect,
  mockProfileDeleteSelect,
  mockCycleMaybeSingle,
  mockCycleInsert,
  mockCycleUpdateEq,
  mockCycleUpdateSelect,
} = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockRevalidatePath: vi.fn(),
  mockProfileInsert: vi.fn(),
  mockProfileUpdateSelect: vi.fn(),
  mockProfileDeleteSelect: vi.fn(),
  mockCycleMaybeSingle: vi.fn(),
  mockCycleInsert: vi.fn(),
  mockCycleUpdateEq: vi.fn(),
  mockCycleUpdateSelect: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mockRevalidatePath }));
vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: (table: string) => {
      if (table === "her_profile_items") {
        return {
          insert: mockProfileInsert,
          update: () => ({ eq: () => ({ select: mockProfileUpdateSelect }) }),
          delete: () => ({ eq: () => ({ select: mockProfileDeleteSelect }) }),
        };
      }
      if (table === "her_care_cycles") {
        return {
          select: () => ({
            order: () => ({
              limit: () => ({
                maybeSingle: mockCycleMaybeSingle,
              }),
            }),
          }),
          insert: mockCycleInsert,
          update: () => ({
            eq: (col: string, val: string) => {
              mockCycleUpdateEq(col, val);
              return { select: mockCycleUpdateSelect };
            },
          }),
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    },
  })),
}));

import {
  createProfileItemAction,
  deleteProfileItemAction,
  saveCareCycleAction,
  updateProfileItemAction,
} from "@/modules/her-profile/actions";

const VALID_UUID = "11111111-1111-4111-8111-111111111111";

describe("her-profile actions guardrails", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects invalid UUID on update/delete without querying Supabase", async () => {
    expect((await updateProfileItemAction("bad", {})).error).toBe(
      "Mã định danh không hợp lệ."
    );
    expect((await deleteProfileItemAction("bad")).error).toBe(
      "Mã định danh không hợp lệ."
    );
    expect(mockGetUser).not.toHaveBeenCalled();
  });

  it("returns error when session is missing", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    expect(
      (
        await createProfileItemAction({
          category: "food_drink",
          label: "Trà sữa",
          value: "Ít đường",
        })
      ).error
    ).toBe("Phiên đăng nhập đã hết hạn.");
    expect(
      (
        await updateProfileItemAction(VALID_UUID, {
          category: "food_drink",
          label: "Trà sữa",
          value: "Ít đường",
        })
      ).error
    ).toBe("Phiên đăng nhập đã hết hạn.");
    expect((await deleteProfileItemAction(VALID_UUID)).error).toBe(
      "Phiên đăng nhập đã hết hạn."
    );
    expect(
      (
        await saveCareCycleAction({
          lastPeriodStart: "2026-11-15",
          averageCycleDays: 28,
          averagePeriodDays: 5,
        })
      ).error
    ).toBe("Phiên đăng nhập đã hết hạn.");
  });

  it("returns error on 0-row update or delete", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockProfileUpdateSelect.mockResolvedValue({ data: [], error: null });
    mockProfileDeleteSelect.mockResolvedValue({ data: [], error: null });

    const upRes = await updateProfileItemAction(VALID_UUID, {
      category: "food_drink",
      label: "Trà sữa",
      value: "Ít đường",
    });
    expect(upRes.error).toBe("Không tìm thấy mục cần sửa hoặc bạn không có quyền sửa.");

    const delRes = await deleteProfileItemAction(VALID_UUID);
    expect(delRes.error).toBe("Không tìm thấy mục cần xóa hoặc bạn không có quyền xóa.");
    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });

  it("creates, updates, and deletes profile items cleanly", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "u1" } } });
    mockProfileInsert.mockResolvedValue({ error: null });
    mockProfileUpdateSelect.mockResolvedValue({ data: [{ id: VALID_UUID }], error: null });
    mockProfileDeleteSelect.mockResolvedValue({ data: [{ id: VALID_UUID }], error: null });

    const createRes = await createProfileItemAction({
      category: "care_tips",
      label: "Đau bụng",
      value: "Chườm ấm",
      visibility: "shared",
    });
    expect(createRes.error).toBeUndefined();
    expect(mockProfileInsert).toHaveBeenCalledWith({
      category: "care_tips",
      label: "Đau bụng",
      value: "Chườm ấm",
      notes: null,
      visibility: "owner_only",
      updated_by: "u1",
    });

    const updateRes = await updateProfileItemAction(VALID_UUID, {
      category: "food_drink",
      label: "Trà sữa",
      value: "Không đá",
      notes: "Thêm trân châu",
    });
    expect(updateRes.error).toBeUndefined();

    const deleteRes = await deleteProfileItemAction(VALID_UUID);
    expect(deleteRes.error).toBeUndefined();
    expect(mockRevalidatePath).toHaveBeenCalledTimes(6);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/her-profile");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/archive");
  });

  it("inserts or updates care cycle and revalidates home and her-profile", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "owner-1" } } });
    mockCycleMaybeSingle.mockResolvedValueOnce({ data: null });
    mockCycleInsert.mockResolvedValueOnce({ error: null });

    const insertRes = await saveCareCycleAction({
      lastPeriodStart: "2026-11-15",
      averageCycleDays: 28,
      averagePeriodDays: 5,
      comfortNotes: "Pha trà gừng ấm",
    });
    expect(insertRes.error).toBeUndefined();
    expect(mockCycleInsert).toHaveBeenCalledWith({
      last_period_start: "2026-11-15",
      average_cycle_days: 28,
      average_period_days: 5,
      comfort_notes: "Pha trà gừng ấm",
      visibility: "owner_only",
      updated_by: "owner-1",
    });
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/her-profile");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/archive");

    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: { id: "owner-1" } } });
    mockCycleMaybeSingle.mockResolvedValueOnce({ data: { id: VALID_UUID } });
    mockCycleUpdateSelect.mockResolvedValueOnce({
      data: [{ id: VALID_UUID }],
      error: null,
    });

    const updateRes = await saveCareCycleAction({
      lastPeriodStart: "2026-11-20",
      averageCycleDays: 29,
      averagePeriodDays: 4,
      visibility: "shared",
    });
    expect(updateRes.error).toBeUndefined();
    expect(mockCycleUpdateEq).toHaveBeenCalledWith("id", VALID_UUID);
    expect(mockCycleUpdateSelect).toHaveBeenCalledWith("id");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/her-profile");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/archive");
  });

  it("returns owner-only error on 0-row care cycle update without revalidating", async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: "partner-1" } } });
    mockCycleMaybeSingle.mockResolvedValueOnce({ data: { id: VALID_UUID } });
    mockCycleUpdateSelect.mockResolvedValueOnce({ data: [], error: null });

    const res = await saveCareCycleAction({
      lastPeriodStart: "2026-11-20",
      averageCycleDays: 29,
      averagePeriodDays: 4,
    });

    expect(res.error).toBe(
      "Không thể lưu thông tin chu kỳ (chỉ chủ sở hữu mới có quyền)."
    );
    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });
});
