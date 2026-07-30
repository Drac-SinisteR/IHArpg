import { useGame } from '@/game/useGame';
import { AnimatePresence, motion } from 'framer-motion';

function fmt(ms: number): string {
  const totalSecs = Math.ceil(ms / 1000);
  const h = Math.floor(totalSecs / 3600);
  const m = Math.floor((totalSecs % 3600) / 60);
  const s = totalSecs % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function GatherEventBanner() {
  const { gatherEvent } = useGame();
  const active = gatherEvent.active && gatherEvent.remainingMs > 0;

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="gather-event-banner"
          className="pointer-events-none select-none"
          style={{
            position: 'fixed',
            top: '52px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 9998,
          }}
          initial={{ opacity: 0, y: -14, scale: 0.88 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        >
          <div
            className="flex items-center gap-2.5 px-4 py-2 rounded-2xl"
            style={{
              background: 'rgba(4,14,8,0.93)',
              border: '1px solid rgba(74,222,128,0.45)',
              boxShadow: '0 0 24px rgba(74,222,128,0.25), 0 0 50px rgba(74,222,128,0.10)',
            }}
          >
            {/* Pulsing gem icon */}
            <motion.span
              style={{ fontSize: '18px', lineHeight: 1 }}
              animate={{
                scale: [1, 1.25, 1],
                filter: [
                  'drop-shadow(0 0 5px #4ade80)',
                  'drop-shadow(0 0 14px #4ade80)',
                  'drop-shadow(0 0 5px #4ade80)',
                ],
              }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            >
              🌿
            </motion.span>

            {/* Label */}
            <div className="flex flex-col leading-tight">
              <span style={{ fontSize: '11px', fontWeight: 900, color: '#4ade80', letterSpacing: '0.12em', textTransform: 'uppercase', textShadow: '0 0 8px #4ade80' }}>
                {gatherEvent.name}
              </span>
              <span style={{ fontSize: '10px', fontWeight: 600, color: 'rgba(74,222,128,0.65)' }}>
                {gatherEvent.description}
              </span>
            </div>

            {/* Divider */}
            <div style={{ width: '1px', height: '28px', background: 'rgba(74,222,128,0.2)' }} />

            {/* Timer */}
            <span style={{ fontSize: '14px', fontWeight: 900, color: '#4ade80', fontVariantNumeric: 'tabular-nums', textShadow: '0 0 8px #4ade80' }}>
              {fmt(gatherEvent.remainingMs)}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
