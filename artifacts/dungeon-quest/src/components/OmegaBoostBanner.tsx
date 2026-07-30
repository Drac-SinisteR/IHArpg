import { useGame } from '@/game/useGame';
import { AnimatePresence, motion } from 'framer-motion';

function fmt(ms: number): string {
  const totalSecs = Math.ceil(ms / 1000);
  const m = Math.floor(totalSecs / 60);
  const s = totalSecs % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function OmegaBoostBanner() {
  const { omegaBoost } = useGame();
  const active = omegaBoost.active && omegaBoost.remainingMs > 0;

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="omega-boost-banner"
          className="pointer-events-none select-none"
          style={{
            position: 'fixed',
            top: '10px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 9999,
          }}
          initial={{ opacity: 0, y: -18, scale: 0.88 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        >
          <div
            className="flex items-center gap-2.5 px-4 py-2 rounded-2xl"
            style={{
              background: 'rgba(8,6,22,0.92)',
              border: '1px solid rgba(253,224,71,0.45)',
              boxShadow: '0 0 28px rgba(253,224,71,0.3), 0 0 60px rgba(253,224,71,0.12)',
            }}
          >
            {/* Pulsing lightning bolt */}
            <motion.span
              style={{ fontSize: '20px', lineHeight: 1 }}
              animate={{ scale: [1, 1.25, 1], filter: ['drop-shadow(0 0 6px #fde047)', 'drop-shadow(0 0 18px #fde047)', 'drop-shadow(0 0 6px #fde047)'] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
            >
              ⚡
            </motion.span>

            {/* Label */}
            <div className="flex flex-col leading-tight">
              <span style={{ fontSize: '12px', fontWeight: 900, color: '#fde047', letterSpacing: '0.12em', textTransform: 'uppercase', textShadow: '0 0 10px #fde047' }}>
                Omega Boost Active
              </span>
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'rgba(253,224,71,0.7)' }}>
                ×10 XP — all combat &amp; gathering
              </span>
            </div>

            {/* Divider */}
            <div style={{ width: '1px', height: '30px', background: 'rgba(253,224,71,0.2)' }} />

            {/* Timer + stacks */}
            <div className="flex flex-col items-center leading-tight">
              <span style={{ fontSize: '15px', fontWeight: 900, color: '#fde047', fontVariantNumeric: 'tabular-nums', textShadow: '0 0 10px #fde047' }}>
                {fmt(omegaBoost.remainingMs)}
              </span>
              {omegaBoost.stacks > 1 && (
                <span style={{ fontSize: '10px', fontWeight: 700, color: 'rgba(253,224,71,0.6)', letterSpacing: '0.06em' }}>
                  ×{omegaBoost.stacks} stacks
                </span>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
