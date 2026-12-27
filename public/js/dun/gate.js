// 新地下城的门口（12-27，试玩）：现在只在 ?nosync / 开发版的游戏大厅看得到，不算局数、不写孩子的记录。直接打开：网址加 ?nosync&dun=1（dun=5 直接去大王那间）
import * as S from '../store.js'; import { openView } from './view.js';
export async function openGate(after, more = {}) { const kid = S.currentKid(); const low = (S.gradeNum(kid) || 4) <= 2; window.__dun = await openView({ easy: low ? 0.5 : 0.8, leave: () => { window.__dun = null; after?.(); }, ...more }); return window.__dun; }
