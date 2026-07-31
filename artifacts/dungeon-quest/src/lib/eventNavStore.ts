/**
 * Tiny module-level store for "navigate to event section" intent.
 * Set before switching to the Events tab; pop (read + clear) inside EventsTab on mount.
 */

export type EventSection = 'meadow' | 'critfit' | 'boost' | 'omega';

let _pending: EventSection | null = null;

export function setEventNavTarget(section: EventSection): void {
  _pending = section;
}

export function popEventNavTarget(): EventSection | null {
  const t = _pending;
  _pending = null;
  return t;
}
