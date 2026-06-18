interface HpBarProps {
  current: number;
  max: number;
  color?: 'green' | 'red' | 'blue' | 'xp';
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function HpBar({ current, max, color = 'green', showText = true, size = 'md' }: HpBarProps) {
  const pct = Math.max(0, Math.min(100, (current / max) * 100));
  const isLow = pct <= 25;
  const isMid = pct <= 50 && pct > 25;

  const trackH = size === 'sm' ? 'h-3' : size === 'lg' ? 'h-5' : 'h-4';
  const textSz = size === 'sm' ? 'text-xs' : 'text-sm';

  let gradient: string;
  let glowColor: string;

  if (color === 'red') {
    gradient = 'linear-gradient(90deg, #b91c1c, #ef4444, #f87171)';
    glowColor = 'rgba(239,68,68,0.55)';
  } else if (color === 'blue') {
    gradient = 'linear-gradient(90deg, #1d4ed8, #3b82f6, #60a5fa)';
    glowColor = 'rgba(59,130,246,0.55)';
  } else if (color === 'xp') {
    gradient = 'linear-gradient(90deg, #6d28d9, #8b5cf6, #a78bfa)';
    glowColor = 'rgba(139,92,246,0.55)';
  } else if (isLow) {
    gradient = 'linear-gradient(90deg, #991b1b, #ef4444, #f87171)';
    glowColor = 'rgba(239,68,68,0.7)';
  } else if (isMid) {
    gradient = 'linear-gradient(90deg, #92400e, #f59e0b, #fbbf24)';
    glowColor = 'rgba(245,158,11,0.55)';
  } else {
    gradient = 'linear-gradient(90deg, #065f46, #10b981, #34d399)';
    glowColor = 'rgba(16,185,129,0.55)';
  }

  return (
    <div className="w-full">
      <div
        className={`relative w-full ${trackH} rounded-full overflow-hidden`}
        style={{ background: 'rgba(15,23,42,0.85)', boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.6), inset 0 0 0 1px rgba(255,255,255,0.06)' }}
      >
        <div
          className="hp-bar-fill absolute left-0 top-0 h-full rounded-full transition-all duration-300"
          style={{
            width: `${pct}%`,
            background: gradient,
            boxShadow: pct > 0 ? `0 0 8px 1px ${glowColor}, inset 0 1px 0 rgba(255,255,255,0.25)` : 'none',
          }}
        />
        {/* shimmer overlay */}
        {pct > 5 && (
          <div
            className="absolute left-0 top-0 h-full rounded-full pointer-events-none bar-shimmer"
            style={{ width: `${pct}%` }}
          />
        )}
        {/* low-HP danger pulse */}
        {color === 'green' && isLow && (
          <div
            className="absolute left-0 top-0 h-full w-full rounded-full hp-danger-pulse pointer-events-none"
            style={{ background: 'rgba(239,68,68,0.18)' }}
          />
        )}
      </div>
      {showText && (
        <div className={`${textSz} text-slate-400 mt-0.5 text-right font-mono`}>
          {current}/{max}
        </div>
      )}
    </div>
  );
}
