---
title: 数据结构与算法 · 基础 19｜深度优先搜索，一片陆地有多大？
shortTitle: 基础 19｜深度优先搜索，一片陆地有多大？
summary: 用栈沿着相邻格子走到底，拆解 DFS 的访问标记。先寻找最大岛屿，再从边界出发找无法离开的飞地。
pubDate: 2026-12-19T08:19:00+08:00
category: 数据结构与算法
tags: [基础, 搜索算法, DFS, 深度优先搜索, 洪水填充]
---

[系列目录](/blog/dsa-00-guide/) · 19/32 · <a href="/code/dsa-19-dfs.py" download>下载 Python 源码</a>

给一张只有陆地和水的地图。判断脚下这块陆地有多大，你可以沿着一条路一直试，遇到死胡同就退到还有岔路的地方。只要每条没试过的路都有人记着，最终就能走遍这块陆地。

深度优先搜索（DFS）把这些待探索的位置放到栈里，优先取出最近加入的一个。用函数递归也能做到这点，长走廊却可能让调用层数和格子总数一样大。这里直接用列表当栈。

## 为什么需要访问标记

把每个陆地格看成一个点，上下左右相邻的两格之间有一条双向边。走出一步后，原来的格子仍是合法邻居。若不做标记，即使只有相连的两格，也可能在它们之间来回走。

考虑 `["110", "010", "011"]`，1 表示陆地。按下、上、右、左的顺序检查邻居，从左上角开始。

| 取出的格子 | 新放入栈的格子 | 已取出总数 |
| --- | --- | --- |
| `(0,0)` | `(0,1)` | 1 |
| `(0,1)` | `(1,1)` | 2 |
| `(1,1)` | `(2,1)` | 3 |
| `(2,1)` | `(2,2)` | 4 |
| `(2,2)` | 无 | 5 |

格子一进栈就标为见过。若两条路汇合，同一个交点也只会进栈一次。搜索结束后，假设还有可达格子没被访问，沿一条通往它的路径找到第一个漏掉的格子。它的前一个格子在出栈时一定会发现它，矛盾。

## 模板代码 · 从一个种子填满连通块

`flood` 返回本轮新访问的格子数。多次调用共享同一个 `seen` 集合。地图为矩形，允许空地图。两个格子只在共边时相邻。

```python
def flood(grid, start, target, seen):
    rows = len(grid)
    cols = len(grid[0]) if rows else 0

    def fresh(i, j):
        return (0 <= i < rows and 0 <= j < cols
                and grid[i][j] == target and (i, j) not in seen)

    if not fresh(*start):
        return 0
    stack = [start]
    seen.add(start)
    area = 0
    while stack:
        i, j = stack.pop()
        area += 1
        for x, y in [(i+1, j), (i-1, j), (i, j+1), (i, j-1)]:
            if fresh(x, y):
                seen.add((x, y))
                stack.append((x, y))
    return area
```

一个含 $s$ 个格子的连通块只需检查至多 $4s$ 个邻居，集合操作按平均常数时间计，耗时 $O(s)$。若要求到某格的最少步数，DFS 第一次找到的路线可能绕了远路，需要改用[按层推进的 BFS](/blog/dsa-05-bfs/)。

## 例题一 · [LeetCode 695 · 岛屿的最大面积](https://leetcode.cn/problems/max-area-of-island/)

**题意**　整数矩阵中 1 为陆地，0 为水。上下左右连通的陆地构成岛屿，求最大岛屿面积，没有陆地时返回 0。

**手算**　`[[1,1,0,0,1],[1,1,0,0,1],[0,0,1,0,0]]` 返回 4。

**分析**　动画中从左上角出发，先把 `(1,0)` 压栈，再压入 `(0,1)`。后者先出栈，发现 `(1,1)`。等到从 `(1,1)` 往左看，`(1,0)` 还在栈里，但已被标记，无需重复加入。左上角共四格，右侧一列有两格，最后一行的孤立格和 `(1,1)` 仅在角上接触。遍历地图，每次对未访问陆地做洪水填充，只保留最大返回值。原题是整数矩阵，传给模板的目标值也是整数 1。

```python
def maxAreaOfIsland(grid):
    seen = set()
    largest = 0
    for i, row in enumerate(grid):
        for j in range(len(row)):
            largest = max(largest, flood(grid, (i, j), 1, seen))
    return largest


print(maxAreaOfIsland([[1, 1, 0, 0, 1], [1, 1, 0, 0, 1],
                       [0, 0, 1, 0, 0]]))  # 4
```

虽然双重循环里调用了搜索，所有调用合计最多取出 $RC$ 个格子。期望时间和最坏额外空间都是 $O(RC)$。

## 例题二 · [LeetCode 1020 · 飞地的数量](https://leetcode.cn/problems/number-of-enclaves/)

**题意**　从陆地格可以向四邻的陆地格移动，或从边缘走出地图。求无法走出地图的陆地格数量。

**手算**　`[[0,0,0,1,0],[0,1,0,1,0],[0,1,1,0,0],[0,0,0,0,0]]` 中有 3 格飞地。右上角两格与边界相连，左侧三格只与它们对角相邻。

**分析**　与其从每格单独找出口，可以从边界上的所有 1 反向搜索。把所有能逃出的陆地格放到同一个集合里，最后从陆地总数减去集合大小。题目统计的是格子数量，不能只数剩余连通块。

```python
def numEnclaves(grid):
    rows, cols = len(grid), len(grid[0])
    escaped = set()
    for i in range(rows):
        for j in (0, cols - 1):
            flood(grid, (i, j), 1, escaped)
    for j in range(cols):
        for i in (0, rows - 1):
            flood(grid, (i, j), 1, escaped)
    return sum(map(sum, grid)) - len(escaped)


print(numEnclaves([[0, 0, 0, 1, 0], [0, 1, 0, 1, 0],
                   [0, 1, 1, 0, 0], [0, 0, 0, 0, 0]]))  # 3
print(numEnclaves([[1, 1, 1]]))                         # 0
```

四角会被重复检查，`seen` 保证每格只扣一次。期望时间和最坏额外空间为 $O(RC)$。这里的标记一经写入就保留，到[回溯搜索](/blog/dsa-24-backtracking/)中，退出分支时还要还原标记。
