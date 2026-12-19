import { style, caption, item, line, range, row, scene, type Demo, type Frame, type Value } from './scene';

function prefix(): Demo {
  const a = [4, -2, 3, 1],
    p: Value[] = [0, '·', '·', '·', '·'];
  const frames: Frame[] = [];
  function capture(i: number, note: string) {
    const f = scene(note);
    row(f, 31, '流水', ['—', ...a], i > 0 ? [i] : []);
    row(f, 94, '累计', p, i > 0 ? [i] : [], range(i));
    if (i) caption(f, 240, 156, 'P[' + i + '] = ' + p[i - 1] + ' + (' + a[i - 1] + ') = ' + p[i], 'done');
    else caption(f, 240, 156, 'P[0] = 0', 'done');
    frames.push(f);
  }
  capture(0, '在第一笔之前留出空前缀。每一格累计值都等于左边一格加上本笔金额。');
  a.forEach((v, i) => {
    p[i + 1] = Number(p[i]) + v;
    capture(i + 1, '把第 ' + (i + 1) + ' 笔计入，累计金额变为 ' + p[i + 1] + '。');
  });
  const f = scene('查询下标 1 到 3。扣掉第一笔的 4，得到后三笔的总和 2。');
  row(f, 31, '流水', ['—', ...a], [2, 3, 4]);
  row(f, 94, '累计', p, [1, 4]);
  caption(f, 240, 156, 'P[4] − P[1] = 6 − 4 = 2', 'hot');
  frames.push(f);
  return { title: '从累计金额查区间和', frames };
}

function windowDemo(): Demo {
  const a = [1, 2, 1, 3, 3],
    frames: Frame[] = [];
  let left = 0,
    best = 0;
  const freq = [0, 0, 0, 0];
  function emit(r: number, note: string) {
    const f = scene(note);
    row(f, 34, '水果', a, [left, r], range(r, left + 1));
    row(
      f,
      98,
      '频次',
      freq.slice(1).map((v, i) => i + 1 + '×' + v),
      [],
      freq.slice(1).flatMap((v, i) => (v ? [i] : [])),
    );
    caption(
      f,
      240,
      157,
      '区间 [' + left + ', ' + (r + 1) + ')      种类 ' + freq.filter(Boolean).length + '      最长 ' + best,
    );
    frames.push(f);
  }
  for (let r = 0; r < a.length; r++) {
    freq[a[r]]++;
    if (freq.filter(Boolean).length > 2) emit(r, '加入 ' + a[r] + ' 后出现三种水果，必须移动左边界。');
    while (freq.filter(Boolean).length > 2) {
      const v = a[left++];
      freq[v]--;
      emit(
        r,
        '移走最左边的 ' +
          v +
          '。' +
          (freq[v] ? '这种水果还在，种类没有减少。' : '这一类已清空，窗口重新合法。'),
      );
    }
    best = Math.max(best, r - left + 1);
    emit(r, '右端已读到下标 ' + r + '，当前最长合法后缀长度是 ' + (r - left + 1) + '。');
  }
  return { title: '两个篮子，左右指针怎样移动', frames };
}

function stackDemo(): Demo {
  const a = [60, 58, 56, 59, 60],
    stack: number[] = [],
    ans: Value[] = a.map(() => '·'),
    frames: Frame[] = [];
  function emit(i: number, note: string, active = -1) {
    const f = scene(note);
    row(f, 31, '气温', a, [i]);
    row(
      f,
      95,
      '栈内下标',
      range(a.length).map((k) => stack[k] ?? '·'),
      [stack.length - 1],
    );
    row(
      f,
      159,
      '等待天数',
      ans,
      [active],
      range(a.length).filter((j) => ans[j] !== '·'),
    );
    frames.push(f);
  }
  a.forEach((x, i) => {
    while (stack.length && x > a[stack[stack.length - 1]]) {
      const j = stack.pop()!;
      ans[j] = i - j;
      emit(
        i,
        x + ' 高于 ' + a[j] + '，弹出下标 ' + j + '，等了 ' + i + ' − ' + j + ' = ' + (i - j) + ' 天。',
        j,
      );
    }
    stack.push(i);
    emit(i, '压入下标 ' + i + '。栈顶在右边，温度从左到右不升。');
  });
  for (const i of stack) ans[i] = 0;
  stack.length = 0;
  emit(-1, '遍历结束。两个 60 都没等到严格更高的温度，填 0。');
  return { title: '单调栈里的待答日期', frames };
}

function lookup(mode: '二分查找' | '指数搜索' | '顺序查找' | '哈希查找'): Demo {
  const exp = mode === '指数搜索',
    hash = mode === '哈希查找';
  const a = exp ? [2, 5, 5, 8, 11, 15, 15] : hash ? [4, 7, 4] : [7, 10, 10, 10, 14];
  const frames: Frame[] = [];
  function emit(i: number, done: number[], note: string, label: string) {
    const f = scene(note);
    row(f, 38, '下标', range(a.length), [i]);
    row(f, 94, '数值', a, [i], done);
    caption(f, 240, 155, label, 'done');
    frames.push(f);
  }
  if (hash) {
    emit(0, [], '目标和为 8，要找 4。表为空，先记录下标 0。', '4 → 0');
    emit(1, [0], '查找 8 − 7 = 1，表里没有，登记 7。', '4 → 0       7 → 1');
    emit(2, [0], '再次读到 4，表里有之前的 4，两个下标不同。', '答案 [0, 2]');
  } else if (mode === '顺序查找') {
    for (let i = 0; i < a.length; i++)
      emit(
        i,
        range(i),
        a[i] === 14 ? '找到目标，立即返回下标 4。' : '当前值不等于 14，继续往右。',
        '目标 14    ·    已读 ' + (i + 1) + ' 项',
      );
  } else {
    let lo = 0,
      hi = a.length;
    if (exp) {
      hi = 1;
      emit(0, [], '找第一个不小于 15 的位置。下标 0 太小，开始倍增。', '先探测 0');
      while (hi < a.length && a[hi] < 15) {
        emit(
          hi,
          range(hi),
          '读到 ' + a[hi] + '，仍小于 15，下一次探测 ' + 2 * hi + '。',
          '上界 ' + hi + ' → ' + 2 * hi,
        );
        hi *= 2;
      }
      lo = (hi >> 1) + 1;
      emit(-1, [5, 6], '探测 8 已越界，将它作为满足条件的上界，转入二分。', '候选下标 5 到 8');
    }
    while (lo < hi) {
      const mid = (lo + hi) >> 1,
        ok = exp ? mid >= a.length || a[mid] >= 15 : a[mid] > 10;
      const label = 'lo = ' + lo + '     mid = ' + mid + '     hi = ' + hi;
      const question = exp ? '是否 ≥ 15' : '是否 > 10';
      emit(
        mid,
        range(Math.min(hi, a.length), lo),
        '读到 ' +
          a[mid] +
          '，判断' +
          question +
          '。' +
          (ok ? '满足，令 hi = ' + mid + '。' : '不满足，令 lo = ' + (mid + 1) + '。'),
        label,
      );
      if (ok) hi = mid;
      else lo = mid + 1;
    }
    emit(lo, [], '左右边界相遇。分界点是下标 ' + lo + '，数值为 ' + a[lo] + '。', 'lo = hi = ' + lo);
  }
  return { title: mode, frames };
}

function knapsack(repeat: boolean): Demo {
  const dp = [0, 0, 0, 0, 0],
    frames: Frame[] = [];
  function emit(i: number, note: string) {
    const f = scene(note);
    row(f, 34, '容量', [0, 1, 2, 3, 4], [i], [i - 2]);
    row(f, 95, '最优值', dp, [i], [i - 2]);
    caption(
      f,
      240,
      155,
      i < 0 ? '重量 2    ·    价值 3' : 'dp[' + i + '] = max(0, dp[' + (i - 2) + '] + 3) = ' + dp[i],
      'done',
    );
    frames.push(f);
  }
  emit(-1, repeat ? '同一物品可以取多件，从小到大更新容量。' : '同一物品只能取一次，从大到小更新容量。');
  for (const i of repeat ? [2, 3, 4] : [4, 3, 2]) {
    dp[i] = dp[i - 2] + 3;
    emit(
      i,
      i === 4
        ? repeat
          ? '容量 2 本轮已经取过一件，正序允许再取，得到 6。'
          : '容量 2 还保留上一轮的 0，倒序只能得到 3。'
        : '青色为读取的位置，朱色为写入的位置。容量 ' + i + ' 更新为 ' + dp[i] + '。',
    );
  }
  return { title: repeat ? '完全背包' : '0/1 背包', frames };
}

function fenwick(add: boolean): Demo {
  const frames: Frame[] = [],
    path = add ? [5, 6, 8] : [7, 6, 4];
  const values = [1, 3, 3, 10, 5, 11, 7, 36];
  const start = scene(
    '原数组从 1 到 8。树状数组的每一格存一段区间的和。' +
      (add ? '将第 5 项增加 8，哪些区间要变？' : '查询前 7 项的和，从下标 7 开始。'),
  );
  row(start, 32, '下标', range(9, 1), [path[0] - 1]);
  row(start, 89, '树状数组', values);
  caption(start, 240, 150, add ? '更新时加上 lowbit' : '查询时减去 lowbit', 'done');
  frames.push(start);
  let total = 0;
  for (const i of path) {
    const f = scene('');
    const len = i & -i,
      next = add ? i + len : i - len;
    const cover = range(i, i - len);
    if (add) values[i - 1] += 8;
    else total += values[i - 1];
    row(f, 32, '下标', range(9, 1), [i - 1], cover);
    row(f, 89, '树状数组', values, [i - 1]);
    caption(f, 240, 132, '覆盖 [' + (i - len + 1) + ', ' + i + ']      lowbit(' + i + ') = ' + len);
    caption(f, 240, 166, add ? '第 5 项加 8，下一格 ' + next : '已累加 ' + total + '，下一格 ' + next, 'done');
    f.note = add
      ? '把 tree[' +
        i +
        '] 增加 8。' +
        (next > 8 ? '下标越界，更新结束。' : '加上块长，跳到下一个覆盖第 5 项的节点。')
      : '取 tree[' +
        i +
        '] 的 ' +
        values[i - 1] +
        '。' +
        (next ? '减去块长，继续取相邻的左侧区间。' : '回到下标 0，前七项之和为 28。');
    frames.push(f);
  }
  return { title: add ? '单点更新' : '前缀查询', frames };
}

type Track = [string, Value[], number[]?, number[]?];
export function tracks(title: string, steps: [string, Track, Track, Track][]): Demo {
  return {
    title,
    frames: steps.map(([note, ...data]) => {
      const f = scene(note);
      data.forEach(([name, values, hot, done], i) => row(f, 32 + 64 * i, name, values, hot, done));
      return f;
    }),
  };
}

function intervals(arrows: boolean): Demo {
  const a = [
      [1, 4],
      [2, 3],
      [3, 5],
      [6, 8],
      [7, 9],
    ],
    chosen: number[] = [],
    points: number[] = [],
    frames: Frame[] = [];
  const order = [1, 0, 2, 3, 4];
  for (const i of order) {
    const [l, r] = a[i],
      last = points[points.length - 1];
    const take = last === undefined || (arrows ? l > last : l >= last);
    if (take) {
      chosen.push(i);
      points.push(r);
    }
    const f = scene(
      '检查 [' +
        l +
        ', ' +
        r +
        ']。' +
        (arrows
          ? take
            ? '尚未命中，在右端点 ' + r + ' 射箭。'
            : '之前的箭已覆盖这个闭区间。'
          : take
            ? '与已选区间不重叠，保留。'
            : '与前一个保留区间重叠，删除。'),
    );
    for (let t = 1; t <= 9; t++) caption(f, 40 + 40 * t, 17, t, 'muted');
    a.forEach(([start, end], j) => {
      item(
        f,
        'i' + j,
        40 + 20 * (start + end),
        47 + j * 30,
        start + '–' + end,
        style(j, [i], chosen),
        40 * (end - start),
        23,
      );
    });
    if (arrows) for (const p of points) line(f, [40 + 40 * p, 29], [40 + 40 * p, 188], 'hot', true);
    frames.push(f);
  }
  return { title: arrows ? '气球与箭' : '区间调度', frames };
}

function hull(): Demo {
  const frames: Frame[] = [];
  const lines = [
    [0, 0],
    [-2, 6],
    [-4, 8],
  ];
  const names = ['A', 'B', 'C'];
  const pt = (x: number, y: number): [number, number] => [80 + x * 78, 91 - y * 9];
  for (const x of [-2, -1, 0, 1, 2, 3, 4]) {
    const f = scene(
      x === -2
        ? '画出三条候选直线，查询时希望取纵坐标最小的一条。'
        : x === -1
          ? 'B 在 x = 3 才追上 A，C 却在 x = 1 就追上了 B。删除没有最优区间的 B。'
          : '查询 x = ' +
            x +
            '。' +
            (x < 2
              ? 'A 仍然最低。'
              : x === 2
                ? 'A 与 C 持平，之后 C 只会更低，弹出 A。'
                : 'C 给出的最小值为 ' + (8 - 4 * x) + '。'),
    );
    lines.forEach(([m, b], i) => {
      if ((i === 1 && x >= 0) || (i === 0 && x > 2)) return;
      line(f, pt(0, b), pt(4, 4 * m + b), i === 1 ? 'ink' : i === 0 ? 'done' : 'hot');
      caption(f, 53, pt(0, b)[1], names[i], i === 0 ? 'done' : 'ink');
    });
    if (x >= 0) {
      const y = Math.min(0, 8 - 4 * x);
      line(f, [pt(x, 0)[0], 14], [pt(x, 0)[0], 170], 'ink');
      item(f, 'minimum', ...pt(x, y), y, 'hot', 28, 28, 'node');
      caption(f, 439, 27, 'x = ' + x);
    }
    frames.push(f);
  }
  return { title: '下包络上的最优直线', frames };
}

export const sequences: Record<number, () => Demo[]> = {
  1: () => [prefix()],
  2: () => [windowDemo()],
  3: () => [stackDemo()],
  4: () => [lookup('二分查找')],
  8: () => [knapsack(false), knapsack(true)],
  9: () => [fenwick(false), fenwick(true)],
  18: () => [lookup('顺序查找'), lookup('哈希查找'), lookup('指数搜索')],
  20: () => [intervals(false), intervals(true)],
  32: () => [hull()],
};
