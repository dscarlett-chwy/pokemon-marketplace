"use client";

import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import Link from "next/link";
import { useMarketplace } from "@/store/marketplace";

export function AccountMenu() {
  const { isLoaded, isSignedIn } = useAuth();
  const user = useMarketplace((s) => (s.currentUserId ? s.users[s.currentUserId] : undefined));

  if (!isLoaded) return <div aria-hidden className="skeleton h-9 w-20 rounded-full" />;

  if (!isSignedIn) {
    return (
      <SignInButton mode="modal">
        <button
          type="button"
          className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper hover:bg-accent"
        >
          Sign in
        </button>
      </SignInButton>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {user && (
        <Link
          href={user.handle ? `/u/${user.handle}` : "/profile"}
          className="hidden rounded-full px-2 py-1 text-sm font-medium text-ink-soft hover:bg-ink/5 hover:text-ink sm:inline"
        >
          {user.name}
          <span className="sr-only">, your profile</span>
        </Link>
      )}
      <UserButton />
    </div>
  );
}
