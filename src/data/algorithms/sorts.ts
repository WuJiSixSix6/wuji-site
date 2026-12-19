import { caption, item, line, range, row, scene, style, type Demo, type Frame } from './scene';

type Method = '冒泡排序' | '选择排序' | '插入排序' | '希尔排序' | '堆排序' | '归并排序' | '三路快排';

// Each bar keeps its original identity, including when several keys are equal.
function bars(title: Method): Demo {
  const values = title === '三路快排' ? [4, 6, 4, 1, 5, 4, 2] : [4, 2, 6, 1, 5, 3];
  const a = range(values.length);
  const val = (i: number) => values[a[i]];
  const frames: Frame[] = [];
  const n = a.length;
  function step(note: string, hot: number[] = [], done: number[] = []) {
    const f = scene(note);
    line(f, [22, 146], [458, 146]);
    a.forEach((id, i) => {
      const x = 240 + (i - (n - 1) / 2) * 61;
      const h = 14 + values[id] * 16;
      item(f, 'bar' + id, x, 145 - h / 2, values[id], style(i, hot, done), 43, h, 'bar');
      caption(f, x, 167, i, hot.includes(i) ? 'hot' : 'muted');
    });
    frames.push(f);
  }
  function swap(i: number, j: number, note: string, done: number[] = []) {
    [a[i], a[j]] = [a[j], a[i]];
    step(note, [i, j], done);
  }
  step('上方数字是元素值，下方是下标。朱色表示当前操作的位置，青色标出已处理的部分。');
  if (title === '冒泡排序') {
    for (let end = n - 1; end > 0; end--) {
      let moved = false;
      for (let i = 0; i < end; i++) {
        const done = range(n, end + 1);
        const change = val(i) > val(i + 1);
        step(
          '比较 ' +
            val(i) +
            ' 和 ' +
            val(i + 1) +
            (change ? '，左边更大，准备交换。' : '，顺序正确，继续向右。'),
          [i, i + 1],
          done,
        );
        if (change) {
          swap(i, i + 1, '交换相邻项，较大的值向右移动一格。', done);
          moved = true;
        }
      }
      step('本轮结束，右端的 ' + val(end) + ' 已经归位。', [], range(n, end));
      if (!moved) break;
    }
  } else if (title === '选择排序') {
    for (let i = 0; i < n - 1; i++) {
      let best = i;
      for (let j = i + 1; j < n; j++) {
        const old = best;
        if (val(j) < val(best)) best = j;
        step(
          '从下标 ' + i + ' 开始找最小项。比较后暂时选中下标 ' + best + ' 的 ' + val(best) + '。',
          [old, j],
          range(i),
        );
      }
      if (best !== i)
        swap(i, best, '把本轮最小值 ' + val(best) + ' 送到下标 ' + i + '，左侧有序区增加一项。', range(i));
    }
  } else if (title === '插入排序' || title === '希尔排序') {
    for (let gap = title === '插入排序' ? 1 : n >> 1; gap; gap >>= 1) {
      for (let i = gap; i < n; i++) {
        const x = val(i);
        step('间隔为 ' + gap + '，取出 ' + x + ' 与同组的前一项比较。', [i - gap, i], range(i));
        let j = i;
        while (j >= gap && val(j - gap) > x) {
          swap(
            j - gap,
            j,
            '把 ' + val(j - gap) + ' 向右挪 ' + gap + ' 格，' + x + ' 继续向左找插入位置。',
            range(i),
          );
          j -= gap;
        }
      }
      if (gap > 1) step('各间隔组已经有序。缩小间隔，最后以步长 1 完成插入。');
    }
  } else if (title === '堆排序') {
    function sink(i: number, end: number) {
      while (2 * i + 1 < end) {
        let j = 2 * i + 1;
        if (j + 1 < end && val(j + 1) > val(j)) j++;
        step(
          '比较父节点 ' + val(i) + ' 和较大的孩子 ' + val(j) + '，堆的有效范围为 [0, ' + end + ')。',
          [i, j],
          range(n, end),
        );
        if (val(i) >= val(j)) break;
        swap(i, j, '父节点较小，向下交换，保持上层的堆序。', range(n, end));
        i = j;
      }
    }
    for (let i = (n >> 1) - 1; i >= 0; i--) sink(i, n);
    for (let end = n - 1; end > 0; end--) {
      swap(0, end, '堆顶 ' + val(0) + ' 是剩余最大值，放到下标 ' + end + ' 后缩小堆。', range(n, end + 1));
      sink(0, end);
    }
  } else if (title === '归并排序') {
    function merge(l: number, r: number) {
      if (r - l <= 1) return;
      const m = (l + r) >> 1;
      step('拆分区间 [' + l + ', ' + r + ')，分界下标为 ' + m + '。', range(m, l), range(r, m));
      merge(l, m);
      merge(m, r);
      const left = a.slice(l, m),
        right = a.slice(m, r);
      for (let p = l; p < r; p++) {
        const action = left.length && right.length ? '比较两队队首，' : '一队已空，';
        const takeLeft = !right.length || (left.length > 0 && values[left[0]] <= values[right[0]]);
        const id = (takeLeft ? left : right).shift()!;
        step(
          action + '从' +
            (takeLeft ? '左' : '右') +
            '队取出 ' +
            values[id] +
            '，写入归并结果的下标 ' +
            p +
            '。',
          [a.indexOf(id)],
          range(p, l),
        );
        a.splice(a.indexOf(id), 1);
        a.splice(p, 0, id);
        step('青色为本轮已合并的前缀，未取出的两队保持原顺序。', [], range(p + 1, l));
      }
    }
    merge(0, n);
  } else {
    const fixed: number[] = [];
    function sort(l: number, r: number) {
      if (r - l < 2) {
        if (r > l) fixed.push(l);
        return;
      }
      const pivot = val(l);
      let lt = l,
        i = l,
        gt = r;
      step('本轮取首项 ' + pivot + ' 为基准，待分区间为 [' + l + ', ' + r + ')。', [l], fixed);
      while (i < gt) {
        const x = val(i);
        if (x < pivot) {
          swap(i, lt, x + ' 小于 ' + pivot + '，送至左段，lt 与 i 同时右移。', fixed);
          lt++;
          i++;
        } else if (x > pivot) {
          gt--;
          swap(i, gt, x + ' 大于 ' + pivot + '，送至右段，留在原位检查换回的值。', fixed);
        } else {
          step(x + ' 等于基准，扩大中间段，i 前进一步。', [i], fixed);
          i++;
        }
      }
      fixed.push(...range(gt, lt));
      step('下标 [' + lt + ', ' + gt + ') 的元素都等于 ' + pivot + '，整段归位。', [], fixed);
      sort(l, lt);
      sort(gt, r);
    }
    sort(0, n);
  }
  step('排序完成。下标不变，所有元素已按非降序排列。', [], range(n));
  return { title, frames };
}

function counting(): Demo {
  const keys = [2, 0, 2, 1, 0],
    labels = ['2a', '0a', '2b', '1', '0b'];
  const pos = [0, 0, 0],
    output = Array<string>(keys.length).fill('·');
  const frames: Frame[] = [];
  function step(note: string, stage: string, i = -1, k = -1, j = -1) {
    const f = scene(note);
    row(f, 32, '输入', labels, [i]);
    row(
      f,
      96,
      stage,
      pos.map((n, key) => key + '→' + n),
      [k],
    );
    row(
      f,
      160,
      '输出',
      output,
      [j],
      range(keys.length).filter((v) => output[v] !== '·'),
    );
    frames.push(f);
  }
  step('按数字从小到大排列。字母 a、b 标明同值元素的先后次序，不参与比较。', '频次');
  keys.forEach((k, i) => {
    pos[k]++;
    step('读到 ' + labels[i] + '，键 ' + k + ' 的出现次数变为 ' + pos[k] + '。', '频次', i, k);
  });
  let start = 0;
  for (const [k, n] of pos.entries()) {
    pos[k] = start;
    start += n;
  }
  step('把频次转成起点。0 从下标 0 写起，两个 0 占去两格，1 从下标 2 写起，2 从下标 3 写起。', '下一空位');
  keys.forEach((k, i) => {
    const j = pos[k]++;
    output[j] = labels[i];
    step(
      '把 ' + labels[i] + ' 写到下标 ' + j + '，键 ' + k + ' 的下一个空位右移到 ' + pos[k] + '。',
      '下一空位',
      i,
      k,
      j,
    );
  });
  step('0a 仍在 0b 之前，2a 仍在 2b 之前。按输入顺序依次写入，保留了同值元素的相对顺序。', '下一空位');
  return { title: '计数排序', frames };
}

function distribution(title: '桶排序' | '基数排序'): Demo {
  const frames: Frame[] = [];
  const radix = title === '基数排序',
    bucket = title === '桶排序';
  const a = radix ? [21, 12, 20, 11, 13, 2] : [8, 2, 7, 0, 4, 1];
  let ids = range(a.length);
  for (const place of radix ? [1, 10] : [1]) {
    const groups: number[][] = Array.from({ length: bucket ? 3 : 4 }, () => []);
    const key = (v: number) => (bucket ? Math.floor(v / 3) : Math.floor(v / place) % 10);
    function capture(note: string, active = -1, collect = false) {
      const f = scene(note);
      groups.forEach((g, i) => {
        const x = 240 + (i - (groups.length - 1) / 2) * 107;
        caption(f, x, 71, bucket ? 3 * i + '–' + (3 * i + 2) : (place === 1 ? '个位 ' : '十位 ') + i, 'muted');
        line(f, [x - 46, 89], [x + 46, 89]);
        g.forEach((id, j) => {
          if (!collect) item(f, 'tile' + id, x, 110 + 30 * j, a[id], active === id ? 'hot' : 'done', 48, 27);
        });
      });
      ids.forEach((id, i) => {
        if (collect || !groups[key(a[id])].includes(id))
          item(f, 'tile' + id, 65 + 70 * i, 27, a[id], collect ? 'done' : 'ink', 56, 34);
      });
      frames.push(f);
    }
    capture(
      radix
        ? '这一轮按' + (place === 1 ? '个位' : '十位') + '分配。只画出 0 到 3 号桶，按进入顺序收集。'
        : '按数值范围分配到三个桶，桶号从 0 开始。',
    );
    for (const id of ids) {
      const k = key(a[id]);
      groups[k].push(id);
      capture(a[id] + ' 进入第 ' + k + ' 号桶，排在此前进入的元素后面。', id);
    }
    if (bucket) {
      for (const g of groups) {
        for (let j = 1; j < g.length; j++) {
          let k = j;
          while (k > 0 && a[g[k - 1]] > a[g[k]]) {
            [g[k - 1], g[k]] = [g[k], g[k - 1]];
            capture('在桶内做插入排序，较小的数向前移动。', g[--k]);
          }
        }
      }
    }
    ids = groups.flat();
    capture(
      radix && place === 1 ? '先收集个位排序结果，下一轮再看十位。' : '按桶号依次收集，得到有序结果。',
      -1,
      true,
    );
  }
  return { title, frames };
}

export const sorting: Record<number, () => Demo[]> = {
  17: () => [bars('冒泡排序'), bars('选择排序'), bars('插入排序')],
  21: () => [bars('归并排序')],
  22: () => [bars('三路快排')],
  23: () => [bars('希尔排序'), bars('堆排序')],
  25: () => [counting(), distribution('桶排序'), distribution('基数排序')],
};
