---
title: 数据结构与算法 · 困难 27｜A* 搜索，怎样估计还要走多远？
shortTitle: 困难 27｜A* 搜索，怎样估计还要走多远？
summary: 给最短路算法加上一个不会高估的剩余费用。用八方向网格和滑动谜题，推导两种不同的启发函数。
pubDate: 2026-12-19T08:27:00+08:00
category: 数据结构与算法
tags: [困难, 搜索算法, A* 搜索, 启发式搜索, 最短路]
---

[系列目录](/blog/dsa-00-guide/) · 27/32 · <a href="/code/dsa-27-a-star.py" download>下载 Python 源码</a>

你在城区西边，目的地在东边。往西走一步很便宜，往东走一步略贵。[Dijkstra](/blog/dsa-07-dijkstra/) 会优先考虑已经花费较少的路线。若能估出接下来至少还要走多少路，能不能把注意力先放在可能更快到达的方向？

A* 给每条到达 $u$ 的候选路线计算一个优先级。

$$
f(u)=g(u)+h(u)
$$

$g(u)$ 是这条路线已经付出的实际代价，$h(u)$ 是从 $u$ 到终点的估计代价。优先队列每次弹出 $f$ 最小的记录。令 $h$ 恒为零，就回到了 Dijkstra 的出队顺序。

## 估计值有什么限制

设从 $u$ 到终点的真实最小代价为 $d(u,t)$。希望 $0\le h(u)\le d(u,t)$，这叫可采纳性。于是 $h(t)=0$。一种可靠的设计方法是暂时拿掉障碍，或把所有地块都按最低价收费，算一个更宽松的问题。

看一个会出错的例子。起点可以花 8 直达终点，也能先花 2 到中间站，再花 2 到终点。如果把中间站的剩余代价估成 10，优先队列会先弹出总代价 8 的终点，真正只需 4 的路线还在等候。

更强的条件是每条边都满足 $h(u)\le w(u,v)+h(v)$，称为一致性。沿一条路线前进时，$f$ 就不会下降。下文两种估计都满足这个条件。

## 模板代码 · 记录优先级和真实代价

输入为有限图，边权非负。`neighbors(u)` 产生 `(邻点, 费用)`，`estimate(u)` 估计剩余费用。队列里加上自增序号，让同优先级的状态无须互相比较。

```python
from heapq import heappop, heappush
from itertools import count
from math import inf


def astar(start, goal, neighbors, estimate):
    ticket = count()
    best = {start: 0}
    heap = [(estimate(start), next(ticket), 0, start)]
    while heap:
        _, _, g, u = heappop(heap)
        if g != best[u]:
            continue
        if u == goal:
            return g
        for v, w in neighbors(u):
            new_g = g + w
            if new_g < best.get(v, inf):
                best[v] = new_g
                heappush(heap, (new_g + estimate(v), next(ticket), new_g, v))
    return -1
```

若一个点先前已被扩展，之后又找到更短路线，模板允许它重新入队。这样即使估计满足可采纳性但不一致，也能修正旧结果。

为什么弹出目标才返回？如果还存在一条更便宜的最优路线，那条路上必有一个已经按最优前缀代价入队、尚待扩展的点。它的 $g+h$ 至多是整条最优路线的代价，理应比刚弹出的目标更早出队。这个推理用到了估计不能高估，也用到了更优前缀可以重新入队。

启发函数一致且计算耗时为常数时，每个点至多有效扩展一次。采用重复入堆的写法，最坏耗时 $O((V+E)\log(V+E+2))$，空间 $O(V+E)$。仅可采纳但不一致时可能反复扩展，不能照搬这组界限。

## 例题一 · [LeetCode 1091 · 二进制矩阵中的最短路径](https://leetcode.cn/problems/shortest-path-in-binary-matrix/)

**题意**　给定方阵，0 可通行，1 是障碍，允许沿八个方向移动。从左上走到右下，返回最短路径经过的格子数，不能到达返回 −1。

**手算**　`[[0,1],[1,0]]` 沿对角线一步就能到达，经过两个格子，答案为 2。

**分析**　每走一步，行差和列差可以同时减少 1，所以曼哈顿距离会高估。取两者的最大值，即切比雪夫距离。没有障碍时先走对角线，再沿剩余方向直走，恰好能达到该下界。有障碍时路径只会更长。每步估计最多下降 1，满足一致性。

```python
def shortestPathBinaryMatrix(grid):
    n = len(grid)
    if grid[0][0] or grid[-1][-1]:
        return -1

    def neighbors(cell):
        i, j = cell
        for x in range(max(i - 1, 0), min(n, i + 2)):
            for y in range(max(j - 1, 0), min(n, j + 2)):
                if (x, y) != cell and grid[x][y] == 0:
                    yield (x, y), 1

    def estimate(cell):
        return max(n - 1 - cell[0], n - 1 - cell[1])

    d = astar((0, 0), (n - 1, n - 1), neighbors, estimate)
    return -1 if d < 0 else d + 1


print(shortestPathBinaryMatrix([[0, 1], [1, 0]]))  # 2
print(shortestPathBinaryMatrix([[0]]))             # 1
```

最多 $n^2$ 个格子，每格至多八条出边，时间上界 $O(n^2\log(n+1))$，空间 $O(n^2)$。最后只在可达时把步数加一。

## 例题二 · [LeetCode 773 · 滑动谜题](https://leetcode.cn/problems/sliding-puzzle/)

**题意**　在两行三列的棋盘里，把 0 与共边数字交换，直到上排为 1、2、3，下排为 4、5、0。求最少交换次数，无解返回 −1。

**手算**　`[[1,2,3],[0,4,5]]` 让空格连续右移两次即可，答案是 2。

**分析**　将棋盘按行展开为元组，预存空格在每个位置能交换的下标。五块数字到各自目标位置的曼哈顿距离之和是下界，因为每次只有一块数字移动一格，估计至多减少 1。若把空格距离也算进去，样例就会错误地估成 4。

```python
def slidingPuzzle(board):
    adj = [(1, 3), (0, 2, 4), (1, 5), (0, 4), (1, 3, 5), (2, 4)]

    def neighbors(s):
        i = list(s).index(0)
        for j in adj[i]:
            a = list(s)
            a[i], a[j] = a[j], a[i]
            yield tuple(a), 1

    def estimate(s):
        return sum(abs(i // 3 - (x-1) // 3) + abs(i % 3 - (x-1) % 3)
                   for i, x in enumerate(s) if x)

    start = tuple(board[0] + board[1])
    return astar(start, (1, 2, 3, 4, 5, 0), neighbors, estimate)


print(slidingPuzzle([[1, 2, 3], [0, 4, 5]]))  # 2
print(slidingPuzzle([[1, 2, 3], [5, 4, 0]]))  # -1
```

至多 $6!=720$ 个局面，每个局面最多三个后继。令实际可达状态数为 $S$，时间上界 $O(S\log(S+1))$，空间 $O(S)$。扩大棋盘后可以比较[第 29 篇的 IDA*](/blog/dsa-29-ida-star/)。
