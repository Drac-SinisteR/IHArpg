import { useEffect, useRef } from 'react';
import { useGame } from '@/game/useGame';
import { useGlobalBoost } from '@/hooks/useGlobalBoost';
import { useOmegaBoost } from '@/hooks/useOmegaBoost';
import { getMeadowWindowInfo } from '@/lib/meadowWindowUtils';
import { popEventNavTarget, type EventSection } from '@/lib/eventNavStore';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

function fmtRemaining(ms: number): string {
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}h ${m.toString().padStart(2, '0')}m`;
  return m > 0 ? `${m}m ${r.toString().padStart(2, '0')}s` : `${s}s`;
}

/* ── shared style tokens ── */
const G = {
  panel:    'rgba(4,5,8,0.99)',
  border:   'rgba(55,70,90,0.55)',
  rowBg:    'rgba(9,11,16,0.97)',
  accent:   '#4a6278',
  bone:     '#b8c8d8',
  boneDim:  '#8aaccc',
};

function StatusBadge({ active, label }: { active: boolean; label?: string }) {
  return active ? (
    <span
      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-widest"
      style={{ background: 'rgba(74,222,128,0.15)', border: '1px solid rgba(74,222,128,0.5)', color: '#4ade80', boxShadow: '0 0 8px rgba(74,222,128,0.2)' }}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse inline-block" />
      {label ?? 'LIVE NOW'}
    </span>
  ) : (
    <span
      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-widest"
      style={{ background: 'rgba(55,70,90,0.25)', border: '1px solid rgba(55,70,90,0.5)', color: '#607080' }}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-slate-600 inline-block" />
      INACTIVE
    </span>
  );
}

function StatRow({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex items-center justify-between py-1 border-b" style={{ borderColor: 'rgba(55,70,90,0.25)' }}>
      <span style={{ fontSize: '12px', color: G.boneDim }}>{label}</span>
      <span style={{ fontSize: '12px', fontWeight: 700, color: color ?? '#c4d4e4' }}>{value}</span>
    </div>
  );
}

interface EventCardProps {
  id: EventSection;
  sectionRef: React.RefObject<HTMLDivElement | null>;
  accentColor: string;
  glowColor: string;
  headerBg: string;
  icon: string;
  title: string;
  active: boolean;
  statusLabel?: string;
  timer?: string | null;
  schedule?: string;
  children: React.ReactNode;
}

function EventCard({ id: _id, sectionRef, accentColor, glowColor, headerBg, icon, title, active, statusLabel, timer, schedule, children }: EventCardProps) {
  return (
    <div
      ref={sectionRef}
      className="rounded-2xl overflow-hidden mb-5"
      style={{
        border: `1px solid ${active ? accentColor : 'rgba(55,70,90,0.45)'}`,
        boxShadow: active ? `0 0 24px ${glowColor}, 0 4px 16px rgba(0,0,0,0.6)` : '0 4px 16px rgba(0,0,0,0.5)',
        background: G.panel,
        transition: 'box-shadow 0.4s ease, border-color 0.4s ease',
      }}
    >
      {/* Header band */}
      <div
        className="flex items-center justify-between px-4 py-3"
        style={{ background: active ? headerBg : 'rgba(10,12,20,0.8)', borderBottom: `1px solid ${active ? accentColor : 'rgba(55,70,90,0.35)'}` }}
      >
        <div className="flex items-center gap-3">
          <span style={{ fontSize: '24px', lineHeight: 1, filter: active ? `drop-shadow(0 0 8px ${glowColor})` : 'none' }}>{icon}</span>
          <div>
            <div style={{ fontSize: '15px', fontWeight: 900, letterSpacing: '0.04em', color: active ? '#fff' : G.boneDim, textShadow: active ? `0 0 12px ${glowColor}` : 'none' }}>
              {title}
            </div>
            {schedule && <div style={{ fontSize: '11px', color: G.boneDim, marginTop: 2 }}>{schedule}</div>}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <StatusBadge active={active} label={statusLabel} />
          {active && timer && (
            <span style={{ fontSize: '11px', fontWeight: 700, color: accentColor }}>{timer} remaining</span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="px-4 py-4">
        {children}
      </div>
    </div>
  );
}

export function EventsTab() {
  const { gatherEvent } = useGame();
  const boost  = useGlobalBoost();
  const omega  = useOmegaBoost();
  const mw     = getMeadowWindowInfo();

  /* refs for scroll-to */
  const meadowRef  = useRef<HTMLDivElement>(null);
  const critfitRef = useRef<HTMLDivElement>(null);
  const boostRef   = useRef<HTMLDivElement>(null);
  const omegaRef   = useRef<HTMLDivElement>(null);

  /* pop nav target once on mount */
  useEffect(() => {
    const target = popEventNavTarget();
    if (!target) return;
    const map: Record<EventSection, React.RefObject<HTMLDivElement | null>> = {
      meadow:  meadowRef,
      critfit: critfitRef,
      boost:   boostRef,
      omega:   omegaRef,
    };
    const ref = map[target];
    if (ref.current) {
      setTimeout(() => {
        ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
  }, []);

  return (
    <div className="px-4 py-4 max-w-2xl mx-auto">
      {/* Page heading */}
      <div className="mb-5">
        <h1 style={{ fontSize: '20px', fontWeight: 900, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#c4d4e4', textShadow: '0 0 20px rgba(100,150,220,0.3)' }}>
          📅 Live Events
        </h1>
        <p style={{ fontSize: '12px', color: G.boneDim, marginTop: 4 }}>
          Active server-wide events grant bonus rewards to all players. Check back often — events rotate on a weekly schedule.
        </p>
      </div>

      {/* ── 1. Meadow Event ─────────────────────────────────── */}
      <EventCard
        id="meadow"
        sectionRef={meadowRef}
        accentColor="rgba(74,222,128,0.65)"
        glowColor="rgba(74,222,128,0.18)"
        headerBg="rgba(15,60,30,0.55)"
        icon="🌿"
        title="Meadow Event — Open Access Window"
        active={mw.active}
        schedule="Twice daily · 2-hour windows"
        timer={mw.active && mw.endsIn ? mw.endsIn : undefined}
      >
        {/* screenshot */}
        <div
          className="rounded-xl overflow-hidden mb-4"
          style={{ border: '1px solid rgba(74,222,128,0.2)', boxShadow: '0 2px 12px rgba(0,0,0,0.5)' }}
        >
          <img
            src={`${BASE}/game-shot-warrior.png`}
            alt="Meadow gathering zone"
            className="w-full object-cover"
            style={{ maxHeight: 140, objectPosition: 'center' }}
          />
        </div>

        <p style={{ fontSize: '13px', color: G.bone, lineHeight: 1.65, marginBottom: 12 }}>
          Twice every day the Meadow opens to <strong style={{ color: '#4ade80' }}>all players</strong> — no Zone 12 unlock required.
          For two hours you are automatically transported to the peaceful Meadow zone where enemies are <strong style={{ color: '#86efac' }}>weakened to Level 5</strong> for the full duration.
          Four resource nodes (Forest, Mountain, Quarry, Fishing) gather <strong style={{ color: '#86efac' }}>higher-tier materials</strong> automatically every 10 seconds.
          When the window closes you are returned to Dark Woods with AUTO combat enabled so your grind never stops.
        </p>

        <div className="rounded-xl overflow-hidden" style={{ border: '1px solid rgba(55,70,90,0.4)', background: 'rgba(8,14,10,0.7)' }}>
          <div className="px-3 py-1.5 border-b" style={{ borderColor: 'rgba(55,70,90,0.35)', background: 'rgba(15,35,20,0.6)' }}>
            <span style={{ fontSize: '11px', fontWeight: 900, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#4ade80' }}>Event Bonuses</span>
          </div>
          <div className="px-3 py-2">
            <StatRow label="Access" value="All players (no unlock needed)" color="#4ade80" />
            <StatRow label="Zone enemies" value="Weakened — Level 5 for duration" color="#86efac" />
            <StatRow label="Nodes" value="Forest · Mountain · Quarry · Fishing" />
            <StatRow label="Gather tick" value="Every 10 seconds (3s during Zerk Rush)" />
            <StatRow label="Material tier" value="Higher-tier than normal zones" color="#86efac" />
            <div className="flex items-center justify-between pt-1">
              <span style={{ fontSize: '12px', color: G.boneDim }}>Next window</span>
              <span style={{ fontSize: '12px', fontWeight: 700, color: mw.active ? '#4ade80' : '#a0c8a0' }}>
                {mw.active ? `Ends in ${mw.endsIn}` : `Starts in ${mw.startsIn}`}
              </span>
            </div>
          </div>
        </div>

        <p style={{ fontSize: '11px', color: '#507850', marginTop: 10, fontStyle: 'italic' }}>
          💡 Tip: Equip your best gathering gear and stack Gathering Tower upgrades before each Meadow window opens.
        </p>
      </EventCard>

      {/* ── 2. Thursday Night Crit-Fit ──────────────────────── */}
      <EventCard
        id="critfit"
        sectionRef={critfitRef}
        accentColor="rgba(167,139,250,0.65)"
        glowColor="rgba(167,139,250,0.18)"
        headerBg="rgba(45,20,90,0.55)"
        icon="🏋️"
        title="Thursday Night Crit-Fit"
        active={gatherEvent.active && gatherEvent.remainingMs > 0}
        schedule="Every Thursday 7 pm ET → Friday 4 pm ET"
        timer={gatherEvent.active && gatherEvent.remainingMs > 0 ? fmtRemaining(gatherEvent.remainingMs) : undefined}
      >
        {/* decorative banner */}
        <div
          className="rounded-xl flex items-center justify-center mb-4 overflow-hidden"
          style={{
            height: 100,
            background: 'linear-gradient(135deg, rgba(45,20,90,0.8) 0%, rgba(80,30,160,0.5) 50%, rgba(30,10,60,0.8) 100%)',
            border: '1px solid rgba(167,139,250,0.25)',
            boxShadow: 'inset 0 0 40px rgba(139,92,246,0.15)',
          }}
        >
          <div className="text-center">
            <div style={{ fontSize: '32px', lineHeight: 1, filter: 'drop-shadow(0 0 12px rgba(167,139,250,0.8))' }}>🏋️⚡</div>
            <div style={{ fontSize: '13px', fontWeight: 900, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#c4b5fd', marginTop: 6 }}>
              Crit-Fit Season Active
            </div>
          </div>
        </div>

        <p style={{ fontSize: '13px', color: G.bone, lineHeight: 1.65, marginBottom: 12 }}>
          Every Thursday night through Friday afternoon, <strong style={{ color: '#c4b5fd' }}>gathering goes into overdrive</strong>.
          Your critical gather chance is boosted by <strong style={{ color: '#fde047' }}>+50%</strong> and omega-trigger chance
          is raised by <strong style={{ color: '#fde047' }}>+25%</strong> — meaning more crits, more omegas, and dramatically
          more resources per tick for the entire 21-hour window. Affects all gathering node types.
        </p>

        <div className="rounded-xl overflow-hidden" style={{ border: '1px solid rgba(55,70,90,0.4)', background: 'rgba(8,6,18,0.7)' }}>
          <div className="px-3 py-1.5 border-b" style={{ borderColor: 'rgba(55,70,90,0.35)', background: 'rgba(30,12,70,0.6)' }}>
            <span style={{ fontSize: '11px', fontWeight: 900, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#c4b5fd' }}>Event Bonuses</span>
          </div>
          <div className="px-3 py-2">
            <StatRow label="Critical gather chance" value="+50%" color="#fde047" />
            <StatRow label="Omega trigger chance" value="+25%" color="#fde047" />
            <StatRow label="Affects" value="All gathering nodes · Meadow & Field" />
            <StatRow label="Duration" value="21 hours (Thu 7 pm → Fri 4 pm ET)" />
            <StatRow label="Frequency" value="Every week — recurring" color="#c4b5fd" />
            <div className="flex items-center justify-between pt-1">
              <span style={{ fontSize: '12px', color: G.boneDim }}>Status</span>
              <span style={{ fontSize: '12px', fontWeight: 700, color: gatherEvent.active ? '#c4b5fd' : '#5a4080' }}>
                {gatherEvent.active && gatherEvent.remainingMs > 0
                  ? `Ends in ${fmtRemaining(gatherEvent.remainingMs)}`
                  : 'Next: Thursday 7 pm ET'}
              </span>
            </div>
          </div>
        </div>

        <p style={{ fontSize: '11px', color: '#4a3870', marginTop: 10, fontStyle: 'italic' }}>
          💡 Tip: Stack gathering tonics and equip high-Crit gathering gear during Crit-Fit for maximum omega procs.
        </p>
      </EventCard>

      {/* ── 3. Omega ×10 Boost ──────────────────────────────── */}
      <EventCard
        id="omega"
        sectionRef={omegaRef}
        accentColor="rgba(234,179,8,0.65)"
        glowColor="rgba(234,179,8,0.18)"
        headerBg="rgba(60,40,0,0.55)"
        icon="⚡"
        title="Omega ×10 Server Boost"
        active={omega.active}
        statusLabel={omega.active ? 'ACTIVE' : 'INACTIVE'}
        timer={omega.active ? fmtRemaining(omega.remainingMs) : undefined}
      >
        {/* decorative banner */}
        <div
          className="rounded-xl flex items-center justify-center mb-4 overflow-hidden"
          style={{
            height: 100,
            background: 'linear-gradient(135deg, rgba(60,40,0,0.8) 0%, rgba(120,80,0,0.5) 50%, rgba(40,25,0,0.8) 100%)',
            border: '1px solid rgba(234,179,8,0.25)',
            boxShadow: 'inset 0 0 40px rgba(234,179,8,0.12)',
          }}
        >
          <div className="text-center">
            <div style={{ fontSize: '32px', lineHeight: 1, filter: omega.active ? 'drop-shadow(0 0 14px rgba(253,224,71,0.9))' : 'none' }}>⚡🌐⚡</div>
            <div style={{ fontSize: '13px', fontWeight: 900, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#fde047', marginTop: 6 }}>
              {omega.active ? `${omega.lastNode ? omega.lastNode + ' · ' : ''}×10 XP for Everyone` : 'Waiting for next Omega strike'}
            </div>
          </div>
        </div>

        <p style={{ fontSize: '13px', color: G.bone, lineHeight: 1.65, marginBottom: 12 }}>
          When any player lands an <strong style={{ color: '#fde047' }}>Omega gather</strong> — a rare critical-of-criticals —
          the server broadcasts a <strong style={{ color: '#fbbf24' }}>×10 XP boost</strong> to <em>all</em> players for
          <strong style={{ color: '#fde047' }}> 5 minutes</strong>. This applies to both gathering XP and combat XP.
          Omegas can happen on any gather node during the normal window and become more likely during the Thursday Crit-Fit event.
        </p>

        <div className="rounded-xl overflow-hidden" style={{ border: '1px solid rgba(55,70,90,0.4)', background: 'rgba(10,8,0,0.7)' }}>
          <div className="px-3 py-1.5 border-b" style={{ borderColor: 'rgba(55,70,90,0.35)', background: 'rgba(50,30,0,0.6)' }}>
            <span style={{ fontSize: '11px', fontWeight: 900, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#fde047' }}>Boost Details</span>
          </div>
          <div className="px-3 py-2">
            <StatRow label="XP multiplier" value="×10 (all XP sources)" color="#fde047" />
            <StatRow label="Affects" value="Gathering XP · Combat XP" color="#fbbf24" />
            <StatRow label="Duration" value="5 minutes from trigger" />
            <StatRow label="Scope" value="Server-wide — all players benefit" color="#fde047" />
            <StatRow label="Trigger" value="Any player lands an Omega gather" />
            {omega.active && (
              <div className="flex items-center justify-between pt-1">
                <span style={{ fontSize: '12px', color: G.boneDim }}>Current trigger</span>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#fbbf24' }}>{omega.lastNode || 'Server Omega'}</span>
              </div>
            )}
          </div>
        </div>

        <p style={{ fontSize: '11px', color: '#604a00', marginTop: 10, fontStyle: 'italic' }}>
          💡 Tip: When Omega ×10 fires, switch to your highest-XP grinding zone immediately to maximize the 5-minute window.
        </p>
      </EventCard>

      {/* ── 4. Personal Boost ───────────────────────────────── */}
      <EventCard
        id="boost"
        sectionRef={boostRef}
        accentColor="rgba(147,51,234,0.65)"
        glowColor="rgba(147,51,234,0.18)"
        headerBg="rgba(40,15,80,0.55)"
        icon="⚡"
        title="Personal Boost — Speed ×6"
        active={boost.active}
        statusLabel={boost.active ? 'ACTIVE' : 'STANDBY'}
        timer={boost.active ? fmtRemaining(boost.remainingMs) : undefined}
      >
        {/* decorative banner */}
        <div
          className="rounded-xl flex items-center justify-center mb-4 overflow-hidden"
          style={{
            height: 100,
            background: 'linear-gradient(135deg, rgba(40,15,80,0.85) 0%, rgba(90,30,180,0.4) 50%, rgba(20,5,50,0.85) 100%)',
            border: '1px solid rgba(147,51,234,0.25)',
            boxShadow: boost.active ? 'inset 0 0 40px rgba(147,51,234,0.2)' : 'inset 0 0 20px rgba(50,10,100,0.1)',
          }}
        >
          <div className="text-center">
            <div style={{ fontSize: '32px', lineHeight: 1, filter: boost.active ? 'drop-shadow(0 0 14px rgba(192,132,252,0.9))' : 'none' }}>🚀</div>
            <div style={{ fontSize: '13px', fontWeight: 900, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#c084fc', marginTop: 6 }}>
              {boost.active
                ? `Speed ×6 · Activated by ${boost.activatedBy ?? 'Admin'}`
                : 'Awaiting Admin Activation'}
            </div>
          </div>
        </div>

        <p style={{ fontSize: '13px', color: G.bone, lineHeight: 1.65, marginBottom: 12 }}>
          The Personal Boost is a <strong style={{ color: '#c084fc' }}>server-wide speed multiplier</strong> activated manually
          by the game admins. When active, all combat, auto-attacks, and timers run at
          <strong style={{ color: '#e9d5ff' }}> 6× normal speed</strong> for everyone on the server for
          <strong style={{ color: '#c084fc' }}> 30 minutes</strong>. Expect announcements in World Chat when a boost is fired.
        </p>

        <div className="rounded-xl overflow-hidden" style={{ border: '1px solid rgba(55,70,90,0.4)', background: 'rgba(6,4,16,0.7)' }}>
          <div className="px-3 py-1.5 border-b" style={{ borderColor: 'rgba(55,70,90,0.35)', background: 'rgba(25,8,60,0.6)' }}>
            <span style={{ fontSize: '11px', fontWeight: 900, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#c084fc' }}>Boost Details</span>
          </div>
          <div className="px-3 py-2">
            <StatRow label="Speed multiplier" value="×6 (all actions)" color="#c084fc" />
            <StatRow label="Affects" value="Combat · Auto-attack · All timers" color="#e9d5ff" />
            <StatRow label="Duration" value="30 minutes from activation" />
            <StatRow label="Scope" value="Server-wide — all players benefit" color="#c084fc" />
            <StatRow label="Triggered by" value="Admin activation" />
            {boost.active && boost.activatedBy && (
              <div className="flex items-center justify-between pt-1">
                <span style={{ fontSize: '12px', color: G.boneDim }}>Activated by</span>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#a855f7' }}>{boost.activatedBy}</span>
              </div>
            )}
          </div>
        </div>

        <p style={{ fontSize: '11px', color: '#3d1878', marginTop: 10, fontStyle: 'italic' }}>
          💡 Tip: Watch World Chat for boost announcements and have your best combat zone queued up to make the most of the ×6 window.
        </p>
      </EventCard>

      {/* bottom padding */}
      <div style={{ height: 32 }} />
    </div>
  );
}
