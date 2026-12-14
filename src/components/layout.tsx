import { CircleHelp } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { useMe } from "../lib/api.ts";
import { cn } from "../lib/utils.ts";
import { AccountArea } from "./account-area.tsx";
import { ThemeButton } from "./theme-button.tsx";
import { Alert } from "./ui/alert.tsx";
import { Button, buttonVariants } from "./ui/button.tsx";

function TilesMark() {
  return (
    <svg className="brand-mark size-7" viewBox="0 0 64 64" aria-hidden="true">
      <rect
        className="fill-primary"
        x="1"
        y="1"
        width="29"
        height="29"
        rx="5"
      />
      <rect
        className="fill-primary/70"
        x="34"
        y="1"
        width="29"
        height="29"
        rx="5"
      />
      <rect
        className="fill-primary/45"
        x="1"
        y="34"
        width="29"
        height="29"
        rx="5"
      />
      <rect
        className="fill-primary"
        x="34"
        y="34"
        width="29"
        height="29"
        rx="5"
      />
      <path
        className="stroke-primary-foreground"
        d="M44.4 45.6a4.3 4.3 0 1 1 6.6 3.6c-1.5 1-2.5 1.8-2.5 3.4v.3"
        fill="none"
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      <circle className="fill-primary-foreground" cx="48.5" cy="57.6" r="2.2" />
    </svg>
  );
}

const LINKS = [
  ["/", "Games"],
  ["/how-to-play", "How to play"],
] as const;

function useCurrent(): (to: string) => "page" | undefined {
  const { pathname } = useLocation();
  const here = pathname.startsWith("/g/") ? "/" : pathname;
  return (to) => (to === here ? "page" : undefined);
}

function Header() {
  const current = useCurrent();
  return (
    <header className="site-header sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
      <a
        className="skip-link sr-only rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
        href="#main"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-x-2 px-4 sm:gap-x-4 md:h-16">
        <Link
          className="brand flex shrink-0 items-center gap-2 text-base font-bold sm:text-lg tracking-tight text-foreground no-underline"
          to="/"
        >
          <TilesMark />
          <span className="uppercase sm:tracking-wider">Guessdle</span>
        </Link>
        <nav className="nav hidden gap-1 md:flex" aria-label="Main">
          {LINKS.map(([to, label]) => (
            <Link
              key={to}
              to={to}
              aria-current={current(to)}
              className="rounded-md bg-transparent px-3 py-1.5 text-sm lowercase text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline aria-[current=page]:font-bold aria-[current=page]:text-foreground aria-[current=page]:underline"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="tools flex min-w-0 flex-1 items-center justify-end gap-1 sm:gap-2">
          <Link
            id="help-link"
            to="/how-to-play"
            aria-label="How to play"
            title="How to play"
            aria-current={current("/how-to-play")}
            className={cn(
              buttonVariants({ variant: "ghost", size: "icon" }),
              "size-9 aria-[current=page]:bg-secondary md:hidden",
            )}
          >
            <CircleHelp aria-hidden="true" />
          </Link>
          <ThemeButton />
          <AccountArea />
        </div>
      </div>
    </header>
  );
}

function Footer() {
  const current = useCurrent();
  const { data: user } = useMe();
  const links = [
    ...LINKS,
    ["/privacy", "Privacy"] as const,
    ...(user ? [] : [["/login", "Sign in"] as const]),
  ];
  return (
    <footer className="site-footer mt-auto border-t">
      <div className="footer-inner mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>Guessdle: new games to guess every day.</p>
        <nav className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Footer">
          {links.map(([to, label]) => (
            <Link
              key={to}
              to={to}
              aria-current={current(to)}
              className="whitespace-nowrap lowercase text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}

function ResetNotice() {
  const [shown, setShown] = useState(true);
  if (!shown) {
    return null;
  }
  return (
    <p
      id="reset-notice"
      role="status"
      className="mb-6 flex flex-wrap items-center gap-3 rounded-lg bg-warn-bg px-4 py-3 text-sm text-warn"
    >
      Guessdle now hosts many games. Your saved guesses in this browser were
      reset once; sign in to keep your progress across devices.
      <Button variant="ghost" size="sm" onClick={() => setShown(false)}>
        Dismiss
      </Button>
    </p>
  );
}

function BanNotice() {
  const { data: user } = useMe();
  if (!user?.banned) {
    return null;
  }
  return (
    <Alert id="ban-notice" variant="error" role="status" className="mb-6">
      Your account is banned, so your games and playlists are hidden from other
      players and you cannot create or change games or playlists. You can still
      play. Reason: {user.banReason}
    </Alert>
  );
}

export function Layout({
  legacyWiped,
  children,
}: {
  legacyWiped: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <Header />
      <main
        id="main"
        className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-10"
      >
        <BanNotice />
        {legacyWiped && <ResetNotice />}
        {children}
      </main>
      <Footer />
    </>
  );
}
