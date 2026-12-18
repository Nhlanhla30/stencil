import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getArtistById } from "@/lib/store";
import OnboardingForm from "./onboarding-form";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  // Already has a profile — nothing to onboard.
  if (await getArtistById(session.uid)) redirect("/dashboard");

  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="font-head text-4xl font-extrabold uppercase">Set up your booking profile</h1>
      <p className="mt-2 max-w-xl text-sm text-inksoft">
        This is what clients see on your link-in-bio page. You can book clients from your dashboard
        straight away — your public page goes live once Stencil approves your account.
      </p>
      <OnboardingForm />
    </div>
  );
}
