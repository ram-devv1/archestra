import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useSession } from "@/lib/auth/auth.query";
import { useLimits } from "@/lib/limits.query";
import { UserLimitUsageCard } from "./user-limit-usage-card";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/auth/auth.query", () => ({
  useSession: vi.fn(),
}));

vi.mock("@/lib/limits.query", () => ({
  useLimits: vi.fn(),
}));

vi.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: { value: number }) => (
    <div data-testid="usage-progress">{value}</div>
  ),
}));

describe("UserLimitUsageCard", () => {
  it("renders remaining user limit usage", () => {
    vi.mocked(useSession).mockReturnValue({
      data: { user: { id: "user-1" } },
    } as unknown as ReturnType<typeof useSession>);
    vi.mocked(useLimits).mockReturnValue({
      data: [
        {
          id: "limit-1",
          entityType: "user",
          entityId: "user-1",
          limitType: "token_cost",
          limitValue: 100,
          model: ["gpt-4o"],
          mcpServerName: null,
          toolName: null,
          cleanupInterval: "1w",
          lastCleanup: "2026-06-01T00:00:00.000Z",
          createdAt: "2026-06-01T00:00:00.000Z",
          updatedAt: "2026-06-01T00:00:00.000Z",
          modelUsage: [
            {
              model: "gpt-4o",
              tokensIn: 100,
              tokensOut: 100,
              cost: 45,
            },
          ],
        },
      ],
      isPending: false,
    } as unknown as ReturnType<typeof useLimits>);

    render(<UserLimitUsageCard />);

    expect(useLimits).toHaveBeenCalledWith(
      {
        entityType: "user",
        entityId: "user-1",
        limitType: "token_cost",
      },
      { enabled: true },
    );
    expect(screen.getByText("Usage limits")).toBeInTheDocument();
    expect(screen.getByText("$55.00 remaining")).toBeInTheDocument();
    expect(screen.getByText("$45.00 / $100.00")).toBeInTheDocument();
    expect(screen.getByText("45.0%")).toBeInTheDocument();
    expect(screen.getByText("Models: gpt-4o")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View limits" })).toHaveAttribute(
      "href",
      "/llm/limits?appliedTo=user",
    );
  });

  it("does not render when the user has no explicit user limits", () => {
    vi.mocked(useSession).mockReturnValue({
      data: { user: { id: "user-1" } },
    } as unknown as ReturnType<typeof useSession>);
    vi.mocked(useLimits).mockReturnValue({
      data: [],
      isPending: false,
    } as unknown as ReturnType<typeof useLimits>);

    const { container } = render(<UserLimitUsageCard />);

    expect(container).toBeEmptyDOMElement();
  });
});
