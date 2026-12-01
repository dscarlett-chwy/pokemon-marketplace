"use client";

import Link from "next/link";
import { useMemo } from "react";
import { dashboardStats, dealRows } from "@/lib/dashboard";
import { formatMoney } from "@/lib/format";
import type { Listing, OwnedCard } from "@/lib/types";
import { activeListingForItem, lockedItems, useMarketplace } from "@/store/marketplace";
import { CardImage } from "./CardImage";

const linkStyle = "font-medium text-accent underline decoration-accent/30 underline-offset-4 hover:decoration-accent";

/** A collector's own view of their profile: their whole collection and where their deals stand. Only they see it. */
export function ProfileOverview({ me }: { me: string }) {
  const users = useMarketplace((s) => s.users);
  const items = useMarketplace((s) => s.items);
  const cards = useMarketplace((s) => s.cards);
  const listings = useMarketplace((s) => s.listings);
  const offers = useMarketplace((s) => s.offers);

  const rows = useMemo(() => dealRows({ users, items, cards, listings, offers }, me), [users, items, cards, listings, offers, me]);
  const stats = useMemo(() => dashboardStats(listings, me, rows), [listings, me, rows]);
  const locked = useMemo(() => lockedItems({ listings, offers }), [listings, offers]);
  const mine = useMemo(() => Object.values(items).filter((i) => i.ownerId === me).reverse(), [items, me]);
  const inProgress = rows.filter((r) => r.bucket === "in-progress").length;

  return (
    <div className="space-y-12">
      <section aria-labelledby="activity-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="activity-heading" className="font-display text-title font-bold">
            Your activity
          </h2>
          <Link href="/dashboard" className={`text-sm ${linkStyle}`}>
            Open dashboard
          </Link>
        </div>
        <dl className="tabular grid grid-cols-2 gap-x-6 gap-y-6 rounded-3xl border border-rule bg-surface p-6 shadow-panel sm:grid-cols-4 sm:p-8">
          <div className={stats.waitingOnMe > 0 ? "-m-2 rounded-xl bg-accent-tint p-2" : undefined}>
            <dt className={`text-sm ${stats.waitingOnMe > 0 ? "text-ink" : "text-ink-soft"}`}>Waiting on you</dt>
            <dd className="mt-0.5 text-3xl font-bold tracking-[-0.03em]">
              {stats.waitingOnMe > 0 ? (
                <Link href="/offers" className="underline underline-offset-4">
                  {stats.waitingOnMe}
                </Link>
              ) : (
                0
              )}
            </dd>
          </div>
          <Stat label="Trades in progress" value={inProgress} />
          <Stat label="Active listings" value={stats.activeListings} />
          <Stat label="Cash from sales" value={formatMoney(stats.cashFromSales)} />
        </dl>
      </section>

      <section aria-labelledby="collection-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="collection-heading" className="font-display text-title font-bold">
            Your collection
            <span className="tabular ml-3 align-middle text-base font-medium tracking-normal text-ink-soft">
              {mine.length === 1 ? "1 card" : `${mine.length} cards`}
            </span>
          </h2>
          <Link href="/inventory" className={`text-sm ${linkStyle}`}>
            Manage in My cards
          </Link>
        </div>
        {mine.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-rule px-6 py-12 text-center">
            <p className="text-lg font-semibold">No cards yet</p>
            <p className="mx-auto mt-1 max-w-sm text-ink-soft">
              <Link href="/inventory" className={linkStyle}>
                Add a card
              </Link>{" "}
              to start your collection.
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-6">
            {mine.map((item) => {
              const card = cards[item.cardId];
              return (
                <li key={item.id}>
                  <CardImage card={card} sizes="(min-width: 1024px) 170px, (min-width: 640px) 22vw, 30vw" />
                  <p className="mt-2 truncate text-sm font-semibold">{card.name}</p>
                  <p className="truncate text-xs text-ink-soft">
                    {card.set.name}, {item.condition}
                  </p>
                  <CardStatus item={item} listing={activeListingForItem(listings, item.id)} lockedBy={locked.get(item.id)} />
                </li>
              );
            })}
          </ul>
        )}
        <p className="text-sm text-ink-soft">Private cards stay off your public profile and out of offers.</p>
      </section>
    </div>
  );
}

function CardStatus({ item, listing, lockedBy }: { item: OwnedCard; listing?: Listing; lockedBy?: string }) {
  const badge = "mt-1.5 inline-flex rounded-full px-2 py-0.5 text-xs font-medium";
  if (lockedBy) {
    return (
      <Link href={`/offers?offer=${lockedBy}`} className={`${badge} bg-accent text-white hover:bg-accent-deep`}>
        In a trade
      </Link>
    );
  }
  if (listing) {
    return (
      <Link href={`/listings/${listing.id}`} className={`${badge} tabular bg-accent-tint text-accent-deep hover:underline`}>
        For sale, {formatMoney(listing.askingPrice)}
      </Link>
    );
  }
  return item.openToTrade ? (
    <span className={`${badge} bg-ink/5 text-ink`}>Open to trade</span>
  ) : (
    <span className={`${badge} border border-dashed border-rule text-ink-soft`}>Private</span>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div>
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="mt-0.5 text-3xl font-bold tracking-[-0.03em]">{value}</dd>
    </div>
  );
}
