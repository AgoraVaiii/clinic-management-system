import { useSyncExternalStore } from 'react';

/**
 * Tracks API calls the user is waiting on, so one overlay can show a loading message.
 * Background refreshes (polling) do not use this, so they never block the screen.
 */
let pending = [];
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Message of the most recent call still running, or null when nothing is loading. */
const getMessage = () => (pending.length ? pending[pending.length - 1].message : null);

/** Runs `task` while the loading overlay shows `message`. Returns the task's result. */
export async function withLoading(message, task) {
  const entry = { message };
  pending = [...pending, entry];
  emit();
  try {
    return await task();
  } finally {
    pending = pending.filter((item) => item !== entry);
    emit();
  }
}

/** React hook: the current loading message, or null. */
export function useLoadingMessage() {
  return useSyncExternalStore(subscribe, getMessage, getMessage);
}
