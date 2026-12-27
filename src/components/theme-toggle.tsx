"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { AnimatePresence, motion } from "motion/react";
import { snappySpring } from "@/lib/motion";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const isDark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      aria-label={mounted ? (isDark ? "Use light theme" : "Use dark theme") : "Toggle theme"}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={cn(
        "pressable focus-ring relative grid size-8 place-items-center overflow-hidden rounded-full text-muted-foreground hover:bg-muted hover:text-foreground",
        className,
      )}
    >
      {mounted ? (
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={isDark ? "moon" : "sun"}
            initial={{ opacity: 0, rotate: -55, scale: 0.75 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 55, scale: 0.75 }}
            transition={snappySpring}
            className="absolute inset-0 grid place-items-center"
          >
            {isDark ? <Moon className="size-[15px]" /> : <Sun className="size-[15px]" />}
          </motion.span>
        </AnimatePresence>
      ) : (
        <span className="size-[15px]" aria-hidden="true" />
      )}
    </button>
  );
}
