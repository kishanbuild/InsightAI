"use client";

import * as React from "react";
import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export const Accordion = AccordionPrimitive.Root;

export function AccordionItem({ className, ...props }: React.ComponentProps<typeof AccordionPrimitive.Item>) {
  return <AccordionPrimitive.Item className={cn("border-b border-border", className)} {...props} />;
}

export function AccordionTrigger({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        className={cn(
          "focus-ring group flex flex-1 items-start justify-between gap-6 rounded-md py-5 text-left text-[15px] font-medium leading-6 tracking-[-0.015em] transition-colors hover:text-accent",
          className,
        )}
        {...props}
      >
        {children}
        <Plus className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-[var(--ease-out-strong)] group-data-[state=open]:rotate-45 group-data-[state=open]:text-accent" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

export function AccordionContent({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Content>) {
  return (
    <AccordionPrimitive.Content
      className="overflow-hidden text-sm text-muted-foreground data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
      {...props}
    >
      <div className={cn("max-w-2xl pb-6 pr-10 leading-[1.75]", className)}>{children}</div>
    </AccordionPrimitive.Content>
  );
}
