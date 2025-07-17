import { cn } from "@/lib/utils";

interface HeroProps {
  className?: string;
  children: React.ReactNode;
}

const Hero = ({ className, children }: HeroProps) => (
  <div
    className={cn(
      "mx-auto w-full max-w-screen-xl px-2.5 md:px-20",
      className
    )}
  >
    {children}
  </div>
);

export default Hero;
