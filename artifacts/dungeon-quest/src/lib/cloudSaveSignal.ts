let _lastSaveMs = 0;      // most recent local OR cloud save
let _lastCloudMs = 0;     // most recent confirmed cloud save
let _inFlight = false;    // true while a cloud save request is in-flight

export function notifyLocalSaved(ts = Date.now()): void {
  if (ts > _lastSaveMs) _lastSaveMs = ts;
}
export function notifyCloudSaveStart(): void { _inFlight = true; }
export function notifyCloudSaved(ts = Date.now()): void {
  _inFlight = false;
  _lastCloudMs = ts;
  if (ts > _lastSaveMs) _lastSaveMs = ts;
}
export function notifyCloudSaveFailed(): void { _inFlight = false; }

export function getLastSaveMs(): number   { return _lastSaveMs; }
export function getLastCloudMs(): number  { return _lastCloudMs; }
export function getIsCloudSyncing(): boolean { return _inFlight; }
