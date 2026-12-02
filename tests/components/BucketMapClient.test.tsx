import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BucketMapClient } from "@/components/bucket-map/BucketMapClient";
import {
  PrivacyCurtainProvider,
  usePrivacyCurtain,
} from "@/modules/auth/context";
import type { CoupleMember } from "@/modules/auth/types";
import type { BucketItem } from "@/modules/bucket-map/types";
import type { MemoryWithMedia } from "@/modules/memories/types";

const {
  routerRefreshMock,
  createBucketItemActionMock,
  updateBucketItemActionMock,
  deleteBucketItemActionMock,
  leafletMapRemoveMock,
  leafletMapSetViewMock,
  leafletMapFitBoundsMock,
  leafletTileLayerAddToMock,
  leafletTileLayerMock,
  leafletDivIconMock,
  leafletMarkerMock,
  leafletLatLngBoundsMock,
  leafletMapFactoryMock,
  markerRecords,
} = vi.hoisted(() => {
  const markerRecords: Array<{
    coords: [number, number];
    options: unknown;
    popupElement: HTMLElement | null;
  }> = [];

  const leafletMapRemoveMock = vi.fn();
  const leafletMapSetViewMock = vi.fn();
  const leafletMapFitBoundsMock = vi.fn();
  const leafletTileLayerAddToMock = vi.fn();
  const leafletTileLayerMock = vi.fn(() => ({
    addTo: leafletTileLayerAddToMock,
  }));
  const leafletDivIconMock = vi.fn((options: unknown) => ({
    kind: "divIcon",
    options,
  }));
  const leafletMarkerMock = vi.fn(
    (coords: [number, number], options: unknown) => {
      const record: {
        coords: [number, number];
        options: unknown;
        popupElement: HTMLElement | null;
      } = {
        coords,
        options,
        popupElement: null,
      };
      markerRecords.push(record);
      return {
        bindPopup: vi.fn((el: HTMLElement) => {
          record.popupElement = el;
        }),
        addTo: vi.fn(),
      };
    }
  );
  const leafletLatLngBoundsMock = vi.fn((coords: [number, number][]) => ({
    coords,
  }));
  const leafletMapFactoryMock = vi.fn(() => ({
    setView: leafletMapSetViewMock,
    fitBounds: leafletMapFitBoundsMock,
    remove: leafletMapRemoveMock,
  }));

  return {
    routerRefreshMock: vi.fn(),
    createBucketItemActionMock: vi.fn(),
    updateBucketItemActionMock: vi.fn(),
    deleteBucketItemActionMock: vi.fn(),
    leafletMapRemoveMock,
    leafletMapSetViewMock,
    leafletMapFitBoundsMock,
    leafletTileLayerAddToMock,
    leafletTileLayerMock,
    leafletDivIconMock,
    leafletMarkerMock,
    leafletLatLngBoundsMock,
    leafletMapFactoryMock,
    markerRecords,
  };
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: routerRefreshMock,
  }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/modules/bucket-map/actions", () => ({
  createBucketItemAction: (...args: unknown[]) =>
    createBucketItemActionMock(...args),
  updateBucketItemAction: (...args: unknown[]) =>
    updateBucketItemActionMock(...args),
  deleteBucketItemAction: (...args: unknown[]) =>
    deleteBucketItemActionMock(...args),
}));

vi.mock("leaflet/dist/leaflet.css", () => ({}));

vi.mock("leaflet", () => {
  const api = {
    map: leafletMapFactoryMock,
    tileLayer: leafletTileLayerMock,
    divIcon: leafletDivIconMock,
    marker: leafletMarkerMock,
    latLngBounds: leafletLatLngBoundsMock,
  };
  return {
    default: api,
    ...api,
  };
});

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

const MEM_DALAT_UUID = "11111111-1111-4111-8111-111111111111";
const MEM_SECRET_UUID = "22222222-2222-4222-8222-222222222222";
const MEM_NO_COORDS_UUID = "33333333-3333-4333-8333-333333333333";

const sampleMemories: MemoryWithMedia[] = [
  {
    id: MEM_DALAT_UUID,
    chapterId: null,
    title: "Chuyến đi Đà Lạt đầu tiên",
    content: "Trời se lạnh và ly sữa đậu nành nóng.",
    happenedAt: "2026-05-19T18:00:00Z", // 2026-05-20 in Asia/Ho_Chi_Minh (+07:00)
    locationName: "Hồ Xuân Hương, Đà Lạt",
    latitude: 11.9404,
    longitude: 108.4583,
    mood: "romantic",
    tags: ["travel"],
    visibility: "shared",
    createdBy: "owner-1",
    media: [],
  },
  {
    id: MEM_SECRET_UUID,
    chapterId: null,
    title: "Bí mật <script>alert(1)</script> cầu hôn",
    content: "Khảo sát địa điểm ngắm hoàng hôn.",
    happenedAt: "2026-06-15T10:00:00Z", // 2026-06-15 in Asia/Ho_Chi_Minh
    locationName: "Bãi Sao, Phú Quốc",
    latitude: 10.0566,
    longitude: 104.0342,
    mood: "emotional",
    tags: ["secret"],
    visibility: "owner_only",
    createdBy: "owner-1",
    media: [],
  },
  {
    id: MEM_NO_COORDS_UUID,
    chapterId: null,
    title: "Bữa tối ấm áp ở nhà",
    content: "Không gắn tọa độ bản đồ.",
    happenedAt: "2026-07-01T12:00:00Z",
    locationName: "Nhà mình",
    latitude: null,
    longitude: null,
    mood: "cozy",
    tags: [],
    visibility: "shared",
    createdBy: "partner-1",
    media: [],
  },
];

const sampleBucketItems: BucketItem[] = [
  {
    id: "bucket-pending-owner-shared",
    title: "Săn mây ở Cầu Đất",
    category: "travel",
    description: "Dậy từ 4h sáng uống cà phê ngắm bình minh.",
    targetDate: "2026-12-20",
    status: "pending",
    completedAt: null,
    completedMemoryId: null,
    visibility: "shared",
    createdBy: "owner-1",
  },
  {
    id: "bucket-completed-partner-shared",
    title: "Đi Đà Lạt cùng nhau",
    category: "travel",
    description: "Đã có một chuyến đi đáng nhớ.",
    targetDate: "2026-05-20",
    status: "completed",
    completedAt: "2026-05-20",
    completedMemoryId: MEM_DALAT_UUID,
    visibility: "shared",
    createdBy: "partner-1",
  },
  {
    id: "bucket-pending-secret",
    title: "Chuẩn bị nhẫn và màn cầu hôn bất ngờ",
    category: "before_wedding",
    description: "Chỉ mình anh biết kế hoạch này.",
    targetDate: "2027-02-14",
    status: "pending",
    completedAt: null,
    completedMemoryId: null,
    visibility: "owner_only",
    createdBy: "owner-1",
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

function renderBucketMapClient({
  member = ownerMember,
  items = sampleBucketItems,
  memories = sampleMemories,
  todayIso = "2026-12-02",
  withCurtainToggle = false,
}: {
  member?: CoupleMember;
  items?: BucketItem[];
  memories?: MemoryWithMedia[];
  todayIso?: string;
  withCurtainToggle?: boolean;
} = {}) {
  return render(
    <PrivacyCurtainProvider member={member}>
      {withCurtainToggle && <CurtainToggleHelper />}
      <BucketMapClient
        items={items}
        memories={memories}
        todayIso={todayIso}
      />
    </PrivacyCurtainProvider>
  );
}

describe("BucketMapClient", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    routerRefreshMock.mockReset();
    createBucketItemActionMock.mockReset();
    updateBucketItemActionMock.mockReset();
    deleteBucketItemActionMock.mockReset();
    leafletMapRemoveMock.mockClear();
    leafletMapSetViewMock.mockClear();
    leafletMapFitBoundsMock.mockClear();
    leafletTileLayerAddToMock.mockClear();
    leafletTileLayerMock.mockClear();
    leafletDivIconMock.mockClear();
    leafletMarkerMock.mockClear();
    leafletLatLngBoundsMock.mockClear();
    leafletMapFactoryMock.mockClear();
    markerRecords.length = 0;
  });

  afterEach(() => {
    cleanup();
  });

  it("enforces 2-layer Privacy Curtain filtering on bucket items, map pins, and role permissions", async () => {
    const { unmount } = renderBucketMapClient({
      member: ownerMember,
      withCurtainToggle: true,
    });

    // Owner (curtain OFF): sees both shared and owner_only bucket items & 2 map pins
    expect(screen.getByText("Săn mây ở Cầu Đất")).toBeTruthy();
    expect(screen.getByText("Đi Đà Lạt cùng nhau")).toBeTruthy();
    expect(
      screen.getByText("Chuẩn bị nhẫn và màn cầu hôn bất ngờ")
    ).toBeTruthy();
    expect(
      screen.getByRole("tab", { name: /Bản đồ Kỷ niệm \(2 địa điểm\)/i })
    ).toBeTruthy();

    // Turn Privacy Curtain ON -> hides owner_only bucket item and owner_only map pin
    fireEvent.click(screen.getByRole("button", { name: "Bật rèm" }));

    expect(
      screen.queryByText("Chuẩn bị nhẫn và màn cầu hôn bất ngờ")
    ).toBeNull();
    expect(screen.getByText("Săn mây ở Cầu Đất")).toBeTruthy();
    expect(
      screen.getByRole("tab", { name: /Bản đồ Kỷ niệm \(1 địa điểm\)/i })
    ).toBeTruthy();

    // Turn Privacy Curtain OFF -> restores owner_only item and map pin
    fireEvent.click(screen.getByRole("button", { name: "Tắt rèm" }));
    expect(
      screen.getByText("Chuẩn bị nhẫn và màn cầu hôn bất ngờ")
    ).toBeTruthy();
    expect(
      screen.getByRole("tab", { name: /Bản đồ Kỷ niệm \(2 địa điểm\)/i })
    ).toBeTruthy();

    unmount();

    // Partner view: no owner_only items, 1 map pin, can edit shared items, can only delete own items
    renderBucketMapClient({ member: partnerMember });
    expect(
      screen.queryByText("Chuẩn bị nhẫn và màn cầu hôn bất ngờ")
    ).toBeNull();
    expect(
      screen.getByRole("tab", { name: /Bản đồ Kỷ niệm \(1 địa điểm\)/i })
    ).toBeTruthy();

    // Partner CAN edit owner-created shared item, CANNOT delete it
    expect(screen.getByLabelText("Chỉnh sửa Săn mây ở Cầu Đất")).toBeTruthy();
    expect(screen.queryByLabelText("Xóa Săn mây ở Cầu Đất")).toBeNull();

    // Partner CAN both edit and delete partner-created shared item
    expect(screen.getByLabelText("Chỉnh sửa Đi Đà Lạt cùng nhau")).toBeTruthy();
    expect(screen.getByLabelText("Xóa Đi Đà Lạt cùng nhau")).toBeTruthy();
  });

  it("filters bucket items by category and status", () => {
    renderBucketMapClient({ member: ownerMember });

    // Status filter: Đã hoàn thành
    fireEvent.click(screen.getByRole("button", { name: "Đã hoàn thành" }));
    expect(screen.getByText("Đi Đà Lạt cùng nhau")).toBeTruthy();
    expect(screen.queryByText("Săn mây ở Cầu Đất")).toBeNull();
    expect(
      screen.queryByText("Chuẩn bị nhẫn và màn cầu hôn bất ngờ")
    ).toBeNull();

    // Status filter: Chưa hoàn thành
    fireEvent.click(screen.getByRole("button", { name: "Chưa hoàn thành" }));
    expect(screen.queryByText("Đi Đà Lạt cùng nhau")).toBeNull();
    expect(screen.getByText("Săn mây ở Cầu Đất")).toBeTruthy();
    expect(
      screen.getByText("Chuẩn bị nhẫn và màn cầu hôn bất ngờ")
    ).toBeTruthy();

    // Category filter: Trước ngày cưới
    fireEvent.click(screen.getByRole("button", { name: "Trước ngày cưới" }));
    expect(screen.queryByText("Săn mây ở Cầu Đất")).toBeNull();
    expect(
      screen.getByText("Chuẩn bị nhẫn và màn cầu hôn bất ngờ")
    ).toBeTruthy();

    // Category filter: Ẩm thực -> empty state
    fireEvent.click(screen.getByRole("button", { name: "Ẩm thực" }));
    expect(
      screen.getByText("Chưa có dự định nào trong mục này")
    ).toBeTruthy();
  });

  it("supports quick mark-completed linked to a visible memory and renders linked memory anchor", async () => {
    updateBucketItemActionMock
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce({});

    renderBucketMapClient({
      member: ownerMember,
      todayIso: "2026-12-02",
    });

    // Existing completed item displays link to linked memory
    const linkedAnchor = screen.getByRole("link", {
      name: "Xem kỷ niệm liên kết",
    });
    expect(linkedAnchor.getAttribute("href")).toBe(
      `/memories/${MEM_DALAT_UUID}`
    );

    // Quick mark-completed on pending item
    const quickButtons = screen.getAllByRole("button", {
      name: "Đánh dấu hoàn thành",
    });
    fireEvent.click(quickButtons[0]);

    const dateInput = screen.getByLabelText(
      "Ngày hoàn thành"
    ) as HTMLInputElement;
    expect(dateInput.value).toBe("2026-12-02");

    const memorySelect = screen.getByLabelText("Kỷ niệm liên kết");
    fireEvent.change(memorySelect, {
      target: { value: MEM_DALAT_UUID },
    });

    // First attempt fails -> recovers via try/finally & displays role="alert"
    fireEvent.click(
      screen.getByRole("button", { name: "Xác nhận hoàn thành" })
    );
    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain(
        "Không thể đánh dấu hoàn thành lúc này"
      );
    });
    const confirmBtn = screen.getByRole("button", {
      name: "Xác nhận hoàn thành",
    }) as HTMLButtonElement;
    expect(confirmBtn.disabled).toBe(false);

    // Retry succeeds
    fireEvent.click(confirmBtn);
    await waitFor(() => {
      expect(updateBucketItemActionMock).toHaveBeenLastCalledWith(
        "bucket-pending-owner-shared",
        {
          title: "Săn mây ở Cầu Đất",
          category: "travel",
          description: "Dậy từ 4h sáng uống cà phê ngắm bình minh.",
          targetDate: "2026-12-20",
          status: "completed",
          completedAt: "2026-12-02",
          completedMemoryId: MEM_DALAT_UUID,
          visibility: "shared",
        }
      );
    });
    expect(routerRefreshMock).toHaveBeenCalledTimes(1);
  });

  it("creates and deletes a bucket item cleanly", async () => {
    createBucketItemActionMock.mockResolvedValue({});
    deleteBucketItemActionMock.mockResolvedValue({});

    renderBucketMapClient({ member: ownerMember });

    // Create
    fireEvent.click(screen.getByRole("button", { name: "Thêm dự định" }));
    fireEvent.change(screen.getByLabelText("Tên dự định"), {
      target: { value: "Thử làm gốm cùng nhau" },
    });
    fireEvent.change(screen.getByLabelText("Danh mục"), {
      target: { value: "experience" },
    });
    fireEvent.change(screen.getByLabelText("Ngày dự kiến"), {
      target: { value: "2027-01-15" },
    });
    fireEvent.change(screen.getByLabelText("Mô tả / Ghi chú"), {
      target: { value: "Workshop cuối tuần ở Thảo Điền" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lưu dự định" }));

    await waitFor(() => {
      expect(createBucketItemActionMock).toHaveBeenCalledWith({
        title: "Thử làm gốm cùng nhau",
        category: "experience",
        description: "Workshop cuối tuần ở Thảo Điền",
        targetDate: "2027-01-15",
        status: "pending",
        completedAt: null,
        completedMemoryId: null,
        visibility: "shared",
      });
    });
    expect(routerRefreshMock).toHaveBeenCalledTimes(1);

    // Delete
    fireEvent.click(screen.getByLabelText("Xóa Săn mây ở Cầu Đất"));
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận xóa" }));

    await waitFor(() => {
      expect(deleteBucketItemActionMock).toHaveBeenCalledWith(
        "bucket-pending-owner-shared"
      );
    });
    expect(routerRefreshMock).toHaveBeenCalledTimes(2);
  });

  it("switches to Bản đồ Kỷ niệm tab, mounts Leaflet with safe DOM popups, fits bounds, and cleans up on unmount", async () => {
    const { unmount } = renderBucketMapClient({ member: ownerMember });

    const mapTab = screen.getByRole("tab", {
      name: /Bản đồ Kỷ niệm \(2 địa điểm\)/i,
    });
    fireEvent.click(mapTab);
    expect(mapTab.getAttribute("aria-selected")).toBe("true");

    await waitFor(() => {
      expect(leafletMapFactoryMock).toHaveBeenCalledTimes(1);
      expect(leafletMarkerMock).toHaveBeenCalledTimes(2);
    });

    expect(leafletTileLayerMock).toHaveBeenCalledWith(
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      expect.objectContaining({ maxZoom: 19 })
    );
    expect(leafletLatLngBoundsMock).toHaveBeenCalledWith([
      [11.9404, 108.4583],
      [10.0566, 104.0342],
    ]);
    expect(leafletMapFitBoundsMock).toHaveBeenCalledTimes(1);

    // Verify custom divIcon pin colors (#C86D5B shared vs #5C5470 owner_only)
    expect(leafletDivIconMock).toHaveBeenCalledTimes(2);
    const sharedIconOpts = leafletDivIconMock.mock.calls[0]?.[0] as {
      html: HTMLElement;
    };
    const secretIconOpts = leafletDivIconMock.mock.calls[1]?.[0] as {
      html: HTMLElement;
    };
    expect(sharedIconOpts.html.style.backgroundColor).toBe("rgb(200, 109, 91)");
    expect(secretIconOpts.html.style.backgroundColor).toBe("rgb(92, 84, 112)");

    // Verify safe DOM popups (XSS-safe textContent, Asia/Ho_Chi_Minh date, link href)
    const firstPopup = markerRecords[0]?.popupElement;
    expect(firstPopup).toBeTruthy();
    expect(firstPopup?.textContent).toContain("Chuyến đi Đà Lạt đầu tiên");
    expect(firstPopup?.textContent).toContain("Hồ Xuân Hương, Đà Lạt");
    expect(firstPopup?.textContent).toContain("2026-05-20");
    expect(firstPopup?.querySelector("a")?.getAttribute("href")).toBe(
      `/memories/${MEM_DALAT_UUID}`
    );

    const secondPopup = markerRecords[1]?.popupElement;
    expect(secondPopup).toBeTruthy();
    // Script tag in title must be rendered safely as literal text, NOT parsed as <script> element
    expect(secondPopup?.querySelector("script")).toBeNull();
    expect(secondPopup?.textContent).toContain(
      "Bí mật <script>alert(1)</script> cầu hôn"
    );

    // Cleanup removes Leaflet map
    unmount();
    expect(leafletMapRemoveMock).toHaveBeenCalledTimes(1);
  });

  it("centers empty map on Vietnam [16.047, 108.206] zoom 6 when no memories have coordinates", async () => {
    renderBucketMapClient({
      member: ownerMember,
      memories: [sampleMemories[2]],
    });

    fireEvent.click(
      screen.getByRole("tab", { name: /Bản đồ Kỷ niệm \(0 địa điểm\)/i })
    );

    await waitFor(() => {
      expect(leafletMapSetViewMock).toHaveBeenCalledWith(
        [16.047, 108.206],
        6
      );
    });
    expect(leafletMarkerMock).not.toHaveBeenCalled();
    expect(leafletMapFitBoundsMock).not.toHaveBeenCalled();
  });

  it("hides broken linked memory anchor when a completed shared bucket item points to an owner_only memory", () => {
    const itemsWithSecretMemoryLink: BucketItem[] = [
      {
        id: "bucket-completed-secret-link",
        title: "Chuyến đi bí mật",
        category: "travel",
        description: "Đã hoàn thành cùng kỷ niệm riêng.",
        targetDate: "2026-06-15",
        status: "completed",
        completedAt: "2026-06-15",
        completedMemoryId: MEM_SECRET_UUID,
        visibility: "shared",
        createdBy: "owner-1",
      },
    ];

    // Owner with Curtain OFF sees the link
    const { unmount } = renderBucketMapClient({
      member: ownerMember,
      items: itemsWithSecretMemoryLink,
      withCurtainToggle: true,
    });
    expect(
      screen.getByRole("link", { name: "Xem kỷ niệm liên kết" }).getAttribute("href")
    ).toBe(`/memories/${MEM_SECRET_UUID}`);
    expect(screen.getByText("Bí mật <script>alert(1)</script> cầu hôn")).toBeTruthy();

    // Owner with Curtain ON must NOT see the broken link
    fireEvent.click(screen.getByRole("button", { name: "Bật rèm" }));
    expect(screen.queryByRole("link", { name: "Xem kỷ niệm liên kết" })).toBeNull();
    expect(screen.queryByText("Bí mật <script>alert(1)</script> cầu hôn")).toBeNull();

    unmount();

    // Partner view must NOT see the broken link
    renderBucketMapClient({
      member: partnerMember,
      items: itemsWithSecretMemoryLink,
    });
    expect(screen.queryByRole("link", { name: "Xem kỷ niệm liên kết" })).toBeNull();
    expect(screen.queryByText("Bí mật <script>alert(1)</script> cầu hôn")).toBeNull();
  });
});
