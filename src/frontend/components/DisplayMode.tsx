import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { DateFilterPills } from './DateFilterPills.tsx';
import type { DateFilter } from '../../mahjong/history.ts';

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
export function DisplayMode({ code, leaderboard, dateFilter, onDateFilterChange, onExit }: {
  code: string;
  leaderboard: { name: string; score: number }[];
  dateFilter: DateFilter; onDateFilterChange: (v: DateFilter) => void;
  onExit: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onExit(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onExit]);

  // Fit the room: one column up to 6 players, two up to 14, then three. Past
  // what three columns hold at a readable size, the tail is summarised.
  const cols = leaderboard.length <= 6 ? 1 : leaderboard.length <= 14 ? 2 : 3;
  const perCol = cols === 3 ? 9 : 7;
  const rows = leaderboard.slice(0, cols * perCol);
  const hidden = leaderboard.length - rows.length;
  return (
    <div className="display-mode">
      <section className="display-board">
        <header className="display-head">
          <h1 className="display-title">Leaderboard</h1>
          <DateFilterPills value={dateFilter} onChange={onDateFilterChange} />
        </header>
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
