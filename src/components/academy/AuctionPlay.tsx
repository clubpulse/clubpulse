'use client';

import { useState } from 'react';
import {
  ENGINE_VERSION, ROLE_LABEL, advance, cannotBuy, currentLimits, currentLot, formatMoney, generatePool, generateRivals,
  newAuction, nextBid, objectives, rivalOrder,
  type Auction, type Lot, type LotResult, type Rival,
} from '@/lib/games/auction-engine';

type Bidding = { price: number; holder: number; count: number; userOut: boolean; done: boolean; limits: number[]; order: number[] };
type Game = { seed: number; pool: Lot[]; rivals: Rival[]; auction: Auction; results: LotResult[]; bid: Bidding | null };

function openLot(seed: number, rivals: Rival[], pool: Lot[], auction: Auction): Bidding | null {
  if (auction.done) return null;
  return { price: 0, holder: -1, count: 0, userOut: false, done: false, limits: currentLimits(seed, rivals, pool, auction), order: rivalOrder(seed, currentLot(pool, auction), auction.round) };
}
function newGame(seed: number): Game {
  const pool = generatePool(seed);
  const rivals = generateRivals(seed);
  const auction = newAuction(pool);
  return { seed, pool, rivals, auction, results: [], bid: openLot(seed, rivals, pool, auction) };
}
const askOf = (lot: Lot, bid: Bidding) => (bid.holder === -1 ? lot.base : nextBid(bid.price));
function nextRival(lot: Lot, bid: Bidding) {
  const ask = askOf(lot, bid);
  return bid.order.find((r) => r + 1 !== bid.holder && bid.limits[r] >= ask);
}
function settled(lot: Lot, bid: Bidding): Bidding {
  let out = bid;
  for (;;) {
    const rival = nextRival(lot, out);
    if (rival === undefined) return { ...out, done: true };
    out = { ...out, price: askOf(lot, out), holder: rival + 1, count: 0 };
  }
}
function moveOn(game: Game): Game {
  if (!game.bid) return game;
  const result: LotResult = game.bid.holder === -1 ? { winner: null, price: 0 } : { winner: game.bid.holder, price: game.bid.price };
  const auction = advance(game.pool, game.auction, result);
  return { ...game, auction, results: [...game.results, result], bid: openLot(game.seed, game.rivals, game.pool, auction) };
}
function userCanBid(game: Game): boolean {
  if (!game.bid || game.auction.done) return false;
  const lot = currentLot(game.pool, game.auction);
  const ask = askOf(lot, game.bid);
  return game.bid.holder !== 0 && !game.bid.userOut && !cannotBuy(game.auction.teams[0], lot, ask);
}
function tick(game: Game): Game {
  if (!game.bid || game.auction.done) return game;
  const bid = game.bid;
  const lot = currentLot(game.pool, game.auction);
  if (bid.done) return moveOn(game);
  if (userCanBid(game)) return game;
  if (bid.holder !== 0) return { ...game, bid: settled(lot, { ...bid, userOut: true }) };
  const ask = askOf(lot, bid);
  const rival = nextRival(lot, bid);
  if (rival !== undefined) return { ...game, bid: { ...bid, price: ask, holder: rival + 1, count: 0 } };
  if (bid.count >= 2) return { ...game, bid: { ...bid, done: true } };
  return { ...game, bid: { ...bid, count: bid.count + 1 } };
}

export function AuctionPlay() {
  const [game, setGame] = useState<Game | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paid, setPaid] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function save(next: Game) {
    if (!next.auction.done) return;
    fetch('/api/games/auction-room/finish', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ results: next.results }) })
      .then((r) => r.json().then((b) => ({ ok: r.ok, b })))
      .then(({ ok, b }) => setPaid(ok ? `Finished${b.place ? ` in place ${b.place}` : ''}${b.amount ? ` · +${b.amount} Scores` : ''}` : (b.error ?? 'Could not save the auction.')))
      .catch(() => setPaid('Could not save the auction.'));
  }
  function update(next: Game) {
    setGame(next);
    if (next.auction.done) save(next);
  }

  async function start() {
    setBusy(true); setError(null); setPaid(null);
    const res = await fetch('/api/games/auction-room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ engine: ENGINE_VERSION }) });
    const body = await res.json();
    setBusy(false);
    if (!res.ok) { setError(body.error ?? 'Could not start the auction.'); return; }
    setGame(newGame(body.seed));
  }

  if (!game) {
    return (
      <div>
        <h1>Auction Room</h1>
        <p>Build a squad of 15. Bid or pass. The purse only exists inside the game.</p>
        {error && <p role="alert">{error}</p>}
        <button type="button" disabled={busy} onClick={start}>Start today&apos;s auction</button>
      </div>
    );
  }
  if (game.auction.done) {
    const mine = game.auction.teams[0];
    return (
      <div>
        <h1>Auction Room</h1>
        <p>{paid ?? 'Saving…'}</p>
        <ul>{objectives(mine).map((o) => <li key={o.key}>{o.short}: {o.have}/{o.need}{o.met ? ' · met' : ''}</li>)}</ul>
      </div>
    );
  }
  const lot = currentLot(game.pool, game.auction);
  const bid = game.bid!;
  const me = game.auction.teams[0];
  const ask = askOf(lot, bid);
  const holder = bid.holder < 0 ? 'No bid yet' : bid.holder === 0 ? 'You' : game.rivals[bid.holder - 1]?.name ?? 'A rival';
  const canBid = userCanBid(game);
  return (
    <div>
      <h1>Auction Room</h1>
      <p>{ROLE_LABEL[lot.role]} · base {formatMoney(lot.base)} · purse {formatMoney(me.purse)} · squad {me.squad.length}</p>
      <p><strong>{lot.name}</strong></p>
      <p>{holder}{bid.price ? ` at ${formatMoney(bid.price)}` : ''}{bid.count === 1 ? ' · going once' : bid.count >= 2 ? ' · going twice' : ''}</p>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" disabled={!canBid} onClick={() => setGame({ ...game, bid: { ...bid, price: ask, holder: 0, count: 0 } })}>Bid {formatMoney(ask)}</button>
        <button type="button" disabled={bid.userOut || bid.holder === 0} onClick={() => setGame({ ...game, bid: settled(lot, { ...bid, userOut: true }) })}>Pass</button>
        <button type="button" disabled={canBid} onClick={() => update(tick(game))}>Continue</button>
      </div>
    </div>
  );
}
