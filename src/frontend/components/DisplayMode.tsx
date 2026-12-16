import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { DateFilterPills } from './DateFilterPills.tsx';
import type { DateFilter } from '../../mahjong/history.ts';

function joinUrl(code: string) { return `${location.origin}/?code=${code}`; }

function useQrSvg(code: string): string | null {
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    QRCode.toString(joinUrl(code), { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1f1f1f', light: '#0000' } })
      .then(setSvg).catch(() => setSvg(null));
  }, [code]);
  return svg;
}

/** QR code with the host and session code under it, for anyone who would rather type. */
function JoinCard({ code }: { code: string }) {
  const svg = useQrSvg(code);
  if (!svg) return null;
  return (
    <div className="join-card" role="group" aria-label="Join this session">
      <div className="join-card-qr" role="img" aria-label="QR code to join" dangerouslySetInnerHTML={{ __html: svg }} />
      <div className="join-card-host">{location.host}</div>
      <div className="join-card-code">{code}</div>
    </div>
  );
}

type Row = { name: string; score: number };

/** How many columns the board uses and how many rows fit in them at a readable size. */
export function boardLayout(count: number): { cols: number; perCol: number } {
  const cols = count <= 6 ? 1 : count <= 14 ? 2 : 3;
  return { cols, perCol: cols === 3 ? 9 : 7 };
}

/** Full-screen leaderboard for a TV or projector: big rows, the join card beside them, no app chrome. */
export function DisplayMode({ code, leaderboard, dateFilter, onDateFilterChange, onExit }: {
  code: string;
  leaderboard: Row[];
  dateFilter: DateFilter; onDateFilterChange: (v: DateFilter) => void;
  onExit: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onExit(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onExit]);

  const exit = <button className="display-exit" onClick={onExit} title="Esc">Exit display mode</button>;

  // Before the first hand there is nothing to rank, so the join card takes the screen.
  if (leaderboard.length === 0) {
    return (
      <div className="display-mode display-mode-empty">
        <div className="display-empty">
          <JoinCard code={code} />
          <p className="display-empty-caption">The leaderboard appears here after the first hand</p>
        </div>
        {exit}
      </div>
    );
  }

  // Fit the room: one column up to 6 players, two up to 14, then three. Past
  // what three columns hold at a readable size, the tail is summarised.
  const { cols, perCol } = boardLayout(leaderboard.length);
  const rows = leaderboard.slice(0, cols * perCol);
  const hidden = leaderboard.length - rows.length;
  const perColumn = Math.ceil(rows.length / cols);
  return (
    <div className="display-mode">
      <section className="display-board">
        <header className="display-head">
          <h1 className="display-title">Leaderboard</h1>
          <DateFilterPills value={dateFilter} onChange={onDateFilterChange} />
        </header>
        <div className={`display-list display-list-${cols}col`}
          style={{
            gridTemplateRows: `repeat(${perColumn}, minmax(0, 1fr))`,
            // Rows share the height, but the block never grows past a comfortable row size.
            maxHeight: `${perColumn * 122}px`,
          }}>
          {rows.map((entry, i) => (
            <div key={entry.name} className={`display-row ${entry.score > 0 ? 'pos' : entry.score < 0 ? 'neg' : ''}`}>
              <span className="display-rank">{i + 1}</span>
              <span className="display-name">{entry.name}</span>
              <span className="display-score">{entry.score > 0 ? '+' : ''}{entry.score}</span>
            </div>
          ))}
        </div>
        {hidden > 0 && <p className="display-more">and {hidden} more</p>}
      </section>
      <aside className="display-side">
        <JoinCard code={code} />
      </aside>
      {exit}
    </div>
  );
}
