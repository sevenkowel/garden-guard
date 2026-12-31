#!/usr/bin/env python3
"""量一条命令（和它开的所有子进程）往硬盘写了多少（TAI-88，只有 macOS 能用）

  python3 scripts/disk-use.py 命令 参数…        跑完在最后打一行
  NAME=名字 python3 scripts/disk-use.py …       那一行开头写这个名字
  LOG=文件  …                                   顺手把那一行接在文件后面（制表符分开）

写进硬盘：系统记在这些进程名下、真的写到盘上的（proc_pid_rusage 的 ri_diskio_byteswritten）
改了文件：这些进程改过的文件内容（ri_logical_writes）。写完马上删的小文件可能还没落盘，所以比上一个数大；克隆出来的文件两个数都不算
整机同期：同一段时间整台电脑写了多少，别的软件也在里面，只当参考
内存最高：同一刻所有子进程加起来最多占多少

子进程退出前要抢着看一眼：每 8 毫秒看一遍，再加上系统的「它退出了」通知。活不到 8 毫秒的会漏，所以结果只会偏小
"""
import ctypes, os, re, select, signal, subprocess, sys, time

lib = ctypes.CDLL('/usr/lib/libproc.dylib', use_errno=True)
PGRP, PPID = 2, 6 # proc_listpids 的查法：同一组的、某个进程的孩子


def pids(how, who):
    buf = (ctypes.c_int * 4096)()
    n = lib.proc_listpids(how, who, buf, ctypes.sizeof(buf))
    return [p for p in buf[:max(0, n) // 4] if p > 0]


def usage(pid):
    """(写进硬盘, 改了文件, 现在占的内存, 开始时间)；看不到了给 None"""
    b = ctypes.create_string_buffer(512)
    if lib.proc_pid_rusage(pid, 4, b):
        return None
    v = (ctypes.c_uint64 * 62).from_buffer_copy(b.raw[16:512])
    return v[17], v[27], v[7], v[8]


def machine():
    t = subprocess.run(['/usr/sbin/ioreg', '-rc', 'IOBlockStorageDriver', '-w0'], capture_output=True, text=True).stdout
    return sum(int(x) for x in re.findall(r'"Bytes \(Write\)"=(\d+)', t))


def main():
    if len(sys.argv) < 2:
        print(__doc__); return 64
    if sys.platform != 'darwin':
        print('只有 macOS 能量'); return 64
    m0 = machine(); t0 = time.time()
    kid = subprocess.Popen(sys.argv[1:], start_new_session=True)
    for s in (signal.SIGINT, signal.SIGTERM, signal.SIGHUP):
        signal.signal(s, lambda n, _: os.killpg(kid.pid, n))
    kq = select.kqueue(); known = {}; peak = 0; live = {kid.pid}; gone = False

    def look(pid):
        u = usage(pid)
        if u:
            w = known.get((pid, u[3]), (0, 0)); known[(pid, u[3])] = (max(w[0], u[0]), max(w[1], u[1]))
        return u

    while True:
        now = set(pids(PGRP, kid.pid))
        for p in list(live | now):
            now.update(pids(PPID, p))
        for p in now - live | ({kid.pid} if not known else set()):
            try: kq.control([select.kevent(p, select.KQ_FILTER_PROC, select.KQ_EV_ADD | select.KQ_EV_ONESHOT, select.KQ_NOTE_EXIT)], 0)
            except OSError: gone = gone or p == kid.pid # 登记之前就退出了
        mem = 0
        for p in list(live | now):
            u = look(p)
            if u: mem += u[2]
            elif p != kid.pid: now.discard(p)
        live = now | {kid.pid}; peak = max(peak, mem)
        for e in kq.control(None, 64, 0.008):
            look(e.ident); gone = gone or e.ident == kid.pid
        if gone:
            look(kid.pid); code = kid.wait(); break
    time.sleep(0.05)
    for p in list(live): look(p)
    left = [p for p in pids(PGRP, kid.pid) if p != kid.pid]
    disk = sum(v[0] for v in known.values()); soft = sum(v[1] for v in known.values()); mb = lambda n: f'{n / 1e6:.1f}'
    row = [os.environ.get('NAME') or ' '.join(os.path.basename(a) for a in sys.argv[1:])[:60], mb(disk), mb(soft), mb(machine() - m0), str(round(peak / 1e6)), str(len(known)), f'{time.time() - t0:.0f}', str(code)]
    print('硬盘 %s：写进硬盘 %s MB，改了文件 %s MB，整机同期 %s MB，内存最高 %s MB，%s 个进程，%s 秒，退出码 %s' % tuple(row) + (f'；还有 {len(left)} 个没关' if left else ''), file=sys.stderr)
    if os.environ.get('LOG'):
        with open(os.environ['LOG'], 'a') as f: f.write('\t'.join(row) + '\n')
    return code if code >= 0 else 128 - code


sys.exit(main())
