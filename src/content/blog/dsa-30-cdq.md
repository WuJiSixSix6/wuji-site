---
title: 数据结构与算法 · 地狱 30｜CDQ 分治，把三个条件拆开处理
shortTitle: 地狱 30｜CDQ 分治，把三个条件拆开处理
summary: 按时间切开操作序列，按横坐标扫描，再用树状数组统计纵坐标。先处理历史矩形查询，再把时间换成第三个坐标，解决三维偏序。
pubDate: 2026-12-19T08:30:00+08:00
category: 数据结构与算法
tags: [地狱, 分治算法, CDQ 分治, 离线算法, 树状数组, 三维偏序]
---

[系列目录](/blog/dsa-00-guide/) · 30/32 · <a href="/code/dsa-30-cdq.py" download>下载 Python 源码</a>

地图上不断有新订单到达，每笔带一个坐标 $(x,y)$ 和金额 $w$。运营人员偶尔框出一个矩形，想知道**当时**这个区域已经收到多少金额。若把所有订单先放到图上再回答，晚到的订单就会跑进早先的统计里。

先从一种简单查询做起。在时刻 $t$，查询横坐标不超过 $X$、纵坐标不超过 $Y$ 的历史订单金额。每笔订单要满足三个条件才能计入。

$$
t_i<t,\qquad x_i\le X,\qquad y_i\le Y
$$

CDQ 分治用递归处理第一个条件，把剩下两个条件交给一次扫描。这里假设所有操作都已知，允许离线计算。

## 一对操作只会跨越一次左右边界

把操作序列按先后顺序对半分开。一次添加对一次查询有贡献，只可能落在下列三种情况。

- 两者都在左半段，递归处理左半段。
- 两者都在右半段，递归处理右半段。
- 添加在左、查询在右，时间条件已经满足，本轮只检查坐标。

右侧添加绝不能影响左侧查询。任意一对先添加、后查询的操作，从根往下走，必有唯一一个节点第一次把它们分到两侧。它们只在这个节点相遇，既不会遗漏也不会重复。这和[归并时统计逆序对](/blog/dsa-21-merge-sort/)的计数方式很相似。

## 模板代码 · 左边添加，右边查询

每轮将左侧添加和右侧查询分别按 $x$ 升序排列。右侧指针走到 $X$ 时，把左侧所有 $x\le X$ 的金额加入一棵按 $y$ 排列的[树状数组](/blog/dsa-09-fenwick/)。此时查询 $y\le Y$ 的前缀和即可。

事件格式为 `("add", x, y, 金额)` 或 `("ask", X, Y, 答案编号)`。查询编号从零开始，同一编号的贡献会累加。坐标和金额均为整数。

```python
from bisect import bisect_left, bisect_right


def cdq(events, query_count):
    ys = sorted({y for op, x, y, v in events if op == "add"})
    bit = [0] * (len(ys) + 1)
    answer = [0] * query_count

    def update(y, delta):
        i = bisect_left(ys, y) + 1
        while i < len(bit):
            bit[i] += delta
            i += i & -i

    def prefix(y):
        i = bisect_right(ys, y)
        total = 0
        while i:
            total += bit[i]
            i -= i & -i
        return total

    def solve(l, r):
        if r - l <= 1:
            return
        m = (l + r) // 2
        solve(l, m)
        solve(m, r)
        left = sorted((x, y, w) for op, x, y, w in events[l:m]
                      if op == "add")
        right = sorted((x, y, q) for op, x, y, q in events[m:r]
                       if op == "ask")
        p = 0
        for x, y, q in right:
            while p < len(left) and left[p][0] <= x:
                _, row, weight = left[p]
                update(row, weight)
                p += 1
            answer[q] += prefix(y)
        for i in range(p):
            _, row, weight = left[i]
            update(row, -weight)

    solve(0, len(events))
    return answer
```

这里有两处容易漏掉的等号。扫描时 `<=` 让横坐标相同的订单计入，`bisect_right` 让纵坐标等于查询上界的订单也计入。退出本轮时，只撤销实际加入的前 $p$ 笔，保证下一轮从空树开始。

设一共 $N$ 个事件，查询编号数量不超过 $N$。每层排序和树状数组操作合计 $O(N\log(N+1))$，共 $O(\log(N+1))$ 层。总时间 $O(N\log^2(N+1))$，空间 $O(N)$。本实现进入两个子问题后才申请本层的排序副本，也没有改动事件原顺序。

## 例题一 · [洛谷 P4390 Mokia 摩基亚](https://www.luogu.com.cn/problem/P4390)

**题意**　`0 w` 初始化边长为 $w$ 的全零方格图。`1 x y a` 给坐标 $(x,y)$ 增加 $a$ 名用户。`2 x1 y1 x2 y2` 查询包含边界的矩形内共有多少用户。`3` 结束。

**手算**　先给 `(1,1)` 增加 5 人、`(2,3)` 增加 7 人。查询 `[1,2] × [1,2]` 得 5，再给 `(2,2)` 增加 2 人，重查得 7。

**分析**　记二维前缀为 $F(X,Y)$。从右上角的前缀出发，减掉左边和下方多算的两条区域。左下角被减了两遍，要补回来一次。坐标从 1 开始，边界为 0 的前缀天然为空。

$$
\begin{aligned}
A={}&F(x_2,y_2)-F(x_1-1,y_2)\\
   &-F(x_2,y_1-1)+F(x_1-1,y_1-1)
\end{aligned}
$$

```python
def mokia(commands):
    events = []
    q = 0
    for op in commands:
        if op[0] == 3:
            break
        if op[0] == 1:
            _, x, y, weight = op
            events.append(("add", x, y, weight))
        elif op[0] == 2:
            _, a, b, c, d = op
            for x, y in [(c, d), (a-1, d), (c, b-1), (a-1, b-1)]:
                events.append(("ask", x, y, q))
                q += 1
    sums = cdq(events, q)
    return [sums[i] - sums[i+1] - sums[i+2] + sums[i+3]
            for i in range(0, q, 4)]


ops = [(0, 3), (1, 1, 1, 5), (1, 2, 3, 7), (2, 1, 1, 2, 2),
       (1, 2, 2, 2), (2, 1, 1, 2, 2), (3,)]
print(mokia(ops))  # [5, 7]
```

四次前缀查询之间没有添加，看到的是同一批用户。事件数最多放大四倍，仍为 $O(N\log^2(N+1))$ 时间和 $O(N)$ 空间。只对实际出现的纵坐标建树，无需申请整个方格图。

## 例题二 · [洛谷 P3810 三维偏序 / 陌上花开](https://www.luogu.com.cn/problem/P3810)

**题意**　每条记录有三项指标。令 $f(i)$ 是除自身以外、三项分别不超过记录 $i$ 的记录数。对每个 $d=0,\ldots,n-1$，输出满足 $f(i)=d$ 的记录数量。

**手算**　`[(1,1,1),(1,1,1),(2,1,2),(1,2,2)]` 的逐点结果是 `[1,1,2,2]`，题目要求的频次直方图为 `[0,2,2,0]`。

**分析**　把第三维 $z$ 当时间，每个点产生一次权为 1 的添加与一次查询。相同 $z$ 时先排所有添加，再排所有查询，重复点才能互相看见。统计时先减去自身，再给对应档位加一。

```python
def dominance_histogram(points):
    timeline = []
    for i, point in enumerate(points):
        x, y, z = point
        timeline.append((z, 0, ("add", x, y, 1)))
        timeline.append((z, 1, ("ask", x, y, i)))
    events = [event for z, flag, event in sorted(timeline)]
    hist = [0] * len(points)
    for v in cdq(events, len(points)):
        hist[v - 1] += 1
    return hist


print(dominance_histogram([(1, 1, 1), (1, 1, 1), (2, 1, 2), (1, 2, 2)]))
# [0, 2, 2, 0]
```

时间 $O(n\log^2(n+1))$，空间 $O(n)$。所有档位之和应该等于 $n$。如果有 $n$ 个完全相同的点，最后一档应恰好为 $n$，是检查并列处理的好测试。
