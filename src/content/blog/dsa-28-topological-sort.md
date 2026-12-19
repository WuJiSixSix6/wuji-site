---
title: 数据结构与算法 · 困难 28｜拓扑排序，哪些任务可以先做？
shortTitle: 困难 28｜拓扑排序，哪些任务可以先做？
summary: 用入度找出已经就绪的任务，判断依赖环是否存在。先排出可行的课程表，再沿有向无环图算出并行修课的最短时间。
pubDate: 2026-12-19T08:28:00+08:00
category: 数据结构与算法
tags: [困难, 拓扑排序, 图论, DAG, 动态规划, 关键路径]
---

[系列目录](/blog/dsa-00-guide/) · 28/32 · <a href="/code/dsa-28-topological-sort.py" download>下载 Python 源码</a>

做一个网站，页面需要等文案和图片都准备好才能排版，发布又得等排版完成。若图片比文案晚交两天，整套流程究竟要推迟几天？先把依赖关系写成一张图。

规定有向边 $u\to v$ 表示 $u$ 完成后才能开始 $v$。拓扑序是一个包含所有点的排列，每条边的起点都出现在终点之前。互不依赖的点可以交换位置，同一张图可能有许多合法顺序。

## 每次取走一个没有前置条件的点

一个点的**入度**是指向它的边数。开始时，只有入度为零的点可以排在第一位。取走一个点后，沿每条出边给后继入度减一。减到零的后继刚好变成新的可选项。这就是 Kahn 算法。

若还有点没处理，可选集合却空了，每个剩余点都至少有一个剩余前驱。从任意点反复回溯前驱，有限个点里一定会出现重复，由此找到一个有向环。环中每个点都在等前一个点，谁也无法率先完成。

## 模板代码 · 用最小堆维护就绪集合

顶点编号从 0 到 $n-1$，`edges` 中每项是 `(前置任务, 后续任务)`。有环时用 `None` 表示无解，空图则有合法的空序列。函数还返回邻接表供后续计算使用。

```python
from heapq import heapify, heappop, heappush


def topological(n, edges):
    graph = [[] for _ in range(n)]
    degree = [0] * n
    for u, v in edges:
        graph[u].append(v)
        degree[v] += 1
    ready = [u for u in range(n) if degree[u] == 0]
    heapify(ready)
    order = []
    while ready:
        u = heappop(ready)
        order.append(u)
        for v in graph[u]:
            degree[v] -= 1
            if degree[v] == 0:
                heappush(ready, v)
    return (order if len(order) == n else None), graph
```

每条边只用于一次入度扣减，每个点至多入堆、出堆各一次。对 $n$ 个点、$m$ 条边，时间 $O(m+n\log(n+1))$，空间 $O(n+m)$。如果能接受任意合法顺序，把最小堆换成普通队列，时间就能降到 $O(n+m)$。

## 例题一 · [LeetCode 210 · 课程表 II](https://leetcode.cn/problems/course-schedule-ii/)

**题意**　课程从 0 编号，先修关系 `[a,b]` 表示上课 $a$ 前必须先完成 $b$。输出任意合法课程顺序，无法完成时返回空数组。

**手算**　4 门课，关系 `[[2,0],[2,1],[3,1]]`，一种顺序为 `[0,1,2,3]`。

**分析**　原题把后续课程写在前面，需要先反转成模板的边 $b\to a$。起初 0、1 的入度为零，取出 0 后，2 还需要等 1。取出 1 后，2 和 3 同时就绪。模板优先取较小编号，虽然原题不要求字典序，这仍是合法解。

```python
def findOrder(numCourses, prerequisites):
    edges = [(b, a) for a, b in prerequisites]
    order, _ = topological(numCourses, edges)
    return order if order is not None else []


print(findOrder(4, [[2, 0], [2, 1], [3, 1]]))  # [0, 1, 2, 3]
print(findOrder(3, [[1, 2], [2, 1]]))          # []
```

第二个样例只能输出 0，剩余两个点互相等待，必须把不完整的顺序丢掉。时间和空间与模板相同。

## 例题二 · [LeetCode 2050 · 并行课程 III](https://leetcode.cn/problems/parallel-courses-iii/)

**题意**　课程从 1 编号，关系 `[a,b]` 表示先完成 $a$ 才能开始 $b$。每门课有自己的月数，可同时修任意多门课，依赖图无环。求修完全部课程的最少月数。

**手算**　工期 `[2,5,3,1]`，前两门都要在第 3 门之前完成，第 3 门是第 4 门的前置。最早完成时间为 `[2,5,8,9]`，答案是 9。

**分析**　这次边的方向已经正确，只需将两端编号减 1。课程 $v$ 要等最后完成的前驱结束。记完成时间为 $F(v)$，课程时长为 $w_v$，则

$$
F(v)=w_v+\max_{u\to v}F(u)
$$

没有前驱时把最大值取为 0。按拓扑序计算，处理每门课时所有前驱都已经确定。样例的关键路径是 `2 → 3 → 4`，即使第一门晚结束两个月，结果也不会变。

```python
def minimumTime(n, relations, time):
    edges = [(u - 1, v - 1) for u, v in relations]
    order, graph = topological(n, edges)
    finish = list(time)
    for u in order:
        for v in graph[u]:
            finish[v] = max(finish[v], finish[u] + time[v])
    return max(finish)


print(minimumTime(4, [[1, 3], [2, 3], [3, 4]], [2, 5, 3, 1]))  # 9
```

每条依赖链上的课程都只能依次完成，所以总时间至少为最长链的时长。每门课一就绪就开工，正好达到这个下界。拓扑排序后再用 $O(n+m)$ 时间完成转移。
