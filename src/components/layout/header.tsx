import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";

export function Header() {
  return (
    <header className="border-b">
      <div className="shell flex h-20 items-center justify-between sm:h-24">
        <Link
          href="/"
          className="flex items-center gap-2 text-xl font-semibold tracking-tight sm:text-2xl"
        >
          <Image
            src="/icon.svg"
            width={38}
            height={38}
            alt=""
            className="size-8 sm:size-10"
          />
          Tokomak
        </Link>
        <Badge
          variant="outline"
          className="bg-card py-1.5 text-muted-foreground max-[360px]:px-2"
        >
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-primary shadow-[0_0_8px_var(--primary)]"
          />
          In development
        </Badge>
      </div>
    </header>
  );
}
