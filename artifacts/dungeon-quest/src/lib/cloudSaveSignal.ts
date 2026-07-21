let _lastSaveMs = 0;
export function notifyCloudSaved(): void { _lastSaveMs = Date.now(); }
export function getLastSaveMs(): number { return _lastSaveMs; }
