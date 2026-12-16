import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { DateFilterPills } from './DateFilterPills.tsx';
import type { DateFilter } from '../../mahjong/history.ts';
import { leaderboardFromHands } from '../../mahjong/leaderboard.ts';
import type { ScoredHand } from '../../mahjong/session.ts';

function joinUrl(code: string) { return `${location.origin}/?code=${code}`; }
function joinUrlShort(code: string) { return `${location.host}/?code=${code}`; }

export function useQrSvg(code: string, dark = '#1f1f1f'): string | null {
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    QRCode.toString(joinUrl(code), { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark, light: '#0000' } })
      .then(setSvg).catch(() => setSvg(null));
  }, [code, dark]);
  return svg;
}

/** QR + URL + code, in three sizes: 'tv' (display mode), 'card' (wide-screen sidebar), 'strip' (compact banner). */
export function JoinPanel({ code, variant }: { code: string; variant: 'tv' | 'card' | 'strip' }) {
  const svg = useQrSvg(code);
  if (!svg) return null;
  if (variant === 'strip') {
    return (
      <div className="join-strip" role="group" aria-label="Join this session">
        <div className="join-strip-qr" role="img" aria-label="QR code to join" dangerouslySetInnerHTML={{ __html: svg }} />
        <div className="join-strip-text">
          <span className="join-strip-url">{joinUrlShort(code)}</span>
          <span className="join-strip-hint">Scan or enter code <b>{code}</b> at {location.host}</span>
        </div>
      </div>
    );
  }
  return (
    <div className={`join-panel join-panel-${variant}`} role="group" aria-label="Join this session">
      <div className="join-panel-title">Scan to join</div>
      <div className="join-panel-qr" role="img" aria-label="QR code to join" dangerouslySetInnerHTML={{ __html: svg }} />
      <div className="join-panel-url">{joinUrlShort(code)}</div>
      <div className="join-panel-or">or go to <b>{location.host}</b> and enter</div>
      <div className="join-panel-code">{code}</div>
    </div>
  );
}

/** Full-screen leaderboard for a TV or projector: big rows, QR + link beside them, no app chrome. */
type Row = { name: string; score: number };

/** The most recent day that had hands: its date and top finishers. */
function lastSession(allHands: ScoredHand[], top = 3): { date: Date; rows: Row[] } | null {
  let latest: Date | null = null;
  for (const h of allHands) {
    const d = new Date(h.timestamp);
    if (!isNaN(d.getTime()) && (!latest || d > latest)) latest = d;
  }
  if (!latest) return null;
  const key = latest.toDateString();
  const hands = allHands.filter(h => new Date(h.timestamp).toDateString() === key);
  return { date: latest, rows: leaderboardFromHands(hands).slice(0, top) };
}

export function DisplayMode({ code, leaderboard, allTimeLeaderboard, allHands = [], dateFilter, onDateFilterChange, onExit, emptyVariant }: {
  code: string;
  leaderboard: Row[];
  allTimeLeaderboard: Row[];
  allHands?: ScoredHand[];
  dateFilter: DateFilter; onDateFilterChange: (v: DateFilter) => void;
  onExit: () => void;
  /** PROTOTYPE: which empty-state idea to render before the first hand. */
  emptyVariant?: 'hero' | 'steps' | 'alltime' | 'code' | 'waiting' | 'last' | 'minimal';
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onExit(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onExit]);

  // Fit the room: one column up to 6 players, two up to 14, then three. Past
  // what three columns hold at a readable size, the tail is summarised.
  const heroSvg = useQrSvg(code);
  const exit = <button className="display-exit" onClick={onExit} title="Esc">Exit display mode</button>;

  // PROTOTYPE empty states, all centred on the join card.
  if (leaderboard.length === 0 && emptyVariant === 'hero') {
    return (
      <div className="display-mode display-mode-hero">
        <div className="display-hero">
          <h1 className="display-title">Game night</h1>
          <p className="display-hero-sub">Scan to join the session. The leaderboard appears here after the first hand is scored.</p>
          <JoinPanel code={code} variant="tv" />
        </div>
        {exit}
      </div>
    );
  }
  if (leaderboard.length === 0 && emptyVariant === 'waiting') {
    return (
      <div className="display-mode display-mode-hero">
        <div className="display-hero">
          <h1 className="display-title">Waiting for the first hand</h1>
          <p className="display-hero-sub">Scan to join. Standings appear here as soon as a hand is scored.</p>
          <JoinPanel code={code} variant="tv" />
        </div>
        {exit}
      </div>
    );
  }
  if (leaderboard.length === 0 && emptyVariant === 'minimal') {
    return (
      <div className="display-mode display-mode-hero">
        <div className="display-hero">
          <JoinPanel code={code} variant="tv" />
          <p className="display-hero-caption">The leaderboard appears here after the first hand</p>
        </div>
        {exit}
      </div>
    );
  }
  if (leaderboard.length === 0 && emptyVariant === 'code') {
    return (
      <div className="display-mode display-mode-hero">
        <div className="display-join">
          {heroSvg && <div className="display-join-qr" role="img" aria-label="QR code to join" dangerouslySetInnerHTML={{ __html: heroSvg }} />}
          <div className="display-join-text">
            <h1 className="display-title">Scan to join</h1>
            <div className="display-join-url">{joinUrlShort(code)}</div>
            <div className="display-join-or">or go to <b>{location.host}</b> and enter the code</div>
            <div className="display-join-code">{code}</div>
          </div>
        </div>
        {exit}
      </div>
    );
  }
  if (leaderboard.length === 0 && emptyVariant === 'last') {
    const last = lastSession(allHands);
    return (
      <div className="display-mode display-mode-hero">
        <div className="display-hero">
          <JoinPanel code={code} variant="tv" />
          {last && (
            <div className="display-last">
              <span className="display-last-label">Last session · {last.date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
              {last.rows.map((r, i) => (
                <span key={r.name} className="display-last-row">
                  <span className="display-last-rank">{i + 1}</span>{r.name}
                  <b className={r.score >= 0 ? 'pos' : 'neg'}>{r.score > 0 ? '+' : ''}{r.score}</b>
                </span>
              ))}
            </div>
          )}
        </div>
        {exit}
      </div>
    );
  }

  if (leaderboard.length === 0 && emptyVariant === 'steps') {
    return (
      <div className="display-mode">
        <section className="display-board">
          <header className="display-head">
            <h1 className="display-title">Leaderboard</h1>
            <DateFilterPills value={dateFilter} onChange={onDateFilterChange} />
          </header>
          <ol className="display-steps">
            <li className="display-step"><span className="display-step-n">1</span><div><b>Scan the code</b><span>Opens the scorer on your phone, already in this session.</span></div></li>
            <li className="display-step"><span className="display-step-n">2</span><div><b>Score a hand</b><span>Tap Score hand after a win and enter the tiles.</span></div></li>
            <li className="display-step"><span className="display-step-n">3</span><div><b>Watch the board</b><span>Standings show up here the moment a hand is saved.</span></div></li>
          </ol>
        </section>
        <aside className="display-side"><JoinPanel code={code} variant="tv" /></aside>
        <button className="display-exit" onClick={onExit} title="Esc">Exit display mode</button>
      </div>
    );
  }

  // PROTOTYPE 'alltime': before today's first hand, show the all-time
  // standings as a placeholder; the board flips to today's once a hand lands.
  const usingFallback = leaderboard.length === 0 && emptyVariant === 'alltime' && allTimeLeaderboard.length > 0;
  const board = usingFallback ? allTimeLeaderboard : leaderboard;
  const cols = board.length <= 6 ? 1 : board.length <= 14 ? 2 : 3;
  const perCol = cols === 3 ? 9 : 7;
  const rows = board.slice(0, cols * perCol);
  const hidden = board.length - rows.length;
  return (
    <div className="display-mode">
      <section className="display-board">
        <header className="display-head">
          <h1 className="display-title">Leaderboard</h1>
          <DateFilterPills value={dateFilter} onChange={onDateFilterChange} />
        </header>
        {usingFallback && (
          <p className="display-notice">No hands scored today yet. Showing all-time standings until the first one lands.</p>
        )}
        <div className={`display-list display-list-${cols}col`}
          style={{
            gridTemplateRows: `repeat(${Math.ceil(rows.length / cols)}, minmax(0, 1fr))`,
            // Rows share the height, but the block never grows past a comfortable row size.
            maxHeight: `${Math.ceil(rows.length / cols) * 122}px`,
          }}>
          {rows.map((entry, i) => (
            <div key={entry.name} className={`display-row ${entry.score > 0 ? 'pos' : entry.score < 0 ? 'neg' : ''}`}>
              <span className="display-rank">{i + 1}</span>
              <span className="display-name">{entry.name}</span>
              <span className="display-score">{entry.score > 0 ? '+' : ''}{entry.score}</span>
            </div>
          ))}
          {rows.length === 0 && <p className="display-empty">No rounds played yet</p>}
        </div>
        {hidden > 0 && <p className="display-more">and {hidden} more</p>}
      </section>
      <aside className="display-side">
        <JoinPanel code={code} variant="tv" />
      </aside>
      <button className="display-exit" onClick={onExit} title="Esc">Exit display mode</button>
    </div>
  );
}
