import { isTest, storageGet, storageSet } from './platform.js';

// 步骤断点只留在这台设备。每个孩子读自己的进度，不把测试版和日常使用混在一起。
const key = (kid) => `gg-class-v2-${isTest ? 'test' : 'live'}-${kid}`;
export function progressOf(kid) {
  try { return JSON.parse(storageGet(key(kid)) || '{}') || {}; } catch { return {}; }
}
export function saveStep(kid, id, state) {
  const all = progressOf(kid);
  if (state) all[id] = { ...state, ts: Date.now() }; else delete all[id];
  return storageSet(key(kid), JSON.stringify(all));
}
