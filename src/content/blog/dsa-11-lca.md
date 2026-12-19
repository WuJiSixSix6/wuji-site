---
title: 数据结构与算法 · 困难 11｜最近公共祖先，两点之间怎么跳？
shortTitle: 困难 11｜最近公共祖先，两点之间怎么跳？
summary: 把向上走的步数拆成二进制，预存每个点向上跳 1、2、4 步的落点。用同一张表查最近公共祖先和第 k 个祖先。
pubDate: 2026-12-19T08:11:00+08:00
category: 数据结构与算法
tags: [困难, 树, 倍增, LCA]
---

[系列目录](/blog/dsa-00-guide/) · 11/32 · <a href="/code/dsa-11-lca.py" download>下载 Python 源码</a>

从文件 `/work/blog/a.md` 切换到 `/work/code/b.py`，沿目录树要先往上走到 `/work`，再一路向下。这条路径的转折点，就是两个节点的最近公共祖先（LCA）。

树上两点间只有一条简单路径。任选一个点作根，把它到每个点的边数叫作深度。两个点若深度不同，先让较深的一方上移到同一层，再同时往上走，第一次相遇的点就是答案。问题在于，一棵长成链的树会让一次查询走完几乎所有节点。

## 把一次长跳拆成两次短跳

令 $up[j][v]$ 表示从 $v$ 向上走 $2^j$ 条边的落点。根的父亲规定为根自己。先用遍历确定所有直接父亲，再按层填表。

$$
up[j][v]=up[j-1][up[j-1][v]]
$$

祖先链为 `6 → 5 → 4 → 3 → 2 → 1 → 0` 时，从 6 往上 5 步，可以先跳 1 步到 5，再跳 4 步到 1，因为 $5=(101)_2$。一般的步数也只需按二进制里为 1 的位逐次跳跃。

对齐深度后，若两个点不同，就从最大步长往下试。**只有当两边跳完仍不相同，才真的跳。** 等深节点一旦上升到公共祖先或更高处，落点必然相同。保留不同的落点，恰好能停在公共祖先下面一层。

## 模板代码 · 迭代建树和倍增表

输入是连通、无环的无向树，非空且编号从 0 开始。`jump(v, steps)` 要求步数非负，超过深度时停在根。用栈建树，避免深链耗尽 Python 递归栈。

```python
class Ancestors:
    def __init__(self, graph, root=0):
        n = len(graph)
        parent = [root] * n
        self.depth = [0] * n
        stack = [root]
        while stack:
            u = stack.pop()
            for v in graph[u]:
                if v == parent[u]:
                    continue
                parent[v] = u
                self.depth[v] = self.depth[u] + 1
                stack.append(v)

        self.up = [parent]
        for _ in range(1, n.bit_length()):
            prev = self.up[-1]
            self.up.append([prev[prev[v]] for v in range(n)])

    def jump(self, v, steps):
        steps = min(steps, self.depth[v])
        for j, row in enumerate(self.up):
            if steps & (1 << j):
                v = row[v]
        return v

    def lca(self, a, b):
        if self.depth[a] < self.depth[b]:
            a, b = b, a
        a = self.jump(a, self.depth[a] - self.depth[b])
        if a == b:
            return a
        for row in reversed(self.up):
            if row[a] != row[b]:
                a, b = row[a], row[b]
        return self.up[0][a]
```

表有 $O(\log(n+1))$ 行，每行 $n$ 个落点，预处理时间和空间均为 $O(n\log(n+1))$。一次跳跃或 LCA 查询只扫描这些行，耗时 $O(\log(n+1))$。

## 例题一 · [洛谷 P3379 最近公共祖先（LCA）](https://www.luogu.com.cn/problem/P3379)

**题意**　给定一棵编号从 1 开始的树、指定根和多组点对，为每一对输出离它们最近的公共祖先编号。

**手算**　根为 1，边为 `[(1,2),(1,3),(2,4),(2,5),(3,6),(6,7)]`。4 与 7 的答案是 1，4 与 5 的答案是 2。

**分析**　先把 7 提到 6。4 和 6 各跳两步都到 1，跳得太远。各跳一步到 2 和 3，落点不同，可以保留。此时共同的父亲就是 1。若一开始就查同一个点，答案便是自己。代码对建图、询问和输出统一转换编号。

```python
def lca_queries(n, root, edges, queries):
    graph = [[] for _ in range(n)]
    for a, b in edges:
        graph[a - 1].append(b - 1)
        graph[b - 1].append(a - 1)
    tree = Ancestors(graph, root - 1)
    return [tree.lca(a - 1, b - 1) + 1 for a, b in queries]


edges = [(1, 2), (1, 3), (2, 4), (2, 5), (3, 6), (6, 7)]
print(lca_queries(7, 1, edges, [(4, 7), (4, 5), (2, 2)]))  # [1, 2, 2]
```

预处理后每组查询用 $O(\log(n+1))$ 时间。原题规模可达 50 万个点，大规模提交时要特别留意 Python 对象和邻接表占用。

## 例题二 · [LeetCode 1483 · 树节点的第 K 个祖先](https://leetcode.cn/problems/kth-ancestor-of-a-tree-node/)

**题意**　根为 0，`parent[0] = -1`。实现 `TreeAncestor`，查询节点向上走 $k$ 条边到达的祖先，不存在返回 −1。

**手算**　父数组为 `[-1,0,0,1,1,2,5]`，从 6 走两步到 2，走四步就越过了根，答案为 −1。

**分析**　模板为了让倍增表永远能访问，规定根的父亲仍是根，并且把超长跳跃截到根。这是实现细节，不能拿来判定题目里的祖先是否存在。先比较深度，再调用 `jump`。

```python
class TreeAncestor:
    def __init__(self, n, parent):
        children = [[] for _ in range(n)]
        for v in range(1, n):
            children[parent[v]].append(v)
        self.tree = Ancestors(children)

    def getKthAncestor(self, node, k):
        if k > self.tree.depth[node]:
            return -1
        return self.tree.jump(node, k)


tree = TreeAncestor(7, [-1, 0, 0, 1, 1, 2, 5])
print(tree.getKthAncestor(6, 2), tree.getKthAncestor(6, 4))  # 2 -1
```

初始化时间与空间为 $O(n\log(n+1))$，查询 $O(\log(n+1))$。特别要区分 $k$ 等于深度和大于深度两种情况，前者应返回根。
