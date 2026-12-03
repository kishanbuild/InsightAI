import Dashboard from "@/components/Dashboard";
import Navbar from "@/components/Navbar";
import { Footer } from "@/components/ui/large-name-footer";
import { db } from "@/db";
import { getUserSubscriptionPlan } from "@/lib/stripe";
import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function Page() {
  let user = null;
  try {
    user = await currentUser();
  } catch {
    user = null;
  }

  if (!user?.id) {
    redirect("/auth-callback?origin=dashboard");
  }

  const dbUser = await db.user.findFirst({
    where: { id: user.id },
    select: { id: true },
  });

  if (!dbUser) {
    redirect("/auth-callback?origin=dashboard");
  }

  const subscriptionPlan = await getUserSubscriptionPlan();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 pt-24 pb-16">
        <Dashboard subscriptionPlan={subscriptionPlan} />
      </div>
      <Footer />
    </div>
  );
}
