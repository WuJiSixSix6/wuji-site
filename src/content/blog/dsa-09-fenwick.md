---
title: 数据结构与算法 · 困难 09｜树状数组，改一笔账要更新几格？
shortTitle: 困难 09｜树状数组，改一笔账要更新几格？
summary: 把一长串前缀拆成长度为二的幂的片段。先处理账本的单点更正，再把树状数组的下标换成排名，统计逆序对。
pubDate: 2026-12-19T08:09:00+08:00
category: 数据结构与算法
tags: [困难, 树状数组, 前缀和, 离散化, 逆序对]
---

[系列目录](/blog/dsa-00-guide/) · 09/32 · <a href="/code/dsa-09-fenwick.py" download>下载 Python 源码</a>

[第 1 篇](/blog/dsa-01-prefix-sums/)里的店主打来电话，说第一天少记了 8 元。若保存每一天的前缀和，这一笔更正会让整张表作废。换回原数组，更正只要改一格，可月底对账又得从头加。

树状数组（Fenwick Tree）选择在两个极端之间保存一组区间和。它仍只用一条数组，但同一笔账会被几个大小不同的区间覆盖。关键在于，如何快速找到这些区间？

## 看下标最低的那一位 1

暂时把账目从 1 开始编号。令 $\operatorname{lowbit}(i)=i\ \&\ (-i)$，它取出二进制中最低位的 1 所代表的数值。例如 $12=(1100)_2$，最低的 1 对应 4。用补码理解，取反加一时，最低的 1 以下仍全是 0，这一位保留，更高位全部翻转，所以按位与只留下这一位。

让 `tree[i]` 保存以 $i$ 结尾、长度为 `lowbit(i)` 的区间和。

| $i$ | 二进制 | 长度 | 覆盖账目，含两端 |
| --- | --- | --- | --- |
| 4 | 0100 | 4 | 1 到 4 |
| 5 | 0101 | 1 | 5 |
| 6 | 0110 | 2 | 5 到 6 |
| 7 | 0111 | 1 | 7 |
| 8 | 1000 | 8 | 1 到 8 |

**求前 7 项和**，先读 7，再读 6，再读 4。每次减去当前块长，下一块正好贴住上一块左边。区间互不重叠，最后到达 0。

**第 5 项加 8**，需要修改 5、6、8。每次加上当前块长，最低位的 1 产生进位，新的块长至少翻倍。中途跳过的右端点，低位只能形成更短的块，覆盖不到当前块的末项。由此逐层找到包含它的全部块。

## 模板代码 · 对外使用从零开始的下标

`add(i, delta)` 改原数组的第 `i` 号元素，`prefix(r)` 求前 `r` 个元素，`query(l, r)` 查询 $[l,r)$。只有单点更新需要把下标加一，前缀长度可以直接使用。

```python
class Fenwick:
    def __init__(self, n):
        self.tree = [0] * (n + 1)

    def add(self, i, delta):
        if not 0 <= i < len(self.tree) - 1:
            raise IndexError(i)
        i += 1
        while i < len(self.tree):
            self.tree[i] += delta
            i += i & -i

    def prefix(self, r):
        total = 0
        while r > 0:
            total += self.tree[r]
            r -= r & -r
        return total

    def query(self, l, r):
        return self.prefix(r) - self.prefix(l)
```

模板假定 $0\le i<n$ 且 $0\le l\le r\le n$。内部下标 0 只作终点，因为 `lowbit(0)` 等于 0，从这里更新会原地循环。查询每次消去一个 1，更新每次至少把最低的 1 左移一位，单次耗时 $O(\log(n+1))$，存储为 $O(n)$。

## 例题一 · [LeetCode 307 · 区域和检索 - 数组可修改](https://leetcode.cn/problems/range-sum-query-mutable/)

**题意**　设计 `NumArray`，既支持 `update(index, val)` 单点赋值，又能返回闭区间 `[left, right]` 的元素和。

**手算**　初始 `[4,-2,3,1]`，查询 `[1,3]` 得到 2，把下标 1 改成 5，再查询得到 9。

**分析**　树状数组接收增量，旧值 −2 改为 5，实际应加 $5-(-2)=7$。保留当前值副本，连续把同一格设为 5 时，第二次差值自动成为 0。求和时把右端点加 1 再传入模板。

```python
class NumArray:
    def __init__(self, nums):
        self.a = list(nums)
        self.bit = Fenwick(len(nums))
        for i, x in enumerate(nums):
            self.bit.add(i, x)

    def update(self, index, val):
        self.bit.add(index, val - self.a[index])
        self.a[index] = val

    def sumRange(self, left, right):
        return self.bit.query(left, right + 1)


book = NumArray([4, -2, 3, 1])
print(book.sumRange(1, 3))  # 2
book.update(1, 5)
print(book.sumRange(1, 3))  # 9
```

逐点初始化花 $O(n\log(n+1))$ 时间，单次操作 $O(\log(n+1))$，总空间 $O(n)$。

## 例题二 · [洛谷 P1908 逆序对](https://www.luogu.com.cn/problem/P1908)

**题意**　给定整数数组，统计满足 $i<j$ 且 $a[i]>a[j]$ 的下标对。原题给出正整数，允许重复。离散化同样能处理负数。

**手算**　`[3, 1, 2, 1]` 有 `4` 对。第一个 3 贡献三对，中间的 2 和最后的 1 再贡献一对。

**分析**　从右往左扫。处理当前值 $x$ 时，树里已经装着右侧所有数字的出现次数。只需查询严格小于 $x$ 的总频次。数值可能很大，但只关心顺序，所以把不同的数按升序映射到连续排名，这叫离散化。

样例里的 1、2、3 映射为 0、1、2。扫到下标 1 的那个 1 时，它的排名是 0，查询 `prefix(0)` 得到 0，刚好避开右端相同的 1。

```python
def inversions(a):
    rank = {x: i for i, x in enumerate(sorted(set(a)))}
    bit = Fenwick(len(rank))
    ans = 0
    for x in reversed(a):
        i = rank[x]
        ans += bit.prefix(i)
        bit.add(i, 1)
    return ans


print(inversions([3, 1, 2, 1]))  # 4
print(inversions([2, 2, 2]))     # 0
```

排序和扫描总计期望 $O(n\log(n+1))$ 时间，空间 $O(n)$。这道题真正改变的是下标的含义。第一题按日期查金额，第二题按数值排名查频次，树状数组里的加法始终相同。
