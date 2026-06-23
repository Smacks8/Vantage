import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth-helpers";
import { Sidebar } from "@/components/Sidebar";
import { OnboardingGate } from "@/components/onboarding/OnboardingGate";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="flex min-h-screen">
      <Sidebar
        user={{ name: user.name, email: user.email, image: user.image }}
      />
      <main className="flex-1 lg:pl-64">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          {children}
        </div>
      </main>
      <OnboardingGate complete={user.onboardingComplete} />
    </div>
  );
}
