---
title: 数据结构与算法 · 地狱 15｜点分治，每条路径怎样只数一次？
shortTitle: 地狱 15｜点分治，每条路径怎样只数一次？
summary: 选一个重心，把经过它的路径拆成两段。用先查询后合并的顺序，分别判断定长路径是否存在，以及满足长度要求的最少边数。
pubDate: 2026-12-19T08:15:00+08:00
category: 数据结构与算法
tags: [地狱, 点分治, 树, 分治, 哈希表]
---

[系列目录](/blog/dsa-00-guide/) · 15/32 · <a href="/code/dsa-15-centroid-decomposition.py" download>下载 Python 源码</a>

[最近公共祖先](/blog/dsa-11-lca/)能很快算出指定两点的距离。现在把问题倒过来。给你一个距离 $K$，树上有多少对点恰好相距这么远？即使一次距离查询只花常数时间，十万个点也有将近五十亿对候选。

先在树上随便选一个点 $c$，把它暂时拿掉。原树断成若干块。若两端分属不同块，它们之间的唯一路径一定经过 $c$，于是

$$
\operatorname{dist}(u,v)=\operatorname{dist}(u,c)+\operatorname{dist}(c,v)
$$

这就把找路径变成了找两个数，使它们的和等于 $K$。难处在于，同一块内部的两个点不能照这个式子配对。

## 选一个能把树切小的点

对大小为 $s$ 的连通块，若删除一个点后，最大的剩余部分不超过 $s/2$，这个点就是树的重心。为什么一定能找到？从任意点出发，若有一侧超过一半，就走向那一侧。刚刚离开的方向此后只占不到一半，下一步不可能原路返回。树中没有环，最终会停在满足条件的位置。

实际计算时可以先随意定根。删除 $u$ 后，每个孩子的子树大小已经知道，父亲一侧还剩 $s-\operatorname{size}[u]$。检查这些大小的最大值即可。**重心按点数选取**，即使边带权，分治的规模仍由点数决定。

选好重心后，本轮只统计经过重心的路径。其他路径完整留在某个子块内，交给下一轮。任意一对不同的端点，第一次被分开或第一次有一端成为重心时，恰好被处理一次。

## 模板代码 · 逐个重心交出分组距离

输入为非空无向树，`graph[u]` 的每项是 `(邻点, 非负整数边权)`。每轮产生重心和若干组列表，列表项 `(d, h)` 表示到重心的距离及边数。重心本身由使用模板的人单独加入。

```python
def centroid_groups(graph):
    removed = [False] * len(graph)
    pending = [0]
    while pending:
        start = pending.pop()
        parent = {start: -1}
        order = [start]
        for u in order:
            for v, _ in graph[u]:
                if not removed[v] and v != parent[u]:
                    parent[v] = u
                    order.append(v)

        size = {}
        s = len(order)
        for u in reversed(order):
            size[u] = 1
            largest = 0
            for v, _ in graph[u]:
                if removed[v] or v == parent[u]:
                    continue
                size[u] += size[v]
                largest = max(largest, size[v])
            largest = max(largest, s - size[u])
            if 2 * largest <= s:
                center = u

        removed[center] = True
        groups = []
        for v, weight in graph[center]:
            if removed[v]:
                continue
            pending.append(v)
            group = []
            stack = [(v, center, weight, 1)]
            while stack:
                u, prev, d, hops = stack.pop()
                group.append((d, hops))
                for x, w in graph[u]:
                    if not removed[x] and x != prev:
                        stack.append((x, u, d + w, hops + 1))
            groups.append(group)
        yield center, groups


graph = [[] for _ in range(6)]
for u, v, w in [(0, 1, 2), (0, 2, 1), (0, 3, 3),
                (1, 4, 2), (2, 5, 1)]:
    graph[u].append((v, w))
    graph[v].append((u, w))
```

`order` 按父亲在前的顺序增长，倒过来就能先算孩子。`removed` 让之后的遍历无法越过已经处理的重心。`pending` 中每个入口都属于不同的剩余连通块，因此不会重复建树。

每次切分后，子块至多为原来的一半，分治深度 $O(\log(n+1))$。同一层的块互不重叠，扫过的邻接表长度合计 $O(n)$。逐轮消费这些分组，期望总耗时 $O(n\log(n+1))$，峰值额外空间 $O(n)$。

## 例题一 · [洛谷 P3806 点分治](https://www.luogu.com.cn/problem/P3806)

**题意**　给一棵正权树，多次询问是否存在距离恰好为 $k$ 的点对。每次输出 `AYE` 或 `NAY`。读入时将从 1 开始的节点编号减 1，即可使用上面的树模板。

**手算**　对上方的树询问 4、6、10，依次得到 `AYE`、`AYE`、`NAY`。

**分析**　第一轮重心是 0。先把距离 0 放入集合，允许路径以重心为端点。每组先查补数，查完才把整组距离加入集合。以 $k=4$ 为例，

| 本组节点 | 距离 | 旧集合中能配对的节点 |
| --- | --- | --- |
| 1、4 | 2、4 | 4 找到重心 0 |
| 2、5 | 1、2 | 5 找到节点 1 |
| 3 | 3 | 3 找到节点 2 |

节点 1、4 在同一分支，到重心的距离之和为 6，真实距离却只有 2。若边查边登记，就会接受一条虚假的路径。长度 6 的真实证据来自节点 4 和 5。

```python
def has_paths(graph, queries):
    pending = set(queries)
    for _, groups in centroid_groups(graph):
        seen = {0}
        for group in groups:
            distances = {d for d, _ in group}
            found = {k for k in pending
                     if any(k - d in seen for d in distances)}
            pending -= found
            seen.update(distances)
        if not pending:
            break
    return ["NAY" if k in pending else "AYE" for k in queries]


print(has_paths(graph, [4, 6, 10]))  # ['AYE', 'AYE', 'NAY']
```

原题询问不超过 100 个，每个重心的距离分组可以供所有询问复用。$q$ 个询问的期望时间上界为 $O(qn\log(n+1))$，额外空间 $O(n+q)$。

## 例题二 · [洛谷 P4149 Race](https://www.luogu.com.cn/problem/P4149)

**题意**　仍要求不同端点之间的距离恰好为 $K$，这次返回满足条件的最少边数。不存在这样的路径就返回 −1。

**手算**　$K=4$ 时，`1 → 0 → 2 → 5` 需要三条边，`0 → 1 → 4` 和 `2 → 0 → 3` 都只需两条，答案为 2。

**分析**　之前的组里可能有多个点离重心一样远。对下一组中的某个点，所有能补齐距离的候选都满足同一个等式，因此其中边数最少的候选永远不吃亏。把第一题的距离集合改为“距离 → 最少边数”的字典，其余分组顺序保持不变。

```python
def fewest_edges(graph, k):
    ans = len(graph)
    for _, groups in centroid_groups(graph):
        best = {0: 0}
        for group in groups:
            for d, hops in group:
                if k - d in best:
                    ans = min(ans, hops + best[k - d])
            for d, hops in group:
                best[d] = min(best.get(d, hops), hops)
    return -1 if ans == len(graph) else ans


print(fewest_edges(graph, 4))   # 2
print(fewest_edges(graph, 10))  # -1
```

树上简单路径最多有 $n-1$ 条边，用 $n$ 表示尚未找到答案就足够了。这道题只有一个目标距离，每个分组只需扫两次，期望时间为 $O(n\log(n+1))$，额外空间为 $O(n)$。回看[前缀和的最后一道题](/blog/dsa-01-prefix-sums/)，同样是查一个补数，求个数时存频次，求最优解时只留下最有用的那一项。
