import Dashboard from "@/components/Dashboard";
import { db } from "@/db";
import { getUserSubscriptionPlan } from "@/lib/stripe";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import { Footer } from "@/components/ui/large-name-footer";
import { use } from "react";

export const dynamic = 'force-dynamic'; // prevent static caching

export default async function Page() {
  try {
    const session = await auth();
    const userId = session.userId;

    if (!userId) {
      redirect("/auth-callback?origin=dashboard");
    }

    const dbUser = await db.user.findFirst({
      where: {
        id: userId,
      },
    });

    if (!dbUser) {
      redirect("/auth-callback?origin=dashboard");
    }

    const subscriptionPlan = await getUserSubscriptionPlan();

    return (
      <>
        <Navbar />
        <div className="pt-20">
          <Dashboard subscriptionPlan={subscriptionPlan} />
        </div>
        <Footer />
      </>
    );
  } catch (error) {
    console.error("[Page] Error occurred", { error });
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-4">
        <h1 className="text-2xl font-bold text-red-600 mb-2">Error Loading Dashboard</h1>
        <p className="text-zinc-700">An unexpected error occurred. Please try again later.</p>
      </div>
    );
  }
}
