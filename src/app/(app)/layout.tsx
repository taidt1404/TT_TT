import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { getCurrentMember } from "@/modules/auth/actions";
import { PrivacyCurtainProvider } from "@/modules/auth/context";
import { getJourneySnapshot } from "@/modules/journey/queries";

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const member = await getCurrentMember();
  if (!member) {
    redirect("/login");
  }

  const { settings } = await getJourneySnapshot();
  const spaceTitle = settings?.spaceTitle ?? "Hành trình của chúng mình";

  return (
    <PrivacyCurtainProvider member={member}>
      <AppShell spaceTitle={spaceTitle}>{children}</AppShell>
    </PrivacyCurtainProvider>
  );
}
