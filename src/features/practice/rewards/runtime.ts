import { profileStore } from '../profile/profileRuntime';
let rewarded = false;
const listeners = new Set<() => void>();
export const rewardDialog = {
  subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; },
  getSnapshot: () => rewarded,
  close() { rewarded = false; listeners.forEach(fn => fn()); },
  show() { profileStore.addCoins(10); (window as Window & { playSuccess?(): void }).playSuccess?.(); rewarded = true; listeners.forEach(fn => fn()); },
};
export function installRewards() {
  const app = window as Window & { showReward?: () => void; closeModal?: () => void };
  app.showReward = rewardDialog.show; app.closeModal = rewardDialog.close;
  return () => { delete app.showReward; delete app.closeModal; rewardDialog.close(); };
}
