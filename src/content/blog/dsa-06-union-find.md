---
title: 数据结构与算法 · 进阶 06｜并查集，修哪条路会形成环？
shortTitle: 进阶 06｜并查集，修哪条路会形成环？
summary: 怎样知道两个村庄是否早已连通？从一次多余的施工开始，推导按大小合并、路径压缩和 Kruskal 最小生成树。
pubDate: 2026-12-19T08:06:00+08:00
category: 数据结构与算法
tags: [进阶, 并查集, 图论, 最小生成树, 贪心]
---

[系列目录](/blog/dsa-00-guide/) · 06/32 · <a href="/code/dsa-06-union-find.py" download>下载 Python 源码</a>

第一天修通 0 到 1，第二天修通 2 到 3，第三天把 1 和 2 接起来。现在还想修一条 0 到 3 的路。如果目标仅仅是让大家可以互访，这笔钱能不能省下？

从 0 做一次图搜索当然能回答。可每修一条路都重新搜索，之前刚确认的连通关系就浪费了。并查集（DSU）保留这些关系，代价是它只能告诉我们哪些村庄属于同一组。具体走哪条路，还得看原图。

## 让每组自己选一位代表

一开始每个村庄都单独成组，父指针指向自己。顺着父指针走到一个指向自己的节点，便找到了这组的根。两个节点根相同，代表它们已连通。

合并时只连接两棵树的根。若直接修改一个普通节点的父指针，它原来的兄弟和祖先可能留在另一棵树里，一次合并反倒拆散了旧组。

| 操作 | 父指针数组 | 组数 |
| --- | --- | --- |
| 初始 | `[0, 1, 2, 3]` | 4 |
| 合并 0、1 | `[0, 0, 2, 3]` | 3 |
| 合并 2、3 | `[0, 0, 2, 2]` | 2 |
| 合并 1、2 | `[0, 0, 0, 2]` | 1 |
| 查询 3 的根 | `[0, 0, 0, 0]` | 1 |

最后一行把 `3 → 2 → 0` 缩短成 `3 → 0`。改动后代表没有变，下次查询少走一步。

## 模板代码 · 合并时返回组数是否减少

```python
class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n
        self.count = n

    def find(self, x):
        while x != self.parent[x]:
            self.parent[x] = self.parent[self.parent[x]]
            x = self.parent[x]
        return x

    def union(self, a, b):
        a, b = self.find(a), self.find(b)
        if a == b:
            return False
        if self.size[a] < self.size[b]:
            a, b = b, a
        self.parent[b] = a
        self.size[a] += self.size[b]
        self.count -= 1
        return True
```

`find` 每次把当前节点挂到祖父下面，再往上走两层，这种压缩方式叫路径减半。`size` 只有在根上才有效，问 $x$ 所在组的大小，要读 `size[find(x)]`。

即使不压缩路径，每次把小树挂到大树之下，深度增加的节点所在组也至少翻倍，所以深度至多为 $\lfloor\log_2 n\rfloor$。再配合路径减半，一系列查询和合并的均摊代价为 $O(\alpha(n))$。这里 $\alpha$ 是增长极慢的反阿克曼函数。初始化和存储都需要 $O(n)$。

## 例题一 · [LeetCode 684 · 冗余连接](https://leetcode.cn/problems/redundant-connection/)

**题意**　编号从 1 开始的树多加了一条无向边。删除一条边使图重新成为树，若有多个答案，返回输入中最后出现的那条可删边。

**手算**　`[[1,2],[3,4],[2,3],[1,4],[4,5]]` 应返回 `[1,4]`。虽然最后输入的是 `[4,5]`，删掉它会孤立节点 5。

**分析**　多加一条边后恰好有一个环，合法答案就是环上的边。按输入顺序合并，环中最后读到的那条边会发现两端早已连通。于是第一次合并失败，正好找到了原题要求的最后一条可删边。这个结论依赖原图只有一个环。

```python
def findRedundantConnection(edges):
    dsu = DSU(len(edges) + 1)
    for u, v in edges:
        if not dsu.union(u, v):
            return [u, v]


print(findRedundantConnection([[1, 2], [3, 4], [2, 3], [1, 4], [4, 5]]))
# [1, 4]
```

数组多留一个位置，0 号不用。时间 $O(n\alpha(n))$，额外空间 $O(n)$。

## 例题二 · [洛谷 P3366 最小生成树](https://www.luogu.com.cn/problem/P3366)

**题意**　给出 $n$ 个点和若干条无向边 `(u,v,w)`，点号从 1 开始。输出最小生成树的总权值，图不连通时按题意输出 `orz`。

**手算**　4 个点，边为 `[(1,2,4),(2,3,1),(1,3,2),(3,4,3)]`，取权值为 1、2、3 的三条边，答案是 6。

**分析**　Kruskal 按边权从小到大处理，只选能合并两个连通块的边。设已选边能扩展成某棵最优树。若下一条跨块边 $e$ 不在这棵树上，加进去会形成环。环中必有另一条边 $f$ 跨出 $e$ 一端所在的当前块。它没有被选过，也不会比 $e$ 便宜，否则之前就应完成合并。删 $f$ 留 $e$，费用不会增加，原先选过的边也都还在。

```python
def mst(n, edges):
    dsu = DSU(n)
    total = 0
    for u, v, w in sorted(edges, key=lambda e: e[2]):
        if dsu.union(u - 1, v - 1):
            total += w
    return total if dsu.count == 1 else "orz"


roads = [(1, 2, 4), (2, 3, 1), (1, 3, 2), (3, 4, 3)]
print(mst(4, roads))  # 6
print(mst(5, roads))  # orz
```

共 $m$ 条边，时间 $O(n+m\log(m+1)+m\alpha(n))$，空间 $O(n+m)$。若道路还会被拆除，见[第 14 篇](/blog/dsa-14-rollback-dsu/)。
