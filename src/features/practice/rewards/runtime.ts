/** Coins earned in this session. Nothing is stored on a server. */
let coins = { total: 0, version: 0 };
const coinListeners = new Set<() => void>();
export const coinStore = {
  subscribe(fn: () => void) { coinListeners.add(fn); return () => { coinListeners.delete(fn); }; },
  getSnapshot: () => coins,
  add(amount: number) {
    if (!Number.isFinite(amount)) return;
    coins = { total: coins.total + amount, version: coins.version + 1 };
    coinListeners.forEach(fn => fn());
  },
};

let rewarded = false;
const listeners = new Set<() => void>();
export const rewardDialog = {
  subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
  getSnapshot: () => rewarded,
  close() { rewarded = false; listeners.forEach(fn => fn()); },
  show() { coinStore.add(10); (window as Window & { playSuccess?(): void }).playSuccess?.(); rewarded = true; listeners.forEach(fn => fn()); },
};
export function installRewards() {
  const app = window as Window & { showReward?: () => void; closeModal?: () => void };
  app.showReward = rewardDialog.show; app.closeModal = rewardDialog.close;
  return () => { delete app.showReward; delete app.closeModal; rewardDialog.close(); };
}
