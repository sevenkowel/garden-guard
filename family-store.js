// 一个家庭的存档（2026-12-29 从 server.js 拆出来，规矩没变）：读进内存、写硬盘、每天备份。每家一个文件夹，一家一份，互相碰不到
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const fsp = fs.promises;
const KEEP_BACKUPS = 30;
const BACKUP_EVERY = 10 * 60_000; // 当天备份最多多久重写一次

// 写文件：先写临时文件并刷到磁盘，再改名替换，断电也不会写坏
function writeFileAtomic(file, content) {
  const tmp = file + '.tmp';
  const fd = fs.openSync(tmp, 'w');
  try {
    fs.writeSync(fd, content);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmp, file);
}
// 同上，但写的时候不卡住别的请求（同步、对战轮询、图片都照常回）。临时文件另起名字，和上面那个不会撞
async function writeFileAtomicAsync(file, content) {
  const tmp = file + '.tmp-a';
  const fh = await fsp.open(tmp, 'w');
  try {
    await fh.writeFile(content);
    await fh.sync();
  } finally {
    await fh.close();
  }
  await fsp.rename(tmp, file);
}

// merge：() => 合并规则（public/js/merge.mjs）；csvFile：给了就每次顺手写一份表格
module.exports = function makeStore({ dir, merge, today, csvFile = '', buildCsv }) {
  const BACKUP_DIR = path.join(dir, 'backups'); const STATE_FILE = path.join(dir, 'state.json');
  fs.mkdirSync(BACKUP_DIR, { recursive: true }); fs.mkdirSync(path.join(dir, 'images'), { recursive: true });

  function newestBackup() {
    const files = fs.readdirSync(BACKUP_DIR).filter((f) => f.endsWith('.json')).sort().reverse();
    for (const f of files) {
      try {
        return { state: JSON.parse(fs.readFileSync(path.join(BACKUP_DIR, f), 'utf8')), file: f };
      } catch { /* 这份也坏了，试下一份 */ }
    }
    return null;
  }

  // 读硬盘上的整份数据。只有「内容坏了」（解析不出来）才走恢复；
  // 读不了（没权限、硬盘出错、打开的文件太多）直接报错：文件多半是好的，不能把它改名、更不能当成空数据
  function readState() {
    let text;
    try {
      text = fs.readFileSync(STATE_FILE, 'utf8');
    } catch (err) {
      if (err.code === 'ENOENT') return { state: merge().emptyState(), onDisk: false };
      throw err;
    }
    try {
      const state = JSON.parse(text);
      if (!state || typeof state !== 'object' || Array.isArray(state)) throw new Error('不是一份数据');
      if (!Array.isArray(state.events)) state.events = [];
      return { state, onDisk: true };
    } catch (err) {
      // 文件坏了：留一份现场，然后从最新的备份恢复，绝不当成空数据
      const broken = `${STATE_FILE}.corrupt-${Date.now()}`;
      try { fs.renameSync(STATE_FILE, broken); } catch { /* ignore */ }
      const b = newestBackup();
      console.warn(`⚠️ state.json 损坏（${err.message}），已另存为 ${path.basename(broken)}，${b ? `从备份 ${b.file} 恢复` : '没有可用备份'}`);
      // 从备份恢复：换一个批次号，客户端会把本机的记录整份重传一遍（备份之后记的不会丢）
      if (b) b.state.epoch = newEpoch();
      return { state: b ? b.state : merge().emptyState(), onDisk: false, recovered: !!b };
    }
  }
  function newEpoch() { return crypto.randomBytes(6).toString('hex'); }

  // ---------- 整份数据放在内存里（2026-12-27） ----------
  // 以前每次同步都把 state.json 整个读一遍、解析一遍，有变化再写三份（数据、带缩进的备份、CSV），每份都卡住别的请求。
  // 现在：这个程序是唯一写 state.json 的，所以启动时读一次，之后都用内存里的 STATE。
  // 写盘的规矩（孩子的真实数据，宁可慢不能丢）：
  //   · 先写到硬盘（fsync + 改名）成功了，才回「同步成功」。没有「回了成功、其实还没写」的时间窗，程序这时崩了也不丢。
  //   · 写的时候不卡住别的请求；写的过程中又来的同步排在后面，合成一次写（不会一个同步写一遍）。
  //   · 写失败：这些同步都回 500，客户端下次会再传；内存里的先留着，下次有同步时再写。
  //   · 收到停止信号（发布时的重启、关窗口）：内存里有还没写到硬盘的，立刻写完再退。
  // ⚠️ 服务开着的时候不要用别的工具直接改 state.json：这里不会重新读，下一次写盘会把改动盖掉。要改就先停服务。
  let STATE = null; // 内存里的整份数据
  let stateOnDisk = false; // 硬盘上有没有一份好的 state.json（没有、或者刚从备份恢复：下次同步一定写）
  let memVer = 0; let diskVer = 0; // 内存里改到第几版 / 硬盘上是第几版
  let saving = null; let queued = null; // 正在写的那一次 / 排着的下一次
  let saveFailed = false; // 上一次写盘没成（硬盘满了之类）：下次同步哪怕没变化也再写一次
  function getState() {
    if (!STATE) {
      const r = readState();
      // 刚从备份恢复的：马上写回硬盘（不等下一次同步；不然这时重启，硬盘上没有 state.json，会当成空数据）
      if (r.recovered) { try { writeFileAtomic(STATE_FILE, JSON.stringify(r.state)); r.onDisk = true; } catch (err) { console.warn('⚠️ 恢复的数据没写回硬盘：', err.message); } }
      STATE = r.state; stateOnDisk = r.onDisk;
    }
    return STATE;
  }
  async function writeOnce() {
    const v = memVer; const state = STATE;
    try { await writeFileAtomicAsync(STATE_FILE, JSON.stringify(state)); } catch (err) { saveFailed = true; throw err; }
    diskVer = v; stateOnDisk = true; saveFailed = false;
    // 备份和 CSV 失败（比如 CSV 正被 Excel 打开）不能影响同步
    try { await backupMaybe(state, v); } catch (err) { console.warn('⚠️ 备份失败：', err.message); }
    // CSV 只在家里电脑上（没设家庭密钥）写到硬盘，方便直接用 Excel 打开；云上要看就点「导出」，/api/csv 是现算的
    if (csvFile) { try { await writeFileAtomicAsync(csvFile, buildCsv(state)); } catch (err) { console.warn('⚠️ CSV 没更新（是不是正在用 Excel 打开？）：', err.code || err.message); } }
  }
  // 把内存里的数据写到硬盘；返回的 Promise 在「包含了调用这一刻的数据」的那次写完成后才结束
  function saveState() {
    const run = () => { saving = writeOnce().finally(() => { saving = null; }); return saving; };
    if (!saving) return run();
    if (!queued) queued = saving.catch(() => {}).then(() => { queued = null; return run(); });
    return queued;
  }

  // 当天的备份：每天第一次有变化时写，之后最多 10 分钟重写一次（以前每次同步都重写，还带缩进）；到点了还有没备份的会自己补上
  let backupDay = ''; let backupAt = 0; let backupTimer = null; let backupVer = -1;
  async function backupMaybe(state, v) {
    const now = Date.now();
    if (backupDay !== today() || now - backupAt >= BACKUP_EVERY) return backupNow(state, v, false);
    if (!backupTimer) {
      backupTimer = setTimeout(() => {
        backupTimer = null;
        if (STATE && backupVer !== memVer) backupNow(STATE, memVer, false).catch((err) => console.warn('⚠️ 备份失败：', err.message));
      }, BACKUP_EVERY - (now - backupAt));
      backupTimer.unref();
    }
  }
  // v：这份数据是内存里的第几版（用来判断退出前要不要再补一份）
  async function backupNow(state, v, sync) {
    const file = path.join(BACKUP_DIR, `${today()}.json`);
    // 先记下时间：写的过程中又来的同步不会再触发一次
    backupDay = today(); backupAt = Date.now();
    if (sync) writeFileAtomic(file, JSON.stringify(state)); else await writeFileAtomicAsync(file, JSON.stringify(state));
    backupVer = v;
    const files = fs.readdirSync(BACKUP_DIR).filter((f) => f.endsWith('.json')).sort();
    for (const f of files.slice(0, Math.max(0, files.length - KEEP_BACKUPS))) {
      fs.unlinkSync(path.join(BACKUP_DIR, f));
    }
  }
  // 要退出了：内存里有没写到硬盘的，马上写完（同步写，写完才退）；当天备份也补成最新的
  function flushOnExit() {
    if (!STATE) return;
    try {
      if (memVer !== diskVer) { writeFileAtomic(STATE_FILE, JSON.stringify(STATE)); diskVer = memVer; stateOnDisk = true; saveFailed = false; }
      if (stateOnDisk && backupVer !== memVer && backupVer !== -1) backupNow(STATE, memVer, true).catch((err) => console.error('⚠️ 退出前备份失败：', err.message)); // sync=true 时里面没有等待，这一行走完就已经写好了
    } catch (err) { console.error('⚠️ 退出前写盘失败：', err.message); }
  }

  return {
    dir, backupDir: BACKUP_DIR, imgDir: path.join(dir, 'images'), get: getState, save: saveState, flush: flushOnExit, newEpoch,
    put(state) { STATE = state; memVer++; return saveState(); },
    // 服务器自己加一条记录（后台下架作品、命令行传作品）：编号和同步那边一样接着编，设备下次同步就拿到。中间没有等待，不会和同步交叉
    append(e) {
      const s = getState(); if (!s.epoch) throw new Error('这一家还没同步过'); const ts = Math.max(Date.now(), ...s.events.slice(-1).map((x) => x.ts + 1)); const seq = (Number(s.seq) || 0) + 1;
      return this.put({ ...s, seq, events: [...s.events, { id: crypto.randomUUID(), ts, day: today(), sun: 0, ...e, sq: seq }] });
    },
    get onDisk() { return stateOnDisk; }, get failed() { return saveFailed; },
  };
};
module.exports.writeFileAtomic = writeFileAtomic;
