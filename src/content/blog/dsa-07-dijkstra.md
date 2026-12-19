---
title: 数据结构与算法 · 进阶 07｜Dijkstra，为什么第一次到达还不能停？
shortTitle: 进阶 07｜Dijkstra，为什么第一次到达还不能停？
summary: 一条直达路线耗时 9 分钟，绕行只要 3 分钟。用最小堆决定先扩展谁，再让乘客有 k 次免费转机的机会。
pubDate: 2026-12-19T08:07:00+08:00
category: 数据结构与算法
tags: [进阶, 图论, 最短路, 堆, Dijkstra]
---

[系列目录](/blog/dsa-00-guide/) · 07/32 · <a href="/code/dsa-07-dijkstra.py" download>下载 Python 源码</a>

从 0 出发，有一条直达 1 的路，耗时 9 分钟。另一条路先到 2，耗时 1 分钟，再花 2 分钟到 1。按边数分层的 [BFS](/blog/dsa-05-bfs/) 会先看到直达路线。如果发现 1 时就把答案写死，绕行的 3 分钟就永远没有机会了。

Dijkstra 给每个位置留一个**暂定距离**，表示目前实际找到的路线里，最短的那条有多长。发现更短的路线就更新它。这个更新动作叫松弛。

## 最小堆替我们挑出下一个位置

最小堆把最小的记录放在顶部，后面的元素只需满足父节点不大于孩子。插入或弹出时，沿一条树路径调整即可，$h$ 条记录只需 $O(\log(h+1))$ 时间。用 `(距离, 节点)` 作为记录，堆顶自然就是当前距离最小的候选。

| 弹出的记录 | 本轮新发现 | 待处理记录，按距离列出 |
| --- | --- | --- |
| `(0,0)` | 到 1 花 9，到 2 花 1 | `(1,2), (9,1)` |
| `(1,2)` | 到 1 只要 3 | `(3,1), (9,1)` |
| `(3,1)` | 无 | `(9,1)` |
| `(9,1)` | 旧记录，跳过 | 空 |

堆里可以同时有两条通往 1 的记录。保留旧记录，弹出时比对 `dist`，通常比维护每条记录在堆中的位置更容易实现。

## 模板代码 · 非负权邻接表

图用列表表示，`graph[u]` 中每项为 `(目标点, 边权)`。节点用从 0 开始的整数编号，所有边权都必须非负。

```python
from heapq import heappush, heappop
from math import inf


def dijkstra(graph, source):
    dist = [inf] * len(graph)
    dist[source] = 0
    heap = [(0, source)]
    while heap:
        d, u = heappop(heap)
        if d != dist[u]:
            continue
        for v, w in graph[u]:
            candidate = d + w
            if candidate < dist[v]:
                dist[v] = candidate
                heappush(heap, (candidate, v))
    return dist
```

为什么弹出有效记录时可以确定答案？假设还有一条到 $u$ 的更短路径。沿着它找到第一个尚未确定距离的点 $x$。它前面的点已经扩展过，所以 $x$ 的暂定距离至多等于这条路径走到 $x$ 的花费。由于剩余边非负，这个花费也小于刚弹出的 $d$，与堆先弹出最小值矛盾。

这也说明，若只求一个终点，可以在跳过旧记录后、确认 `u` 是终点时提前返回。存在负边时，上面“走到一半不会更贵”的推理就失效了。

设有 $V$ 个点、$E$ 条边。每条边至多成功松弛一次，总时间 $O(V+E\log(E+2))$，距离数组和堆合计占 $O(V+E)$ 空间。

## 例题一 · [LeetCode 743 · 网络延迟时间](https://leetcode.cn/problems/network-delay-time/)

**题意**　编号为 1 到 $n$ 的有向网络，`times` 的每项为 `(起点, 终点, 传输时间)`。从节点 $k$ 发出消息，求所有节点都收到的最早时刻，无法全部覆盖返回 −1。

**手算**　`[(1,2,9),(1,3,1),(3,2,2),(2,4,4)]` 从 1 广播，最短距离依次为 0、3、1、7，答案为 7。

**分析**　各条线路可以同时转发，完成时刻取最晚收到的节点，不能直接把各段时长相加。只沿输入方向建边。将编号减 1 后传给模板，避免数组中多一个永远不可达的 0 号节点。

```python
def networkDelayTime(times, n, k):
    graph = [[] for _ in range(n)]
    for u, v, w in times:
        graph[u - 1].append((v - 1, w))
    last = max(dijkstra(graph, k - 1))
    return -1 if last == inf else last


links = [(1, 2, 9), (1, 3, 1), (3, 2, 2), (2, 4, 4)]
print(networkDelayTime(links, 4, 1))  # 7
print(networkDelayTime(links, 5, 1))  # -1
```

建图和扫描答案额外花 $O(V+E)$ 时间，整体复杂度与模板相同。

## 例题二 · [洛谷 P4568 飞行路线](https://www.luogu.com.cn/problem/P4568)

**题意**　城市编号为 0 到 $n-1$，航线双向。由指定城市 $s$ 到 $t$，可免费乘坐至多 $k$ 段，求最低票价。

**手算**　0 到 3 的两条路线分段票价为 `[4,4]` 和 `[1,12]`。原价最短路线花 8，免掉其中一段仍要 4。若 $k=1$，第二条路线只要 1。

**分析**　复制 $k+1$ 层，第 $j$ 层表示已经免费乘坐 $j$ 次。原价走同层双向边，免费走向下一层的零权边。免费次数只能增加，不能从下一层退回来。终点各层都合法，取距离最小值。

```python
def flights(n, edges, k, s, t):
    graph = [[] for _ in range(n * (k + 1))]
    for u, v, w in edges:
        for j in range(k + 1):
            a, b = j * n + u, j * n + v
            graph[a].append((b, w))
            graph[b].append((a, w))
            if j < k:
                graph[a].append((b + n, 0))
                graph[b].append((a + n, 0))
    d = dijkstra(graph, s)
    return min(d[t::n])


trips = [(0, 1, 4), (1, 3, 4), (0, 2, 1), (2, 3, 12)]
print(flights(4, trips, 1, 0, 3))  # 1
```

新图有 $(k+1)V$ 个顶点、$(4k+2)E$ 条有向边。代入模板即可估算时间和空间。大图可以在出堆时按原始邻接表生成下一层邻居，省去整张分层图的边存储。
