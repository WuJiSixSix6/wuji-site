---
title: 数据结构与算法 · 困难 10｜懒标记线段树，整段修改什么时候下传？
shortTitle: 困难 10｜懒标记线段树，整段修改什么时候下传？
summary: 从货架补货推导区间加和区间求和，再把货架变成频次表，找奇数前缀的中位数。沿着树走一遍，分清节点里已经算过的量和孩子还欠的更新。
pubDate: 2026-12-19T08:10:00+08:00
category: 数据结构与算法
tags: [困难, 线段树, 懒标记, 区间查询]
---

[系列目录](/blog/dsa-00-guide/) · 10/32 · <a href="/code/dsa-10-segment-tree.py" download>下载 Python 源码</a>

有八个货架，每个都补 3 件商品。只要知道原先的总数，就能直接把仓库总量加 24。下一位同事只想查前四个货架，这时才需要知道左右两半各增加了 12。

线段树把这种按需拆分的思路固定下来。根管整段 $[0,n)$，内部节点在中点分成两个互不重叠的子区间，直到叶子只管一个位置。父节点用两个孩子的和回答整段查询。

## 一次修改，两个记录

对代表 $[l,r)$ 的节点 $p$，维护两个数字。

- `total[p]` 已经算进本节点收到的所有加法，包含尚未交给孩子的部分。
- `lazy[p]` 记录每个元素还需要向下传递的增量。祖先若有未下传的增量，当前节点还看不到它。

整段加 $d$ 时，当前总量增加 $d(r-l)$，标记只增加 $d$。若下一次操作只覆盖一部分，先把标记交给两个孩子，再清空自己的标记。此时父节点的总量**不能再加一次**。

| 操作，初始八格全空 | 根总量 | 根标记 | 左半总量 | 右半总量 |
| --- | --- | --- | --- | --- |
| 全部加 3 | 24 | 3 | 0 | 0 |
| 查询左半，触发下传 | 24 | 0 | 12 | 12 |
| 右半加 2 | 32 | 0 | 12 | 20 |

最后一行修改了孩子，返回父节点时要把左右总量重新相加。这一上一下，分别对应合并和下传。

## 模板代码 · 区间加与区间求和

输入 $n\ge1$，初始为全零数组。`add(l, r, d)` 和 `query(l, r)` 都使用从零开始的半开区间。节点从 1 编号，两个孩子依次是 $2p$ 和 $2p+1$。

```python
class RangeTree:
    def __init__(self, n):
        self.n = n
        self.total = [0] * (4 * n)
        self.lazy = [0] * (4 * n)

    def _apply(self, p, length, d):
        self.total[p] += length * d
        self.lazy[p] += d

    def _push(self, p, l, r):
        d = self.lazy[p]
        if d and r - l > 1:
            m = (l + r) // 2
            self._apply(2 * p, m - l, d)
            self._apply(2 * p + 1, r - m, d)
            self.lazy[p] = 0

    def add(self, left, right, d):
        def visit(p, l, r):
            if right <= l or r <= left:
                return
            if left <= l and r <= right:
                self._apply(p, r - l, d)
                return
            self._push(p, l, r)
            m = (l + r) // 2
            visit(2 * p, l, m)
            visit(2 * p + 1, m, r)
            self.total[p] = self.total[2 * p] + self.total[2 * p + 1]

        visit(1, 0, self.n)

    def query(self, left, right):
        def visit(p, l, r):
            if right <= l or r <= left:
                return 0
            if left <= l and r <= right:
                return self.total[p]
            self._push(p, l, r)
            m = (l + r) // 2
            return visit(2 * p, l, m) + visit(2 * p + 1, m, r)

        return visit(1, 0, self.n)
```

每层只有跨过查询左右边界的节点需要继续拆分，完整覆盖的节点立即返回。每层只展开常数个节点，单次修改和查询均为 $O(\log(n+1))$，树占 $O(n)$ 空间。查询中下传只重新分配已有增量，不改变父节点的和，因此不用重新合并。

## 例题一 · [洛谷 P3372 线段树 1](https://www.luogu.com.cn/problem/P3372)

**题意**　给出初始数组。操作 `1 x y k` 给闭区间 $[x,y]$ 每项加 $k$，操作 `2 x y` 输出该段和。原题位置从 1 开始。

**手算**　数组 `[3,3,3,3,3]`，先执行 `1 2 4 2`，变为 `[3,5,5,5,3]`。查询第 3 到 5 项返回 13，查询全段返回 21。

**分析**　把原题的 $[x,y]$ 换成模板的 $[x-1,y)$。初始数组并非全零，可以逐点加入。更新区间跨过树根的分界时，两边要按各自长度累加，尤其要用奇数长度测试左右长度不同的情形。

```python
def range_ops(a, ops):
    tree = RangeTree(len(a))
    for i, x in enumerate(a):
        tree.add(i, i + 1, x)
    answers = []
    for command in ops:
        op, x, y = command[:3]
        if op == 1:
            tree.add(x - 1, y, command[3])
        else:
            answers.append(tree.query(x - 1, y))
    return answers


ops = [(1, 2, 4, 2), (2, 3, 5), (2, 1, 5)]
print(range_ops([3] * 5, ops))  # [13, 21]
```

初始 $n$ 项和 $q$ 次操作共需 $O((n+q)\log(n+1))$ 时间，除输出外空间 $O(n)$。如果从叶子向上合并建树，初始化可以降为线性时间。

## 例题二 · [洛谷 P1168 中位数](https://www.luogu.com.cn/problem/P1168)

**题意**　依次读入整数，在读到第 1、3、5……个数后，输出当前前缀的中位数。

**手算**　输入 `[7,2,5,2,9]`，答案依次是 7、5、5。前五个数排序后是 `[2,2,5,7,9]`，两次出现的 2 分别占一个名次。

**分析**　先把不同值映射到升序排名。每个叶子存相应值出现的次数，读到一个数就给对应位置加一。前缀长度为 $i$ 时，要求第 $(i+1)/2$ 小。若左子树计数足够就向左，否则扣掉左侧数量再向右，直到叶子。查询前先下传标记，保证子树计数准确。

```python
def shelf_of(tree, k):
    if k < 1 or k > tree.total[1]:
        return -1
    p, l, r = 1, 0, tree.n
    while r - l > 1:
        tree._push(p, l, r)
        m = (l + r) // 2
        count = tree.total[2 * p]
        if k <= count:
            p, r = 2 * p, m
        else:
            k -= count
            p, l = 2 * p + 1, m
    return l


def medians(a):
    values = sorted(set(a))
    rank = {v: i for i, v in enumerate(values)}
    tree = RangeTree(len(values))
    result = []
    for i, x in enumerate(a, 1):
        p = rank[x]
        tree.add(p, p + 1, 1)
        if i % 2:
            result.append(values[shelf_of(tree, (i + 1) // 2)])
    return result


print(medians([7, 2, 5, 2, 9]))  # [7, 5, 5]
```

树上选第 $k$ 项只走一条路径。含排序在内，期望总时间 $O(n\log(n+1))$，空间 $O(n)$。树里的每个计数非负，才能用左子树总量划分排名。
