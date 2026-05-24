let lock: WakeLockSentinel | null = null;

export async function requestWakeLock(): Promise<void> {
  if (!("wakeLock" in navigator)) return;
  try {
    lock = await navigator.wakeLock.request("screen");
  } catch {
    lock = null;
  }
}

export async function releaseWakeLock(): Promise<void> {
  if (lock === null) return;
  try {
    await lock.release();
  } catch {
    // ignore
  }
  lock = null;
}
