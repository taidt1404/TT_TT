import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PolaroidCard } from "@/components/ui/PolaroidCard";

describe("PolaroidCard", () => {
  it("renders a non-button container with optional badge when onClick is omitted", () => {
    render(
      <PolaroidCard
        imageUrl="https://example.com/a.webp"
        caption="Kỷ niệm"
        dateLabel="2026-11-29"
        badge={<span>Riêng tư</span>}
      />
    );

    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("Riêng tư")).toBeTruthy();
    expect(screen.getByText("2026-11-29")).toBeTruthy();
  });

  it("renders a button when onClick is provided", () => {
    const onClick = vi.fn();
    render(
      <PolaroidCard
        imageUrl="https://example.com/a.webp"
        caption="Kỷ niệm"
        onClick={onClick}
      />
    );

    const btn = screen.getByRole("button");
    expect(btn).toBeTruthy();
  });
});
