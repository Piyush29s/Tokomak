"use client";

import { ArrowUpRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Brand } from "./brand";

const links = [
  ["Home", "/"],
  ["How It Works", "/#how-it-works"],
  ["Methodology", "/methodology"],
];

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [processVisible, setProcessVisible] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const section = document.getElementById("how-it-works");
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => setProcessVisible(entry.isIntersecting),
      { rootMargin: "-10% 0px -25%" },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [path]);
  const active = path === "/" && processVisible ? "/#how-it-works" : path;
  return (
    <header
      className="site-header"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onClick={(event) => {
        if ((event.target as Element).closest("a")) setOpen(false);
      }}
    >
      <div className="shell nav-bar">
        <Brand />
        <button
          ref={toggle}
          className="icon-button menu-toggle"
          type="button"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls="navigation"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav id="navigation" aria-label="Primary" data-open={open}>
          {links.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              aria-current={active === href ? "location" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <Link
          className="button primary nav-action"
          href="/optimizer"
          prefetch={false}
          aria-current={path === "/optimizer" ? "page" : undefined}
        >
          Optimize <ArrowUpRight size={18} />
        </Link>
      </div>
    </header>
  );
}
