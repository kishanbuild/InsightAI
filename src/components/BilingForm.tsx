"use client";

import { trpc } from "@/app/trpc/client";
import type { getUserSubscriptionPlan } from "@/lib/stripe";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";
import { FC } from "react";
import Hero from "./Hero";
import { Button } from "./ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { useToast } from "./ui/use-toast";

interface BillingFormProps {
  subscriptionPlan: Awaited<ReturnType<typeof getUserSubscriptionPlan>>;
}

const BillingForm: FC<BillingFormProps> = ({ subscriptionPlan }) => {
  const { toast } = useToast();

  const { mutate: createStripeSession, status } =
    trpc.createStripeSession.useMutation({
      onSuccess: ({ url }) => {
        if (url) {
          window.location.href = url;
        } else {
          toast({
            title: "Unable to open checkout",
            description: "Please try again in a moment.",
            variant: "destructive",
          });
        }
      },
      onError: (err) => {
        toast({
          title: "Billing unavailable",
          description: err.message || "Stripe checkout is not configured yet.",
          variant: "destructive",
        });
      },
    });

  return (
    <Hero className="max-w-5xl mt-28">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          createStripeSession({ isYearly: false });
        }}
        className="mt-12"
      >
        <Card>
          <CardHeader>
            <CardTitle>Subscription Plan</CardTitle>
            <CardDescription>
              You are currently on the{" "}
              <strong>{subscriptionPlan.name}</strong> plan.
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex flex-col items-start space-y-2 md:flex-row md:justify-between md:items-center md:space-y-0">
            <Button type="submit" disabled={status === "pending"}>
              {status === "pending" && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              {subscriptionPlan.isSubscribed
                ? "Manage Subscription"
                : "Upgrade to PRO"}
            </Button>

            {subscriptionPlan.isSubscribed &&
              subscriptionPlan.stripeCurrentPeriodEnd && (
                <p className="text-xs font-medium text-muted-foreground">
                  {subscriptionPlan.isCanceled
                    ? "Your plan will be cancelled on "
                    : "Your plan renews on "}
                  {format(
                    new Date(subscriptionPlan.stripeCurrentPeriodEnd),
                    "dd.MM.yyyy"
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
