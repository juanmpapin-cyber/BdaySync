import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useUiStore } from '../store/uiStore';

const PIECES = 90;
const DURATION_MS = 3500;
const COLORS = [
  'var(--color-accent-300)', 'var(--color-accent-500)', 'var(--color-accent-2-300)',
  'var(--color-accent-2-500)', 'var(--color-mint)', 'var(--color-butter)',
];

interface Piece {
  style: CSSProperties;
  round: boolean;
}

function makePieces(): Piece[] {
  return Array.from({ length: PIECES }, (_, i) => ({
    round: i % 4 === 0,
    style: {
      left: `${Math.random() * 100}%`,
      background: COLORS[i % COLORS.length],
      animationDelay: `${Math.random() * 600}ms`,
      animationDuration: `${2200 + Math.random() * 1200}ms`,
      '--drift': `${(Math.random() - 0.5) * 30}vw`,
      '--spin': `${360 + Math.random() * 720}deg`,
    } as CSSProperties,
  }));
}

/** Lluvia de confeti decorativa cada vez que alguien llama a `celebrate()`. */
export function Confetti() {
  const burst = useUiStore((s) => s.confetti);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (burst === 0) return;
    setShown(burst);
    const timer = setTimeout(() => setShown(0), DURATION_MS);
    return () => clearTimeout(timer);
  }, [burst]);

  const pieces = useMemo(() => (shown === 0 ? [] : makePieces()), [shown]);
  if (shown === 0) return null;

  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <span key={i} className={p.round ? 'confetti-piece is-round' : 'confetti-piece'} style={p.style} />
      ))}
    </div>
  );
}
