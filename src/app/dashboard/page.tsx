import Dashboard from '@/components/Dashboard';
import { db } from '@/db';
import { getUserSubscriptionPlan } from '@/lib/stripe';
import { currentUser } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import Navbar from '@/components/Navbar';
import{ Footer } from '@/components/ui/large-name-footer';

export default async function Page() {
  const user = await currentUser();

  if (!user || !user.id) {
    redirect('/auth-callback?origin=dashboard');
  }

  const dbUser = await db.user.findFirst({
    where: {
      id: user.id,
    },
  });

  if (!dbUser) {
    redirect('/auth-callback?origin=dashboard');
  }

  const subscriptionPlan = await getUserSubscriptionPlan();

  return (
    <>
      <Navbar />
      <div className='mt-25 mb-25'>
      <Dashboard subscriptionPlan={subscriptionPlan} />
      </div>
      <Footer />
    </>
  );
};
