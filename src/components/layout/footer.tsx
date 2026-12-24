import Link from "next/link";

import { Brand } from "./brand";

export function Footer() {
  return (
    <footer className="border-t">
      <div className="shell footer-inner">
        <div>
          <Brand />
          <p>LLM cost analysis for developers and teams.</p>
        </div>
        <nav aria-label="Footer">
          <Link href="/optimizer" prefetch={false}>
            Optimizer
          </Link>
          <Link href="/#how-it-works">How It Works</Link>
          <Link href="/methodology">Methodology</Link>
          <Link href="/privacy">Privacy</Link>
        </nav>
      </div>
    </footer>
  );
}
