"use client";

import type { archestraApiTypes } from "@archestra/shared";
import Link from "next/link";
import { SettingsCardHeader } from "@/components/settings/settings-block";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/lib/auth/auth.query";
import { useLimits } from "@/lib/limits.query";

type LimitData = archestraApiTypes.GetLimitsResponses["200"][number];

export function UserLimitUsageCard() {
  const { data: session } = useSession();
  const userId = session?.user?.id;
  const { data: limits = [], isPending } = useLimits(
    userId
      ? {
          entityType: "user",
          entityId: userId,
          limitType: "token_cost",
        }
      : undefined,
    { enabled: !!userId },
  );

  if (!userId) {
    return null;
  }

  if (isPending) {
    return (
      <Card>
        <SettingsCardHeader
          title="Usage limits"
          description="Track your active LLM token-cost budgets."
        />
        <CardContent className="space-y-3">
          <Skeleton className="h-16 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (limits.length === 0) {
    return null;
  }

  return (
    <Card>
      <SettingsCardHeader
        title="Usage limits"
        description="Track your active LLM token-cost budgets."
        action={
          <Link
            href="/llm/limits?appliedTo=user"
            className="text-sm font-medium underline underline-offset-4"
          >
            View limits
          </Link>
        }
      />
      <CardContent className="space-y-3">
        {limits.map((limit) => (
          <UserLimitUsageRow key={limit.id} limit={limit} />
        ))}
      </CardContent>
    </Card>
  );
}

function UserLimitUsageRow({ limit }: { limit: LimitData }) {
  const currentUsage = getCurrentLimitCost(limit);
  const remainingUsage = Math.max(0, limit.limitValue - currentUsage);
  const usagePercent =
    limit.limitValue > 0 ? (currentUsage / limit.limitValue) * 100 : 0;

  return (
    <div className="space-y-2 rounded-md border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-medium">
            {formatCurrency(remainingUsage)} remaining
          </div>
          <div className="text-xs text-muted-foreground">
            {formatCurrency(currentUsage)} / {formatCurrency(limit.limitValue)}
          </div>
        </div>
        <Badge variant={usagePercent >= 90 ? "destructive" : "outline"}>
          {usagePercent.toFixed(1)}%
        </Badge>
      </div>
      <Progress value={Math.min(usagePercent, 100)} />
      <div className="text-xs text-muted-foreground">
        Models: {formatLimitModels(limit)}
      </div>
    </div>
  );
}

function getCurrentLimitCost(limit: LimitData): number {
  return (limit.modelUsage ?? []).reduce((sum, usage) => sum + usage.cost, 0);
}

function formatLimitModels(limit: LimitData): string {
  if (!Array.isArray(limit.model) || limit.model.length === 0) {
    return "All models";
  }
  return limit.model.join(", ");
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}
