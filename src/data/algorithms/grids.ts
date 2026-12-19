import { caption, matrix, range, scene, type Demo, type Frame, type Value } from './scene';

function board(title: string, states: [Value[][], number[], number[], string, string, string][]): Demo {
  return {
    title,
    frames: states.map(([cells, hot, done, label, value, note]) => {
      const f = scene(note);
      matrix(f, cells, hot, done, 158);
      caption(f, 382, 50, label);
      caption(f, 382, 95, value, 'hot');
      caption(f, 382, 143, '朱色 · 当前', 'muted');
      return f;
    }),
  };
}

function flood(mode: '岛屿面积' | '边界飞地' | '多源 BFS'): Demo {
  const bfs = mode === '多源 BFS',
    boundary = mode === '边界飞地';
  const map = bfs
    ? [
        [0, 1, 1, 1],
        [1, 1, 1, 1],
        [1, 1, 1, 0],
      ]
    : !boundary
      ? [
          [1, 1, 0, 0, 1],
          [1, 1, 0, 0, 1],
          [0, 0, 1, 0, 0],
        ]
      : [
          [0, 0, 0, 1, 0],
          [0, 1, 0, 1, 0],
          [0, 1, 1, 0, 0],
          [0, 0, 0, 0, 0],
        ];
  const w = map[0].length,
    h = map.length;
  const seen = new Set<number>(),
    todo: number[] = [],
    dist: number[] = [];
  const states: Parameters<typeof board>[1] = [];
  function push(k: number, d: number) {
    if (seen.has(k)) return;
    seen.add(k);
    todo.push(k);
    dist[k] = d;
  }
  function emit(k: number, note: string, label: string, value: string) {
    const cells = map.map((r, i) => r.map((x, j) => (bfs ? (dist[i * w + j] ?? '·') : x || '·')));
    states.push([cells, [k], Array.from(seen), label, value, note]);
  }
  let best = 0,
    area = 0;
  function run() {
    area = 0;
    while (todo.length) {
      const k = bfs ? todo.shift()! : todo.pop()!;
      const i = Math.floor(k / w),
        j = k % w;
      area++;
      for (const [x, y] of [
        [i + 1, j],
        [i - 1, j],
        [i, j + 1],
        [i, j - 1],
      ]) {
        if (x >= 0 && x < h && y >= 0 && y < w && (bfs || map[x][y])) push(x * w + y, dist[k] + 1);
      }
      const next = todo.map((id) => '(' + Math.floor(id / w) + ',' + (id % w) + ')').join('、');
      emit(
        k,
        '取出 (' +
          i +
          ', ' +
          j +
          ')，标记新发现的四邻。' +
          (next ? (bfs ? '队首到队尾为 ' : '栈底到栈顶为 ') + next + '。' : '待处理列表已空。'),
        bfs ? '当前距离' : boundary ? '可离开陆地' : '本岛面积',
        String(bfs ? dist[k] : boundary ? seen.size : area),
      );
    }
    best = Math.max(best, area);
  }
  if (bfs || boundary) {
    map.forEach((r, i) =>
      r.forEach((x, j) => {
        if (bfs ? x === 0 : x === 1 && (i === 0 || i === h - 1 || j === 0 || j === w - 1)) push(i * w + j, 0);
      }),
    );
    emit(
      -1,
      bfs
        ? '两个零点同时入队。数字表示最短距离，点号代表还没有访问。'
        : '从边界上的陆地出发，青色表示已经找到出口的陆地。',
      '起点数量',
      String(todo.length),
    );
    run();
    emit(
      -1,
      bfs
        ? '队列清空，每格的数值都是到最近零点的距离。'
        : '总共 5 格陆地，减去 2 格能走到边界的陆地，剩下 3 格飞地。',
      bfs ? '最大距离' : '飞地数量',
      bfs ? '2' : '3',
    );
  } else {
    emit(-1, '点号是水，1 是陆地。每次发现新的陆地就把它压入栈，顺着四个方向搜索。', '最大面积', '0');
    map.forEach((r, i) =>
      r.forEach((v, j) => {
        if (v && !seen.has(i * w + j)) {
          push(i * w + j, 0);
          run();
          emit(
            -1,
            '这座岛的面积为 ' +
              area +
              '。' +
              (i === h - 1 ? '三座岛都已访问，最大面积为 ' + best + '。' : '继续扫描剩下的格子。'),
            '最大面积',
            String(best),
          );
        }
      }),
    );
  }
  return board(mode, states);
}

function queens(): Demo {
  const route: number[] = [],
    states: Parameters<typeof board>[1] = [];
  function emit(c: number, note: string) {
    const r = route.length;
    const cells: Value[][] = range(4).map((i) =>
      range(4).map((j) =>
        route[i] === j
          ? '♛'
          : route.some((col, k) => col === j || Math.abs(i - k) === Math.abs(j - col))
            ? '×'
            : '·',
      ),
    );
    if (c >= 0) cells[r][c] = '!';
    states.push([
      cells,
      c < 0 ? [] : [4 * r + c],
      route.map((v, i) => 4 * i + v),
      '已放列号',
      route.join('  ') || '空',
      note,
    ]);
  }
  function visit(r: number): boolean {
    if (r === 4) return true;
    for (let c = 0; c < 4; c++) {
      if (route.some((x, i) => x === c || Math.abs(x - c) === r - i)) continue;
      route.push(c);
      emit(-1, '第 ' + (r + 1) + ' 行选择下标 ' + c + '。叉号标记被占用的列和斜线。');
      if (visit(r + 1)) return true;
      route.pop();
      emit(c, '继续向下无解，撤销这一枚皇后，释放它占用的列和两条斜线。');
    }
    return false;
  }
  emit(-1, '每行只放一枚皇后。演示按列从小到大尝试，直到第一组完整解。');
  visit(0);
  emit(-1, '找到一组合法布局。继续撤销并搜索，还能得到镜像解 [2, 0, 3, 1]。');
  return board('四皇后 · 选择与撤销', states);
}

function aStar(): Demo {
  const cells: Value[][] = [
    [0, 0, '×'],
    ['×', 0, '×'],
    [0, 0, 0],
  ];
  return board('A* · 八方向寻路', [
    [cells, [0], [], '起点 (0,0)', 'f = 0 + 2', '允许斜走，剩余距离的下界取行列差的最大值。叉号为障碍。'],
    [cells, [1], [0], '右邻 (0,1)', 'f = 1 + 2', '从起点向右走一格，已走 1 步，至少还要 2 步。'],
    [cells, [4], [0], '斜邻 (1,1)', 'f = 1 + 1', '斜走到中心，估计总步数只有 2，因此优先扩展中心。'],
    [
      cells,
      [8],
      [0, 4],
      '目标 (2,2)',
      'f = 2 + 0',
      '从中心斜走到终点，终点以总代价 2 入堆。其他待选点的估计都更大。',
    ],
    [cells, [], [0, 4, 8], '弹出目标', '2 步 · 3 格', '最短路确定。原题按格子计数，还要算上起点，所以返回 3。'],
  ]);
}

function puzzle(): Demo {
  const goal = '123804765';
  const states: Parameters<typeof board>[1] = [];
  // Trace an actual bounded DFS, including pruned branches.
  const start = '263814075';
  const h = (s: string) =>
    Array.from(s).reduce((sum, c, i) => {
      const j = goal.indexOf(c);
      return c === '0'
        ? sum
        : sum + Math.abs((i % 3) - (j % 3)) + Math.abs(Math.floor(i / 3) - Math.floor(j / 3));
    }, 0);
  let bound = h(start);
  const path = new Set([start]);
  function search(s: string, g: number): number {
    const i = s.indexOf('0'),
      cost = g + h(s);
    const cells = range(3).map((r) => Array.from(s.slice(3 * r, 3 * r + 3)).map((x) => (x === '0' ? '□' : x)));
    const note =
      cost > bound
        ? '估计总代价为 ' + cost + '，超过上限 ' + bound + '。剪掉当前分支，退回上层。'
        : s === goal
          ? '达到螺旋目标 123804765，最少需要 ' + g + ' 步。'
          : g === 0
            ? bound === h(start)
              ? '方框代表空格。八个数字的曼哈顿距离之和为 ' + bound + '，先试能否在这么多步内到达目标。'
              : '上一轮没有解。被剪掉的分支中，最小估计值为 ' + bound + '，用它作为新上限，从起点重试。'
            : '已走 ' + g + ' 步，至少还要 ' + h(s) + ' 步。估计值未超限，继续移动空格。';
    states.push([
      cells,
      [i],
      range(9).filter((k) => s[k] === goal[k]),
      '本轮上限 ' + bound,
      'f = ' + g + ' + ' + h(s) + ' = ' + cost,
      note,
    ]);
    if (cost > bound) return cost;
    if (s === goal) return -1;
    let next = Infinity;
    for (const j of [i - 3, i + 3, i - 1, i + 1]) {
      if (j < 0 || j >= 9 || (Math.abs(i - j) === 1 && Math.floor(i / 3) !== Math.floor(j / 3))) continue;
      const a = Array.from(s);
      [a[i], a[j]] = [a[j], a[i]];
      const v = a.join('');
      if (path.has(v)) continue;
      path.add(v);
      const r = search(v, g + 1);
      if (r === -1) return -1;
      path.delete(v);
      next = Math.min(next, r);
    }
    return next;
  }
  while (bound <= 15) {
    const next = search(start, 0);
    if (next === -1) break;
    bound = next;
  }
  return board('八数码 · 估价与剪枝', states);
}

export const grids: Record<number, () => Demo[]> = {
  5: () => [flood('多源 BFS')],
  19: () => [flood('岛屿面积'), flood('边界飞地')],
  24: () => [queens()],
  27: () => [aStar()],
  29: () => [puzzle()],
};
