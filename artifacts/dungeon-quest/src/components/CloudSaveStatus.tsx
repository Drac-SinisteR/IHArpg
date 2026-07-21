import { useEffect, useState } from 'react';
import { useUser } from '@clerk/react';
import { getLastSaveMs } from '@/lib/cloudSaveSignal';

export function CloudSaveStatus() {
  const { user, isLoaded } = useUser();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick(n => n + 1), 15_000);
    return () => clearInterval(id);
  }, []);

  void tick;

  if (!isLoaded) return null;

  if (!user) {
    return (
      <div
        title="Sign in to enable automatic cloud backup of your save"
        className="flex items-center gap-1 text-[10px] font-medium select-none cursor-default"
        style={{ color: '#475569' }}
      >
        <span>💾</span>
        <span>Local only</span>
      </div>
    );
  }

  const lastMs = getLastSaveMs();
  const secsAgo = lastMs ? Math.floor((Date.now() - lastMs) / 1000) : null;
  const label =
    secsAgo === null   ? 'Syncing…'
    : secsAgo < 20     ? 'Saved'
    : secsAgo < 120    ? `${secsAgo}s ago`
    : `${Math.floor(secsAgo / 60)}m ago`;

  return (
    <div
      title="Your save is automatically backed up to the cloud every 10 seconds"
      className="flex items-center gap-1 text-[10px] font-medium select-none cursor-default"
      style={{ color: '#22c55e' }}
    >
      <span>☁</span>
      <span>{label}</span>
    </div>
  );
}
