'use client';

import { trpc } from '@/app/trpc/client';
import { getUserSubscriptionPlan } from '@/lib/stripe';
import { format } from 'date-fns';
import { Loader2 } from 'lucide-react';
import { FC } from 'react';
import Hero from './Hero';
import { Button } from './ui/button';
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from './ui/card';
import { useToast } from './ui/use-toast';

interface BillingFormProps {
  subscriptionPlan: Awaited<ReturnType<typeof getUserSubscriptionPlan>>;
}

const BillingForm: FC<BillingFormProps> = ({ subscriptionPlan }) => {
  const { toast } = useToast();

  const { mutate: createStripeSession, status } =
    trpc.createStripeSession.useMutation({
      onSuccess: ({ url }) => {
        if (url) window.location.href = url;
        else {
          toast({
            title: 'There was a problem',
            description: 'Please try again in a moment',
            variant: 'destructive',
          });
        }
      },
    });

  return (
    <Hero className="max-w-5xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          createStripeSession({ isYearly: false }); // Default to monthly for billing page
        }}
        className="mt-12"
      >
        <Card>
          <CardHeader>
            <CardTitle>Subscription Plan</CardTitle>
            <CardDescription>
              You are currently on the{' '}
              <strong>{subscriptionPlan.name}</strong> plan.
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex flex-col items-start space-y-2 md:flex-row md:justify-between md:space-x-0">
            <Button type="submit">
                {status === "pending" ? (
                    <Loader2 className="mr-4 h-4 w-4 animate-spin" />
                        ) : null}

                {subscriptionPlan.isSubscribed ? 'Manage Subscription' : 'Upgrade to PRO'}
            </Button>


            {subscriptionPlan.isSubscribed && (
              <p className="rounded-full text-xs font-medium">
                {subscriptionPlan.isCanceled
                  ? 'Your plan will be cancelled on '
                  : 'Your plan renews on '}
                {format(
                  subscriptionPlan.stripeCurrentPeriodEnd!,
                  'dd.MM.yyyy'
                )}
                .
              </p>
            )}
          </CardFooter>
        </Card>
      </form>
    </Hero>
  );
};

export default BillingForm;
