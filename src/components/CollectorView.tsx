"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useListingRows } from "@/lib/listing-rows";
import type { User } from "@/lib/types";
import { useHydrated } from "@/store/hydration";
import { dealOf, tradeableItems, useMarketplace } from "@/store/marketplace";
import { useNotice } from "@/store/notice";
import { CardImage } from "./CardImage";
import { CardTile } from "./CardTile";
import { CopyLinkButton } from "./CopyLinkButton";
import { OfferForm } from "./OfferForm";
import { ProfileOverview } from "./ProfileOverview";
import { SignInPrompt } from "./SignInGate";
import { CardGridSkeleton } from "./Skeletons";

const linkStyle = "font-medium text-accent underline decoration-accent/30 underline-offset-4 hover:decoration-accent";

export function CollectorView({ user, completedTrades }: { user: User | null; completedTrades: number }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const me = useMarketplace((s) => s.currentUserId);
  const users = useMarketplace((s) => s.users);
  const items = useMarketplace((s) => s.items);
  const listings = useMarketplace((s) => s.listings);
  const offers = useMarketplace((s) => s.offers);
  const cards = useMarketplace((s) => s.cards);
  const makeDirectOffer = useMarketplace((s) => s.makeDirectOffer);
  const show = useNotice((s) => s.show);
  /** The cards asked for when the trade form opened, or null while it's closed. */
  const [proposing, setProposing] = useState<string[] | null>(null);
  const [view, setView] = useState<"mine" | "public">("mine");
  const rows = useListingRows();
  const forSale = rows.filter((r) => r.listing.sellerId === user?.id && r.listing.status === "active");
  const open = useMemo(
    () => (user ? tradeableItems({ items, listings, offers }, user.id).reverse() : []),
    [items, listings, offers, user],
  );

  // Collectors with nothing visible aren't in the shared data, but a direct offer needs to know them.
  useEffect(() => {
    if (user && hydrated && !users[user.id]) useMarketplace.setState((s) => ({ users: { ...s.users, [user.id]: user } }));
  }, [user, users, hydrated]);

  if (!user) {
    return (
      <div className="space-y-3">
        <h1 className="font-display text-title font-bold">No collector goes by that handle</h1>
        <p className="text-ink-soft">Check the link with whoever shared it. Handles can change.</p>
        <Link href="/" className={linkStyle}>
          Back to the marketplace
        </Link>
      </div>
    );
  }
  if (!hydrated) return <CardGridSkeleton label="Loading collector" />;

  const isMe = user.id === me;
  const path = `/u/${user.handle}`;
  const openOffer =
    me &&
    Object.values(offers).find(
      (o) =>
        o.listingId === null &&
        o.status === "pending" &&
        [o.buyerId, o.sellerId].includes(me) &&
        [o.buyerId, o.sellerId].includes(user.id),
    );
  const ask = (itemIds: string[]) => {
    setProposing(itemIds);
    requestAnimationFrame(() => document.getElementById("trade-heading")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <div className="space-y-12">
      <header className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-4 sm:gap-5">
            <span
              aria-hidden
              className="font-display grid size-16 shrink-0 place-items-center rounded-full bg-accent-tint text-2xl font-bold text-accent-deep sm:size-20 sm:text-3xl"
            >
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <h1 className="font-display text-display font-bold">{isMe ? "Your profile" : user.name}</h1>
              <p className="mt-1 text-lg text-ink-soft">
                {isMe ? `${user.name}, ` : ""}@{user.handle}
              </p>
            </div>
          </div>
          <CopyLinkButton path={path} />
        </div>
        <dl className="tabular flex flex-wrap gap-x-10 gap-y-4 border-y border-rule py-5">
          <ProfileStat label="For sale" value={forSale.length} />
          {me && <ProfileStat label="Open to trade" value={open.length} />}
          <ProfileStat label={completedTrades === 1 ? "Trade completed" : "Trades completed"} value={completedTrades} />
        </dl>
      </header>

      {isMe && (
        <div className="-mt-6 flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="How to show your profile" className="inline-flex gap-1 rounded-full bg-ink/5 p-1">
            {VIEWS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={view === value}
                onClick={() => setView(value)}
                className={`rounded-full px-4 py-1.5 text-[0.9375rem] font-medium ${
                  view === value ? "bg-white text-ink shadow-card" : "text-ink-soft hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="text-sm text-ink-soft">
            {view === "mine" ? "Only you can see this view." : "This is what other collectors see."}{" "}
            <Link href="/profile" className={linkStyle}>
              Edit your profile
            </Link>
          </p>
        </div>
      )}

      {isMe && view === "mine" ? (
        <ProfileOverview me={user.id} />
      ) : (
        <>
          {me && !isMe && (
            <section aria-labelledby="trade-heading" className="max-w-2xl scroll-mt-24 rounded-3xl border border-rule bg-surface p-5 shadow-panel sm:p-7">
              <h2 id="trade-heading" className="font-display text-xl font-bold">
                Trade with {user.name}
              </h2>
              {openOffer ? (
                <p className="mt-1">
                  You already have an open offer with {user.name}.{" "}
                  <Link href={`/offers?offer=${openOffer.id}`} className={linkStyle}>
                    View offer
                  </Link>
                </p>
              ) : proposing ? (
                <div className="mt-4">
                  <OfferForm
                    deal={dealOf(listings, { listingId: null, sellerId: user.id })}
                    buyerId={me}
                    initial={{ buyer: { cash: 0, itemIds: [] }, seller: { cash: 0, itemIds: proposing } }}
                    submitLabel="Send offer"
                    names={{ buyer: "You", seller: user.name }}
                    onCancel={() => setProposing(null)}
                    onSubmit={(terms, message) => {
                      const result = makeDirectOffer(user.id, terms, message);
                      if (result.ok) {
                        show(`Offer sent to ${user.name}`);
                        router.push(`/offers?offer=${result.id}`);
                      }
                      return result;
                    }}
                  />
                </div>
              ) : (
                <>
                  <p className="mt-1 text-ink-soft">
                    Offer cash, your cards, or both for any of the cards {user.name} is open to trading. It goes straight to them, no
                    listing needed.
                  </p>
                  <button
                    type="button"
                    onClick={() => ask([])}
                    className="mt-4 rounded-full bg-accent px-5 py-3 font-semibold text-white hover:bg-accent-deep"
                  >
                    Propose a trade
                  </button>
                </>
              )}
            </section>
          )}

          <section aria-labelledby="for-sale-heading" className="space-y-4">
            <h2 id="for-sale-heading" className="font-display text-title font-bold">
              For sale
            </h2>
            {forSale.length === 0 ? (
              <p className="text-ink-soft">{isMe ? "You have" : `${user.name} has`} no cards for sale right now.</p>
            ) : (
              <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-7 sm:gap-y-12 lg:grid-cols-4">
                {forSale.map((row) => (
                  <CardTile key={row.listing.id} row={row} isMine={isMe} />
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="open-heading" className="space-y-4">
            <h2 id="open-heading" className="font-display text-title font-bold">
              Open to trade
            </h2>
            {!me ? (
              <div className="max-w-xl rounded-3xl border border-rule bg-surface p-6 shadow-panel sm:p-8">
                <SignInPrompt title={`Sign in to trade with ${user.name}`}>
                  Signed-in collectors can see the cards {user.name} is open to trading and propose a trade.
                </SignInPrompt>
              </div>
            ) : open.length === 0 ? (
              <p className="text-ink-soft">
                {isMe ? (
                  <>
                    None of your cards are open to trade.{" "}
                    <Link href="/inventory" className={linkStyle}>
                      Go to My cards
                    </Link>
                  </>
                ) : (
                  `${user.name} has no cards open to trade right now.`
                )}
              </p>
            ) : (
              <ul className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-6">
                {open.map((item) => {
                  const card = cards[item.cardId];
                  return (
                    <li key={item.id}>
                      <CardImage card={card} sizes="(min-width: 1024px) 170px, (min-width: 640px) 22vw, 30vw" />
                      <p className="mt-2 truncate text-sm font-semibold">{card.name}</p>
                      <p className="truncate text-xs text-ink-soft">
                        {card.set.name}, {item.condition}
                      </p>
                      {!isMe && !openOffer && !proposing && (
                        <button type="button" onClick={() => ask([item.id])} className={`mt-1 text-sm ${linkStyle}`}>
                          Ask for this card<span className="sr-only">: {card.name}</span>
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

const VIEWS = [
  { value: "mine", label: "Your view" },
  { value: "public", label: "Public view" },
] as const;

function ProfileStat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="mt-0.5 text-3xl font-bold tracking-[-0.03em]">{value}</dd>
    </div>
  );
}
