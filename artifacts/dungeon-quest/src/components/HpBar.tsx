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

  const barColor =
    color === 'red'
      ? 'bg-red-500'
      : color === 'blue'
      ? 'bg-blue-500'
      : color === 'xp'
      ? 'bg-violet-500'
      : isLow
      ? 'bg-red-500'
      : isMid
      ? 'bg-yellow-500'
      : 'bg-emerald-500';

  const trackH = size === 'sm' ? 'h-2' : size === 'lg' ? 'h-4' : 'h-3';
  const textSz = size === 'sm' ? 'text-xs' : 'text-sm';

  return (
    <div className="w-full">
      <div className={`relative w-full ${trackH} bg-slate-800 rounded-full overflow-hidden border border-slate-700`}>
        <div
          className={`hp-bar-fill absolute left-0 top-0 h-full rounded-full ${barColor}`}
          style={{ width: `${pct}%` }}
        />
        {color === 'green' && isLow && (
          <div
            className="absolute left-0 top-0 h-full w-full rounded-full opacity-40"
            style={{
              background: 'repeating-linear-gradient(90deg, transparent, transparent 4px, rgba(255,255,255,0.15) 4px, rgba(255,255,255,0.15) 8px)',
            }}
          />
        )}
      </div>
      {showText && (
        <div className={`${textSz} text-muted-foreground mt-0.5 text-right font-mono`}>
          {current}/{max}
        </div>
      )}
    </div>
  );
}
