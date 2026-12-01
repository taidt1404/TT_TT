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
    expect(giftLinks.length).toBe(2);
    for (const link of giftLinks) {
      expect(link.getAttribute("href")).toBe("/gifts");
    }

    const settingsLinks = screen.getAllByRole("link", { name: "Cài đặt" });
    expect(settingsLinks.length).toBe(2);
    for (const link of settingsLinks) {
      expect(link.getAttribute("href")).toBe("/settings");
    }

    const quickAddButtons = screen.getAllByRole("button", {
      name: "+ Ghi nhanh",
    });
    expect(quickAddButtons.length).toBe(2);

    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(quickAddButtons[0]);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});
