import BilingForm from '@/components/BilingForm';
import { getUserSubscriptionPlan } from '@/lib/stripe';

export default async function Page() {
  const subscriptionPlan = await getUserSubscriptionPlan();

  return <BilingForm subscriptionPlan={subscriptionPlan} />;
}
