import { Lock } from "lucide-react";
import type { PrivacyVisibility } from "@/modules/auth/types";

export function VisibilityBadge({ visibility }: { visibility: PrivacyVisibility }) {
  if (visibility !== "owner_only") return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#5C5470]/10 px-2.5 py-0.5 text-xs font-medium text-[#5C5470]">
      <Lock className="h-3 w-3" />
      Riêng tư
    </span>
  );
}
