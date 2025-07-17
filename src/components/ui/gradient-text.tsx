import { cn } from "@/lib/utils";
import * as React from "react";

interface GradientTextProps extends React.HTMLAttributes<HTMLDivElement> {
  colors?: string[];
  animationSpeed?: number;
  asBackground?: boolean; // ← NEW: for background gradient (e.g., buttons)
}

export function GradientText({
  children,
  className,
  colors = ["#7182ff", "#4ae070", "#3cff52"],
  animationSpeed = 4,
  asBackground = false, // ← NEW
  ...props
}: GradientTextProps) {
  const gradient = `radial-gradient(circle, ${colors.join(", ")})`;

  const style = {
    backgroundImage: gradient,
    backgroundSize: "200% auto",
    animationDuration: `${animationSpeed}s`,
    ...(asBackground
      ? {
          // For button backgrounds
          backgroundClip: "border-box",
          color: "white",
        }
      : {
          // For text
          backgroundClip: "text",
          WebkitBackgroundClip: "text",
          color: "transparent",
          WebkitTextFillColor: "transparent",
        }),
  };

  return (
    <div
      className={cn(
        "relative inline-block animate-radial-shine",
        className
      )}
      style={style}
      {...props}
    >
      {children}
    </div>
  );
}
