---
title: 数据结构与算法 · 地狱 13｜可持久化线段树，把前缀和换成前缀频次
shortTitle: 地狱 13｜主席树，怎样查区间第 k 小？
summary: 在一段历史记录中找第 k 小的数，或统计某个价格出现了几次。用路径复制保留旧版本，再让两棵树一起向下走。
pubDate: 2026-12-19T08:13:00+08:00
category: 数据结构与算法
tags: [地狱, 可持久化线段树, 主席树, 离散化, 区间第 k 小]
---

[系列目录](/blog/dsa-00-guide/) · 13/32 · <a href="/code/dsa-13-persistent-tree.py" download>下载 Python 源码</a>

商店依次卖出了标价为 `[7, 2, 5, 2, 9, 4]` 的商品。想知道最后五笔交易的中位数，取出这五个数排序就能看到 4。可如果要查询十万个不同的时间段，能否把这次排序的工作提前做好？

[前缀和](/blog/dsa-01-prefix-sums/)能告诉我们这段时间共卖出多少钱，却分不清 2 元和 9 元各出现了几次。这次把每个前缀保存成一张频次表，按**价格**划分区间。时间只用来选择版本。

## 两个版本之间相差一条路径

把不同价格排序，得到 `[2, 4, 5, 7, 9]`。用排名 0 到 4 当叶子，每个节点记录落在自己价格区间内的交易笔数。令 `roots[t]` 为前 $t$ 笔交易的树根，0 号版本代表空表。

| 版本 | 2 元 | 4 元 | 5 元 | 7 元 | 9 元 |
| --- | --- | --- | --- | --- | --- |
| 前 1 笔 | 0 | 0 | 0 | 1 | 0 |
| 前 6 笔 | 2 | 1 | 1 | 1 | 1 |
| 两行相减 | 2 | 1 | 1 | 0 | 1 |

第 6 笔交易只增加了 4 元的次数。受影响的节点只有根到 4 元叶子的那条路径。逐个新建这些节点，没走到的子树沿用旧编号，旧版本就能完整保留。这叫**路径复制**。支持访问历史版本的数据结构叫可持久化数据结构，这个应用也常叫主席树。

要查 $[l,r)$，同时取版本 $r$ 和 $l$。对应节点的计数相减，就是该时间段在这个价格区间内的频次。每个版本只增加一笔，保证这些差值非负。

## 模板代码 · 一棵空树和一组根

`nodes[p]` 存三个整数，依次为左孩子编号、右孩子编号、总次数。0 号节点的两个孩子也指向 0，任意层未出现过的子树都可以共用它。输入为整数列表，查询要求 $0\le l\le r\le n$。

```python
from bisect import bisect_left, bisect_right


class PrefixTree:
    def __init__(self, a):
        self.values = sorted(set(a))
        self.nodes = [(0, 0, 0)]
        self.roots = [0]
        for x in a:
            rank = bisect_left(self.values, x)
            root = self._insert(self.roots[-1], 0, len(self.values), rank)
            self.roots.append(root)

    def _insert(self, old, lo, hi, pos):
        left, right, size = self.nodes[old]
        if hi - lo > 1:
            mid = (lo + hi) // 2
            if pos < mid:
                left = self._insert(left, lo, mid, pos)
            else:
                right = self._insert(right, mid, hi, pos)
        self.nodes.append((left, right, size + 1))
        return len(self.nodes) - 1

    def count(self, before, after):
        return self.nodes[after][2] - self.nodes[before][2]


prices = PrefixTree([7, 2, 5, 2, 9, 4])
```

注意递归先把新的孩子编号带回来，随后追加新节点。整个过程不会改写 `nodes[old]`。设不同价格有 $m$ 种，每次新增至多 $1+\lceil\log_2 m\rceil$ 个节点。计入离散化，构建期望耗时 $O(n\log(n+1))$，非空输入占 $O(n\log(m+1))$ 空间。Python 元组和整数都有额外开销，数据大时应先估算节点数。

## 例题一 · [洛谷 P3834 可持久化线段树 2（静态区间第 k 小）](https://www.luogu.com.cn/problem/P3834)

**题意**　给定静态数组，多次查询从 1 编号的闭区间 $[l,r]$ 中第 $k$ 小的数。相同的值重复占位。

**手算**　上方的六笔交易中，原题查询 `(2,6,3)` 得到 4，查询 `(2,6,2)` 得到 2。

**分析**　两棵根分别选 `roots[l-1]` 与 `roots[r]`。排名区间 $[0,5)$ 先拆成 $[0,2)$ 和 $[2,5)$。左侧是 2 元和 4 元，两版本计数之差为 3，足够覆盖第 3 小。继续向下，2 元出现两次，目标就成了右侧第 1 个，落在 4 元。

```python
def kth(tree, l, r, k):
    if not 1 <= k <= r - l:
        return None
    a, b = tree.roots[l], tree.roots[r]
    lo, hi = 0, len(tree.values)
    while hi - lo > 1:
        mid = (lo + hi) // 2
        al, ar, _ = tree.nodes[a]
        bl, br, _ = tree.nodes[b]
        left_count = tree.count(al, bl)
        if k <= left_count:
            a, b, hi = al, bl, mid
        else:
            k -= left_count
            a, b, lo = ar, br, mid
    return tree.values[lo]


def range_kth(tree, l, r, k):
    return kth(tree, l - 1, r, k)


print(range_kth(prices, 2, 6, 3), range_kth(prices, 2, 6, 2))  # 4 2
```

每层只比较一次计数，单次查询 $O(\log(m+1))$，额外空间 $O(1)$。大规模建树时可以用三个紧凑整数数组代替 Python 元组，降低节点开销。

## 例题二 · [LeetCode 2080 · 区间内查询数字的频率](https://leetcode.cn/problems/range-frequency-queries/)

**题意**　实现 `RangeFreqQuery`，返回数组闭区间 `[left, right]` 内指定值出现的次数，位置从 0 开始。

**手算**　`[7,2,5,2,9,4]` 在下标 1 到 5 中有两个 2，查询 7 则是 0。

**分析**　这次目标就是某一片叶子。首先检查目标是否出现在离散化表里，避免把缺失值的插入点误当成真实排名。随后对两棵树走相同的路径，最后相减。前一题的下标从 1 开始，这里要改用版本 `left` 和 `right + 1`。

```python
class RangeFreqQuery:
    def __init__(self, arr):
        self.tree = PrefixTree(arr)

    def query(self, left, right, value):
        t = self.tree
        lo, hi = 0, len(t.values)
        pos = bisect_left(t.values, value)
        if pos == hi or t.values[pos] != value:
            return 0
        a, b = t.roots[left], t.roots[right + 1]
        while hi - lo > 1:
            mid = (lo + hi) // 2
            side = int(pos >= mid)
            a, b = t.nodes[a][side], t.nodes[b][side]
            if side:
                lo = mid
            else:
                hi = mid
        return t.count(a, b)


q = RangeFreqQuery([7, 2, 5, 2, 9, 4])
print(q.query(1, 5, 2), q.query(1, 5, 7))  # 2 0
```

单次耗时 $O(\log(m+1))$，额外空间 $O(1)$。若所有查询都只问单个值，更节省内存的办法是为每个值存一条有序位置表，用两次二分求落在闭区间内的个数。
