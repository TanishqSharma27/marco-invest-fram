"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function BottomNav() {
  const pathname = usePathname() || "/";

  const isHome =
    pathname === "/" ||
    pathname.startsWith("/products") ||
    pathname.startsWith("/product-details") ||
    pathname.startsWith("/plans");
  const isIncome = pathname.startsWith("/my-modules");
  const isSpin = pathname.startsWith("/spin");
  const isTeam =
    pathname.startsWith("/team") || pathname.startsWith("/referral");
  const isProfile =
    pathname.startsWith("/profile") ||
    pathname.startsWith("/bank-details") ||
    pathname.startsWith("/payment-history") ||
    pathname.startsWith("/notifications") ||
    pathname.startsWith("/support") ||
    pathname.startsWith("/profit");

  return (
    <nav className="footer-nav">
      <Link href="/" className={`nav-item ${isHome ? "active" : ""}`}>
        <svg viewBox="0 0 24 24" fill="none">
          <g fill="currentColor">
            <path
              d="M2 12.204c0-2.288 0-3.433.519-4.381c.52-.949 1.468-1.537 3.365-2.715l2-1.241C9.889 2.622 10.892 2 12 2s2.11.622 4.116 1.867l2 1.241c1.897 1.178 2.846 1.766 3.365 2.715c.519.948.519 2.093.519 4.381v1.521c0 3.9 0 5.851-1.172 7.063S17.771 22 14 22h-4c-3.771 0-5.657 0-6.828-1.212S2 17.626 2 13.725z"
              opacity=".5"
            />
            <path d="M9.447 15.398a.75.75 0 1 0-.894 1.205A5.77 5.77 0 0 0 12 17.75a5.77 5.77 0 0 0 3.447-1.147a.75.75 0 1 0-.894-1.205A4.27 4.27 0 0 1 12 16.25a4.27 4.27 0 0 1-2.553-.852" />
          </g>
        </svg>
        <span>Home</span>
      </Link>

      <Link href="/my-modules" className={`nav-item ${isIncome ? "active" : ""}`}>
        <svg viewBox="0 0 24 24" fill="none">
          <g fill="currentColor">
            <path
              d="M12 22c-4.714 0-7.071 0-8.536-1.465C2 19.072 2 16.714 2 12s0-7.071 1.464-8.536C4.93 2 7.286 2 12 2s7.071 0 8.535 1.464C22 4.93 22 7.286 22 12s0 7.071-1.465 8.535C19.072 22 16.714 22 12 22"
              opacity=".5"
            />
            <path d="M12 5.25a.75.75 0 0 1 .75.75v12a.75.75 0 0 1-1.5 0V6a.75.75 0 0 1 .75-.75m-5 3a.75.75 0 0 1 .75.75v9a.75.75 0 0 1-1.5 0V9A.75.75 0 0 1 7 8.25m10 4a.75.75 0 0 1 .75.75v5a.75.75 0 0 1-1.5 0v-5a.75.75 0 0 1 .75-.75" />
          </g>
        </svg>
        <span>Income</span>
      </Link>

      <Link
        href="/spin"
        className={`nav-spin ${isSpin ? "active" : ""}`}
        aria-label="Lucky Wheel Task"
      >
        <span className="nav-spin__btn">
          <svg className="nav-spin__wheel" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="46" fill="#060D09" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M50 50 L50 6 A44 44 0 0 1 81 19 Z" fill="#2BFB76" />
            <path d="M50 50 L81 19 A44 44 0 0 1 94 50 Z" fill="#FFFFFF" />
            <path d="M50 50 L94 50 A44 44 0 0 1 81 81 Z" fill="#103821" />
            <path d="M50 50 L81 81 A44 44 0 0 1 50 94 Z" fill="#2BFB76" />
            <path d="M50 50 L50 94 A44 44 0 0 1 19 81 Z" fill="#FFFFFF" />
            <path d="M50 50 L19 81 A44 44 0 0 1 6 50 Z" fill="#103821" />
            <path d="M50 50 L6 50 A44 44 0 0 1 19 19 Z" fill="#2BFB76" />
            <path d="M50 50 L19 19 A44 44 0 0 1 50 6 Z" fill="#FFFFFF" />
            <circle cx="50" cy="50" r="14" fill="#FFFFFF" />
            <circle cx="50" cy="50" r="7" fill="#061D0F" />
          </svg>
        </span>
        <span>Task</span>
      </Link>

      <Link href="/team" className={`nav-item ${isTeam ? "active" : ""}`}>
        <svg viewBox="0 0 24 24" fill="none">
          <g fill="currentColor">
            <circle cx="15" cy="6" r="3" opacity=".5" />
            <ellipse cx="16" cy="17" opacity=".5" rx="5" ry="3" />
            <circle cx="9.001" cy="6" r="4" />
            <ellipse cx="9.001" cy="17.001" rx="7" ry="4" />
          </g>
        </svg>
        <span>Team</span>
      </Link>

      <Link href="/profile" className={`nav-item ${isProfile ? "active" : ""}`}>
        <svg viewBox="0 0 24 24" fill="none">
          <g fill="currentColor">
            <path
              d="M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12S6.477 2 12 2s10 4.477 10 10"
              opacity=".5"
            />
            <path d="M16.807 19.011A8.46 8.46 0 0 1 12 20.5a8.46 8.46 0 0 1-4.807-1.489c-.604-.415-.862-1.205-.51-1.848C7.41 15.83 8.91 15 12 15s4.59.83 5.318 2.163c.35.643.093 1.433-.511 1.848M12 12a3 3 0 1 0 0-6a3 3 0 0 0 0 6" />
          </g>
        </svg>
        <span>Profile</span>
      </Link>
    </nav>
  );
}
