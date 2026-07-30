import { useEffect, useState } from 'react';
import { useUser } from '@clerk/react';
import { getLastSaveMs, getLastCloudMs, getIsCloudSyncing } from '@/lib/cloudSaveSignal';

export function CloudSaveStatus() {
  const { user, isLoaded } = useUser();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick(n => n + 1), 5_000);
    return () => clearInterval(id);
  }, []);

  void tick;

  if (!isLoaded) return null;

  if (!user) {
    return (
      <div
        title="Sign in to enable automatic cloud backup of your save"
        className="flex items-center gap-1 text-xs font-medium select-none cursor-default"
        style={{ color: '#a8c0d0' }}
      >
        <span>💾</span>
        <span>Local only</span>
      </div>
    );
  }

  const isSyncing  = getIsCloudSyncing();
  const lastSaveMs = getLastSaveMs();
  const lastCloud  = getLastCloudMs();
  const now        = Date.now();

  let label: string;
  let color: string;

  if (isSyncing) {
    label = 'Saving…';
    color = '#f59e0b';
  } else if (lastSaveMs === 0) {
    // No local save has happened this session yet — show nothing meaningful
    label = 'Saved';
    color = '#22c55e';
  } else {
    const secsAgo = Math.floor((now - lastSaveMs) / 1000);
    const cloudOk = lastCloud > 0 && (now - lastCloud) < 120_000;
    if (secsAgo < 30) {
      label = 'Saved';
      color = cloudOk ? '#22c55e' : '#4ade80';
    } else if (secsAgo < 300) {
      label = `${secsAgo}s ago`;
      color = '#4ade80';
    } else {
      label = `${Math.floor(secsAgo / 60)}m ago`;
      color = '#a3e635';
    }
  }

  const title = lastCloud > 0
    ? `Cloud saved ${Math.floor((now - lastCloud) / 1000)}s ago · auto-saves every 60s`
    : 'Saved locally · cloud sync runs every 60s';

  return (
    <div
      title={title}
      className="flex items-center gap-1 text-xs font-medium select-none cursor-default"
      style={{ color }}
    >
      <span>{isSyncing ? '🔄' : '☁'}</span>
      <span>{label}</span>
    </div>
  );
}
