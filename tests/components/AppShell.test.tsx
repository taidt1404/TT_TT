import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/layout/AppShell";
import { PrivacyCurtainProvider } from "@/modules/auth/context";
import type { CoupleMember } from "@/modules/auth/types";

let mockPathname = "/her-profile/details";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    onClick,
    className,
    "aria-label": ariaLabel,
  }: {
    href: string;
    children: React.ReactNode;
    onClick?: () => void;
    className?: string;
    "aria-label"?: string;
  }) => (
    <a
      href={href}
      onClick={onClick}
      className={className}
      aria-label={ariaLabel}
    >
      {children}
    </a>
  ),
}));

vi.mock("@/modules/auth/actions", () => ({
  signOutAction: vi.fn(),
}));

vi.mock("@/modules/her-profile/actions", () => ({
  createProfileItemAction: vi.fn(),
}));

const ownerMember: CoupleMember = {
  userId: "owner-1",
  displayName: "Anh",
  role: "owner",
  avatarPath: null,
};

describe("AppShell", () => {
  beforeEach(() => {
    mockPathname = "/her-profile/details";
    window.sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders all desktop and mobile navigation items, highlights nested active route, and opens QuickAddModal", () => {
    render(
      <PrivacyCurtainProvider member={ownerMember}>
        <AppShell spaceTitle="Góc nhỏ của hai đứa">
          <div>Nội dung</div>
        </AppShell>
      </PrivacyCurtainProvider>
    );

    const herProfileLinks = screen.getAllByRole("link", { name: "Về Cô ấy" });
    expect(herProfileLinks.length).toBe(2);
    for (const link of herProfileLinks) {
      expect(link.getAttribute("href")).toBe("/her-profile");
      expect(link.className).toContain("text-[#C86D5B]");
    }

    const giftLinks = screen.getAllByRole("link", { name: "Quà tặng" });
    expect(giftLinks.length).toBe(1);
    expect(giftLinks[0].getAttribute("href")).toBe("/gifts");

    const lettersLinks = screen.getAllByRole("link", { name: "Hộp thư" });
    expect(lettersLinks.length).toBe(1);
    expect(lettersLinks[0].getAttribute("href")).toBe("/letters");

    const bucketMapLinks = screen.getAllByRole("link", {
      name: "Dự định & Bản đồ",
    });
    expect(bucketMapLinks.length).toBe(1);
    expect(bucketMapLinks[0].getAttribute("href")).toBe("/bucket-map");

    const archiveLinks = screen.getAllByRole("link", { name: "Xuất kỷ niệm" });
    expect(archiveLinks.length).toBe(1);
    expect(archiveLinks[0].getAttribute("href")).toBe("/archive");

    const settingsLinks = screen.getAllByRole("link", { name: "Cài đặt" });
    expect(settingsLinks.length).toBe(2);
    for (const link of settingsLinks) {
      expect(link.getAttribute("href")).toBe("/settings");
    }

    const moreButton = screen.getByRole("button", { name: "Thêm" });
    expect(moreButton.getAttribute("aria-expanded")).toBe("false");
    expect(moreButton.className).toContain("text-[#786B63]");

    const quickAddButtons = screen.getAllByRole("button", {
      name: "+ Ghi nhanh",
    });
    expect(quickAddButtons.length).toBe(2);

    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(quickAddButtons[0]);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("opens and closes MobileMoreSheet via Thêm button, link click, Escape, and backdrop", () => {
    mockPathname = "/letters";

    render(
      <PrivacyCurtainProvider member={ownerMember}>
        <AppShell spaceTitle="Góc nhỏ của hai đứa">
          <div>Nội dung</div>
        </AppShell>
      </PrivacyCurtainProvider>
    );

    const moreButton = screen.getByRole("button", { name: "Thêm" });
    expect(moreButton.className).toContain("text-[#C86D5B]");

    fireEvent.click(moreButton);
    expect(moreButton.getAttribute("aria-expanded")).toBe("true");
    const dialog = screen.getByRole("dialog", { name: "Khám phá thêm" });
    expect(dialog).toBeTruthy();

    expect(screen.getAllByRole("link", { name: "Quà tặng" }).length).toBe(2);
    const letterLinks = screen.getAllByRole("link", { name: "Hộp thư" });
    expect(letterLinks.length).toBe(2);
    expect(letterLinks[1].className).toContain("text-[#C86D5B]");
    expect(
      screen.getAllByRole("link", { name: "Dự định & Bản đồ" }).length
    ).toBe(2);
    expect(screen.getAllByRole("link", { name: "Xuất kỷ niệm" }).length).toBe(
      2
    );
    expect(screen.getAllByRole("link", { name: "Cài đặt" }).length).toBe(3);

    // Link click closes sheet
    fireEvent.click(letterLinks[1]);
    expect(screen.queryByRole("dialog")).toBeNull();

    // Escape closes sheet
    fireEvent.click(moreButton);
    expect(screen.getByRole("dialog", { name: "Khám phá thêm" })).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();

    // Backdrop click closes sheet
    fireEvent.click(moreButton);
    const reopenedDialog = screen.getByRole("dialog", {
      name: "Khám phá thêm",
    });
    fireEvent.click(reopenedDialog);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
