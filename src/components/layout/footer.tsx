import { version } from "../../../package.json";

export function Footer() {
  return (
    <footer className="border-t text-sm text-muted-foreground">
      <div className="shell flex h-18 items-center justify-between sm:h-20">
        <small className="text-inherit">© {new Date().getFullYear()} Tokomak</small>
        <span className="flex items-center gap-2 font-mono text-xs">
          <svg
            aria-hidden="true"
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          >
            <path d="M3 3h9l10 10-9 9L3 12Z" />
            <circle cx="8" cy="8" r="1" />
          </svg>
          v{version}
        </span>
      </div>
    </footer>
  );
}
