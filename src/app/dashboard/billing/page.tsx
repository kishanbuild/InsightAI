import BilingForm from "@/components/BilingForm";
import Navbar from "@/components/Navbar";
import { Footer } from "@/components/ui/large-name-footer";
import { getUserSubscriptionPlan } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export default async function Page() {
  const subscriptionPlan = await getUserSubscriptionPlan();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 pb-16">
        <BilingForm subscriptionPlan={subscriptionPlan} />
      </div>
      <Footer />
    </div>
  );
}
