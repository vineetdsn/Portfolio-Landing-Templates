"use client";

import React, { useEffect, useRef, useState } from "react";
import { DoodleSquiggle } from "./Doodles";
import { PROFILE_DATA } from "./data";

export function Navbar({ onOpenContact }: { onOpenContact: () => void }) {
  const [activeNav, setActiveNav] = useState("");
  const manualLockUntil = useRef(0);

  const navItems = [
    { id: "about", label: "About", href: "#about" },
    { id: "work", label: "Work", href: "#work" },
    { id: "skills", label: "Skills", href: "#skills" },
    { id: "experience", label: "Experience", href: "#experience" },
    { id: "contact", label: "Contact", href: "#contact" },
  ];

  useEffect(() => {
    const ids = ["about", "work", "skills", "experience", "contact"];
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < manualLockUntil.current) return;
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveNav(visible[0].target.id);
        }
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] }
    );

    sections.forEach((sec) => observer.observe(sec));
    const onScroll = () => {
      if (Date.now() < manualLockUntil.current) return;
      if (window.scrollY < 260) setActiveNav("");
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <header className="atelier-topbar">
      <div className="wrap flex items-center justify-between w-full" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {/* Brand / Logo */}
        <a href="#top" className="atelier-brand" onClick={() => setActiveNav("")}>
          <span>{PROFILE_DATA.name}</span>
          <span className="brand-dot" />
        </a>

        {/* Navigation Links */}
        <nav className="atelier-nav" aria-label="Main Navigation">
          {navItems.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                className="atelier-nav-link"
                onClick={() => {
                  manualLockUntil.current = Date.now() + 900;
                  setActiveNav(item.id);
                }}
              >
                {item.label}
                {isActive && (
                  <span style={{ position: "absolute", bottom: -6, left: 0, width: "100%", height: 8, display: "block", pointerEvents: "none" }}>
                    <DoodleSquiggle color="#F43F5E" width="100%" height={8} />
                  </span>
                )}
              </a>
            );
          })}
        </nav>

        {/* Contact CTA Button */}
        <button
          onClick={onOpenContact}
          className="nav-cta-btn"
          aria-label="Open contact dialog"
        >
          <span>Let&apos;s talk</span>
          <span style={{ color: "#F43F5E" }}>↗</span>
        </button>
      </div>
    </header>
  );
}
