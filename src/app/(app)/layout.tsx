import { LogOut } from "lucide-react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { PaperCard } from "@/components/ui/PaperCard";
import { getAuthMemberState, signOutAction } from "@/modules/auth/actions";
import { PrivacyCurtainProvider } from "@/modules/auth/context";
import { getJourneySnapshot } from "@/modules/journey/queries";

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, member } = await getAuthMemberState();
  if (!isAuthenticated) {
    redirect("/login");
  }

  if (!member) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF6F0] p-4">
        <PaperCard className="w-full max-w-md space-y-4 text-center">
          <h1 className="font-serif-editorial text-xl font-semibold text-[#2D2622]">
            Chưa có quyền truy cập
          </h1>
          <p className="text-sm text-[#786B63]">
            Tài khoản này chưa được gắn vào không gian cặp đôi.
          </p>
          <form action={signOutAction}>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C86D5B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B35A49]"
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </button>
          </form>
        </PaperCard>
      </div>
    );
  }

  const { settings } = await getJourneySnapshot();
  const spaceTitle = settings?.spaceTitle ?? "Hành trình của chúng mình";

  return (
    <PrivacyCurtainProvider member={member}>
      <AppShell spaceTitle={spaceTitle}>{children}</AppShell>
    </PrivacyCurtainProvider>
  );
}
