"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, User, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { AUTH_CHANGE_EVENT, clientGetCurrentUser } from "@/lib/client-store";

const NAV_LINKS = [
  { label: "Discover", href: "/#experience" },
  { label: "Facilities", href: "/#facilities" },
  { label: "Rooms", href: "/rooms" },
  { label: "Dining", href: "/#dining-section" },
  { label: "About", href: "/#about" },
];

export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const syncAuth = () => {
      const user = clientGetCurrentUser();
      setIsLoggedIn(Boolean(user));
      setIsAdmin(Boolean(user?.roles?.includes("admin")));
    };
    syncAuth();
    window.addEventListener(AUTH_CHANGE_EVENT, syncAuth);
    window.addEventListener("storage", syncAuth);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, [pathname]);

  return (
    <>
      <header
        className={cn(
          "no-print fixed top-0 left-0 right-0 z-50 transition-all duration-500",
          scrolled
            ? "bg-[#090909]/85 backdrop-blur-md border-b border-white/10 py-4"
            : "bg-gradient-to-b from-[#090909]/80 to-transparent py-6"
        )}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 lg:px-10">
          {/* Brand Wordmark */}
          <Link
            href="/"
            className="font-serif text-2xl tracking-[0.28em] text-[#F4F0E8] hover:text-[#C7A66A] transition-colors"
            aria-label="AURELIA Home"
          >
            AURELIA
          </Link>

          {/* Desktop Navigation */}
          <nav
            className="hidden lg:flex items-center gap-8"
            aria-label="Primary Navigation"
          >
            {NAV_LINKS.map((item) => {
              const isActive =
                item.href === "/rooms" && pathname.startsWith("/rooms");
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={cn(
                    "text-[11px] uppercase tracking-[0.22em] transition-colors",
                    isActive
                      ? "text-[#C7A66A]"
                      : "text-[#A7A29A] hover:text-[#F4F0E8]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-4">
            {isAdmin && (
              <Link
                href="/admin"
                className="hidden md:inline-block text-[11px] uppercase tracking-[0.2em] text-[#C7A66A] hover:text-[#F4F0E8] transition-colors"
              >
                Admin
              </Link>
            )}

            <Link
              href={isLoggedIn ? "/account" : "/login"}
              className="hidden sm:inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[#A7A29A] hover:text-[#F4F0E8] transition-colors"
              aria-label={isLoggedIn ? "My Account" : "Sign In"}
            >
              <User className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>{isLoggedIn ? "Account" : "Sign In"}</span>
            </Link>

            <Link
              href="/booking"
              className="hidden sm:inline-flex items-center bg-[#C7A66A] text-[#090909] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] hover:bg-[#d6b981] transition-colors"
            >
              Book Now
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="lg:hidden p-2 text-[#F4F0E8] hover:text-[#C7A66A] transition-colors"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? (
                <X className="h-5 w-5" strokeWidth={1.5} />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Navigation */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            className="no-print fixed inset-0 z-40 bg-[#090909]/98 backdrop-blur-lg pt-28 px-8 flex flex-col justify-between pb-12 lg:hidden"
          >
            <nav className="flex flex-col gap-6" aria-label="Mobile Navigation">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="font-serif text-3xl tracking-[0.08em] text-[#F4F0E8] border-b border-white/10 pb-4 hover:text-[#C7A66A] transition-colors"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href={isLoggedIn ? "/account" : "/login"}
                onClick={() => setMenuOpen(false)}
                className="font-serif text-2xl tracking-[0.08em] text-[#A7A29A] border-b border-white/10 pb-4 hover:text-[#F4F0E8] transition-colors"
              >
                {isLoggedIn ? "My Account" : "Sign In"}
              </Link>
              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setMenuOpen(false)}
                  className="font-serif text-2xl tracking-[0.08em] text-[#C7A66A] border-b border-white/10 pb-4"
                >
                  Admin Dashboard
                </Link>
              )}
            </nav>

            <div className="space-y-4">
              <Link
                href="/booking"
                onClick={() => setMenuOpen(false)}
                className="btn-luxury w-full"
              >
                Book Your Stay
              </Link>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#A7A29A] text-center">
                AURELIA · Beyond the Ordinary
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
