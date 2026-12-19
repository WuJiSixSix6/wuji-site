---
title: 数据结构与算法 · 进阶 05｜广度优先搜索，谁先走到下一层？
shortTitle: 进阶 05｜广度优先搜索，谁先走到下一层？
summary: 从所有 0 同时出发，计算每格到最近零点的距离。再允许消除 k 个障碍，看看访问标记为什么也要多记一维。
pubDate: 2026-12-19T08:05:00+08:00
category: 数据结构与算法
tags: [进阶, 图论, BFS, 队列, 状态搜索]
---

[系列目录](/blog/dsa-00-guide/) · 05/32 · <a href="/code/dsa-05-bfs.py" download>下载 Python 源码</a>

在一张方格地图上，你能向上下左右各走一格，每步耗时相同。求最少步数，直觉上可以先试一条路，走不通再退回来。可即使第一条路真的走通了，怎么知道隔壁没有更短的路？

广度优先搜索（BFS）按距离安排探索顺序。先列出零步就能到的所有位置，再列出一步能到的位置，接着处理两步的。把每一层新发现的位置放在队尾，始终从队首取出下一个位置，就能自然形成这个顺序。

## 第一次入队就能确定距离

队首若离起点有 $d$ 步，队里只可能有距离为 $d$ 和 $d+1$ 的状态，较近的排在前面。处理队首只会向尾部追加 $d+1$。直到所有距离为 $d$ 的状态都被取出，才会开始扩展下一层。

如果新发现的状态存在一条更短的路，那条路的倒数第二个状态一定早已出队，应该更早就发现它。这个矛盾说明可以**入队时就标记**。等到出队才标，会让同一层的多个前驱反复把它塞进队列。

## 模板代码 · 起点和相邻状态分开写

```python
from collections import deque


def bfs(starts, neighbors):
    dist = {}
    queue = deque()
    for s in starts:
        if s not in dist:
            dist[s] = 0
            queue.append(s)
    while queue:
        u = queue.popleft()
        for v in neighbors(u):
            if v not in dist:
                dist[v] = dist[u] + 1
                queue.append(v)
    return dist


def adjacent(grid, i, j):
    for di, dj in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
        x, y = i + di, j + dj
        if 0 <= x < len(grid) and 0 <= y < len(grid[0]):
            yield x, y
```

`neighbors(u)` 只负责生成一步能到的状态。用元组当字典键，没出现在 `dist` 中表示不可达。`deque.popleft()` 从队首取出元素，不需要把余下的元素逐个前移。

若有 $V$ 个状态、$E$ 条转移，且按邻接表枚举，单个起点或至多 $V$ 个起点时，期望时间为 $O(V+E)$，额外空间 $O(V)$。下文两题都用非空整数矩阵，但数字在两题中有不同的含义。

## 例题一 · [LeetCode 542 · 01 矩阵](https://leetcode.cn/problems/01-matrix/description/)

**题意**　给定至少含一个 0 的二进制矩阵，只能上下左右移动，返回每格到最近 0 的最少步数。

**手算**　`[[0,1,1],[1,1,0]]` 得 `[[0,1,1],[1,1,0]]`。若右下角改成 1，仅剩左上角是 0，答案变成 `[[0,1,2],[1,2,3]]`。

**分析**　从每个 1 独立出发会重复走过很多格子。把所有 0 放进第 0 层，每格第一次到达时就是最近距离。这里的 1 可通行，不能像迷宫墙壁那样跳过。

```python
def updateMatrix(mat):
    starts = []
    for i, row in enumerate(mat):
        for j, x in enumerate(row):
            if x == 0:
                starts.append((i, j))
    d = bfs(starts, lambda pos: adjacent(mat, *pos))
    return [[d[i, j] for j in range(len(row))]
            for i, row in enumerate(mat)]


print(updateMatrix([[0, 1, 1], [1, 1, 1]]))  # [[0, 1, 2], [1, 2, 3]]
```

对 $R$ 行 $C$ 列的矩阵，每格至多检查四个邻居，期望时间和空间都是 $O(RC)$。

## 例题二 · [LeetCode 1293 · 网格中的最短路径](https://leetcode.cn/problems/shortest-path-in-a-grid-with-obstacles-elimination/)

**题意**　从左上角走到右下角，0 是空地，1 是障碍。最多消除 $k$ 个障碍，每次上下左右移动一格。求最少步数，无法到达返回 −1。

**手算**　`[[0,1,0,1,0],[0,0,0,1,0]]` 且 $k=1$ 时，沿第二行向右即可，答案为 5。

**分析**　到 `(1,2)` 可以先穿过第一行的障碍再下去，也可以先下再右移，两条路线都走 3 步。前者已经用完机会，后者还能穿过第 3 列。若只按坐标判重，答案会依赖邻居的枚举顺序。因此把已用次数也放进状态。

```python
def shortestPath(grid, k):
    rows, cols = len(grid), len(grid[0])
    straight = rows + cols - 2
    if k >= straight:
        return straight

    def neighbors(state):
        i, j, used = state
        for x, y in adjacent(grid, i, j):
            cost = used + grid[x][y]
            if cost <= k:
                yield x, y, cost

    d = bfs([(0, 0, 0)], neighbors)
    arrivals = []
    for state, steps in d.items():
        i, j, used = state
        if i == rows - 1 and j == cols - 1:
            arrivals.append(steps)
    return min(arrivals) if arrivals else -1


print(shortestPath([[0, 1, 0, 1, 0], [0, 0, 0, 1, 0]], 1))  # 5
print(shortestPath([[0, 1, 1, 0]], 1))                        # -1
```

每格最多有 $k+1$ 种状态，期望时间和空间为 $O(RC(k+1))$。当消除次数足够覆盖一条只向右、向下的路径时，曼哈顿距离就是答案。若边权不同，再看[第 7 篇](/blog/dsa-07-dijkstra/)。
