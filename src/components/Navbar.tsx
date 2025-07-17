'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X, ArrowRight } from 'lucide-react'
import {
  SignUpButton,
  UserButton,
  useUser,
} from '@clerk/nextjs'
import { Button } from '@/components/ui/button'
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils'
import { GradientText } from './ui/gradient-text'
import { ThemeToggle } from './ui/theme-toggle'

const menuItems = [
  { name: 'Dashboard', href: '/dashboard' },
  { name: 'Features', href: '#features' },
  { name: 'Pricing', href: '/pricing' },
]

export default function Navbar() {
  const [menuState, setMenuState] = React.useState(false)
  const [isScrolled, setIsScrolled] = React.useState(false)
  const { isSignedIn } = useUser()
  const pathname = usePathname()

  React.useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  React.useEffect(() => {
    setMenuState(false) // Close menu on route change
  }, [pathname])

  return (
    <header>
      <nav data-state={menuState && 'active'} className="fixed top-0 z-20 w-full group">
        <div
          className={cn(
            'mx-auto mt-2 w-full max-w-6xl px-6 transition-all duration-300 sm:px-6 lg:px-12',
            isScrolled && 'bg-background/50 dark:bg-background/50 rounded-2xl border border-border/50 dark:border-border/50 backdrop-blur-lg max-w-5xl lg:px-5'
          )}
        >

          <div className="relative flex flex-wrap items-center justify-between gap-6 py-3 lg:gap-0 lg:py-4">
            {/* Logo & Mobile Button */}
            <div className="flex w-full justify-between lg:w-auto">
              <Link
                href="/"
                aria-label="home"
                className="flex items-center space-x-2 leading-none"
              >
                <Logo className="h-5 w-auto" />
                <GradientText
                  className="block text-transparent bg-clip-text bg-gradient-to-r from-[#7182ff] via-[#54e7a3] to-[#3cff52] font-bold tracking-wide text-lg leading-[1.15] mt-[1px]"
                >
                  Insight AI
                </GradientText>
              </Link>

              <button
                onClick={() => setMenuState(!menuState)}
                aria-label={menuState ? 'Close Menu' : 'Open Menu'}
                className="relative z-20 -m-2.5 -mr-1 block cursor-pointer p-2.5 lg:hidden"
              >
                <Menu className="group-data-[state=active]:scale-0 group-data-[state=active]:opacity-0 m-auto size-6 duration-200 text-foreground dark:text-foreground" />
                <X className="group-data-[state=active]:scale-100 group-data-[state=active]:opacity-100 absolute inset-0 m-auto size-6 scale-0 opacity-0 duration-200 text-foreground dark:text-foreground" />
              </button>
            </div>

            {/* Desktop Menu */}
            <div className="absolute inset-0 m-auto hidden size-fit lg:block">
              <ul className="flex gap-8 text-sm">
                {menuItems.map((item, index) => (
                  <li key={index}>
                    <Link
                      href={item.href}
                      className="text-muted-foreground dark:text-muted-foreground hover:text-accent-foreground dark:hover:text-accent-foreground block duration-150"
                    >
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Mobile Menu + Auth Buttons */}
            <div className="bg-background dark:bg-background group-data-[state=active]:block lg:group-data-[state=active]:flex mb-6 hidden w-full flex-wrap items-center justify-end space-y-8 rounded-3xl border border-border dark:border-border p-6 shadow-2xl shadow-zinc-300/20 dark:shadow-zinc-950/40 md:flex-nowrap lg:m-0 lg:flex lg:w-fit lg:gap-6 lg:space-y-0 lg:border-transparent lg:bg-transparent lg:p-0 lg:shadow-none dark:shadow-none dark:lg:bg-transparent">
              <div className="lg:hidden">
                <ul className="space-y-6 text-base">
                  {menuItems.map((item, index) => (
                    <li key={index}>
                      <Link
                        href={item.href}
                        className="text-muted-foreground dark:text-muted-foreground hover:text-accent-foreground dark:hover:text-accent-foreground block duration-150"
                      >
                        {item.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex w-full flex-col space-y-3 sm:flex-row sm:gap-3 sm:space-y-0 md:w-fit lg:items-center">
                <ThemeToggle className="lg:mr-3" />
                {!isSignedIn ? (
                  <>
                    <SignUpButton>
                      <Link href="/dashboard">
                        <GradientText
                          asBackground
                          className={buttonVariants({
                            size: "sm",
                            className: `
         text-lg font-semibold rounded-3xl 
        text-white shadow-md transition-all duration-300 ease-in-out
        hover:scale-[1.03] hover:shadow-xl hover:brightness-110 active:scale-[0.98]
      `,
                          })}
                        >
                          <span className="flex items-center">
                            Get Started
                            <ArrowRight className="ml-2 group-hover:translate-x-1 transition-transform duration-300" />
                          </span>
                        </GradientText>
                      </Link>
                    </SignUpButton>
                  </>
                ) : (
                  <>
                    <Link href="/dashboard">
                      <Button variant="outline" size="sm">
                        Dashboard
                      </Button>
                    </Link>
                    <UserButton afterSignOutUrl="/" />
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>
    </header>
  )
}

function Logo({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="url(#brain-gradient)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('h-5 w-5', className)}
    >
      <defs>
        <linearGradient id="brain-gradient" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7182ff" />
          <stop offset="50%" stopColor="#54e7a3" />
          <stop offset="100%" stopColor="#3cff52" />
        </linearGradient>
      </defs>
      <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" />
      <path d="M9 13a4.5 4.5 0 0 0 3-4" />
      <path d="M6.003 5.125A3 3 0 0 0 6.401 6.5" />
      <path d="M3.477 10.896a4 4 0 0 1 .585-.396" />
      <path d="M6 18a4 4 0 0 1-1.967-.516" />
      <path d="M12 13h4" />
      <path d="M12 18h6a2 2 0 0 1 2 2v1" />
      <path d="M12 8h8" />
      <path d="M16 8V5a2 2 0 0 1 2-2" />
      <circle cx="16" cy="13" r=".5" />
      <circle cx="18" cy="3" r=".5" />
      <circle cx="20" cy="21" r=".5" />
      <circle cx="20" cy="8" r=".5" />
    </svg>
  )
}
