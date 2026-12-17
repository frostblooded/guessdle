import { useRef, useState } from "react";
import { useOutsideClick } from "../lib/effects.ts";
import { Link } from "react-router";
import { signOut, type AccountUser } from "../account.ts";
import { profilePath } from "../game/playlists.ts";
import { forgetAllGames } from "../game/game-state.ts";
import { browserFetch, useMe } from "../lib/api.ts";
import { cn } from "../lib/utils.ts";
import { buttonVariants } from "./ui/button.tsx";

async function signOutAndLeave(): Promise<void> {
  if (await signOut(browserFetch)) {
    forgetAllGames(localStorage);
    location.assign("/");
  }
}

const menuItem =
  "block w-full cursor-pointer rounded-md bg-card px-3 py-2 text-left text-sm text-foreground no-underline hover:bg-muted";

function UserMenu({ user }: { user: AccountUser }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useOutsideClick(root, open, () => setOpen(false));

  return (
    <div
      ref={root}
      className="user-menu relative min-w-0"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          button.current?.focus();
        }
      }}
    >
      <button
        ref={button}
        id="user-menu-button"
        type="button"
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "max-w-48 min-w-0 gap-2 px-1.5 max-sm:size-9 max-sm:justify-center max-sm:p-0 sm:pr-3",
        )}
        aria-expanded={open}
        aria-controls="user-menu-panel"
        aria-label={`Account menu for ${user.name}${user.friendRequests ? `, ${user.friendRequests} friend requests` : ""}`}
        onClick={() => setOpen(!open)}
      >
        <span
          id="account-avatar"
          aria-hidden="true"
          className="relative grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
        >
          {(user.name[0] ?? "?").toUpperCase()}
          {user.friendRequests > 0 && (
            <span
              id="account-dot"
              className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2 border-card bg-destructive"
            />
          )}
        </span>
        <span
          id="account-name"
          className="user-name hidden min-w-0 truncate sm:block"
        >
          {user.name}
        </span>
      </button>
      <div
        id="user-menu-panel"
        data-overlay
        hidden={!open}
        className="menu absolute right-0 z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl bg-card p-1 shadow-float"
      >
        <p className="menu-label border-b px-3 py-2 text-xs text-muted-foreground">
          Signed in as{" "}
          <strong id="menu-email" className="break-all text-foreground">
            {user.email}
          </strong>
        </p>
        <Link
          id="profile-link"
          className={menuItem}
          to={user.username === null ? "/profile" : profilePath(user.username)}
          onClick={() => setOpen(false)}
        >
          Profile and playlists
        </Link>
        <Link
          className={menuItem}
          to="/my-games"
          onClick={() => setOpen(false)}
        >
          My games
        </Link>
        <Link
          id="friends-link"
          className={menuItem}
          to="/friends"
          onClick={() => setOpen(false)}
        >
          {user.friendRequests ? `Friends (${user.friendRequests})` : "Friends"}
        </Link>
        <Link
          id="settings-link"
          className={menuItem}
          to="/settings"
          onClick={() => setOpen(false)}
        >
          Settings
        </Link>
        <Link
          id="admin-link"
          className={menuItem}
          to="/admin"
          hidden={!user.admin}
          onClick={() => setOpen(false)}
        >
          {user.pending ? `Admin (${user.pending})` : "Admin"}
        </Link>
        <button
          id="logout-button"
          type="button"
          className={menuItem}
          onClick={() => void signOutAndLeave()}
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

export function AccountArea() {
  const { data: user, isPending } = useMe();
  return (
    <div id="account" className="min-w-0">
      {isPending ? null : user ? (
        <UserMenu user={user} />
      ) : (
        <Link
          id="signin-link"
          to="/login"
          className={buttonVariants({
            size: "sm",
            className:
              "no-underline [--primary:var(--foreground)] [--primary-foreground:var(--band)] [--primary-lift:var(--ink-lift)]",
          })}
        >
          <span>
            Sign in<span className="wide hidden sm:inline"> / Sign up</span>
          </span>
        </Link>
      )}
    </div>
  );
}
