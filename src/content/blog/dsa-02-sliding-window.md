---
title: 数据结构与算法 · 基础 02｜滑动窗口，左端点什么时候能往前走？
shortTitle: 基础 02｜滑动窗口，左端点什么时候能往前走？
summary: 从一段歌单出发，求至多含两类水果的最长区间，再数恰好含 k 种整数的子数组。两种答案都能从同一对指针里读出来。
pubDate: 2026-12-19T08:02:00+08:00
category: 数据结构与算法
tags: [基础, 双指针, 滑动窗口, 哈希表]
---

[系列目录](/blog/dsa-00-guide/) · 02/32 · <a href="/code/dsa-02-sliding-window.py" download>下载 Python 源码</a>

耳机里按顺序播了 `A B A C C`。如果想挑一段只含两种或更少歌曲的连续录音，开头的 `A B A` 就符合要求。听到第一首 `C` 时怎么办？

删掉最左边的 `A`，窗口里还有 `B A C`，仍有三种。再删掉 `B`，剩下 `A C`。这两步给出了滑动窗口最常见的两个细节。一个值可能有多个副本，收缩也可能要做很多次。

## 左端点为什么可以永远向右

右端点每次读入一个新元素。对固定的右端点，把左端点向右挪，种类数只会减少或不变。只要最后能留下至多 $k$ 种，继续删也一定可行。

反过来看，昨天因为种类太多而被丢弃的起点，今天接上一个新元素，种类只会更多或相同。因此丢掉的起点永远无须重新尝试。这就是两个指针都只向前走的理由。

用右开区间 $[l,r)$ 记录窗口，收缩结束时要保证两件事。

- 当前窗口内最多有 $k$ 种元素。
- 所有比 $l$ 更早的起点都已证明不合法。这样 $l$ 就是最靠左的可行位置。

## 模板代码 · 逐个产生最长合法后缀

```python
def windows_at_most(items, k):
    if k < 0:
        return
    freq = {}
    left = 0
    for right, x in enumerate(items, start=1):
        freq[x] = freq.get(x, 0) + 1
        while len(freq) > k:
            y = items[left]
            freq[y] -= 1
            if freq[y] == 0:
                del freq[y]
            left += 1
        yield left, right
```

`yield` 会把当前这一对边界交给调用者，下次从暂停处继续。只传两个整数就够了，如果每一步都复制出当前片段，在整串合法时会复制 $1+2+\cdots+n$ 个元素。

输入应支持按下标访问，元素可作为字典键。每个元素进入一次，至多离开一次。把所有 `while` 循环加起来也只有 $n$ 次删除。字典操作按平均常数时间计，总时间为 $O(n)$。收缩前字典最多有 $k+1$ 个键。

## 例题一 · [LeetCode 904 · 水果成篮](https://leetcode.cn/problems/fruit-into-baskets/)

**题意**　一排树上的水果用整数标记种类。可以从任意树开始向右连续采摘，每棵取一个。两个篮子各自只能放一种水果，容量不限，求最多能摘多少个。

**手算**　`[1, 2, 1, 3, 3]` 的答案是 3。开头三棵和最后三棵都能选。

**分析**　把歌名换成水果编号，两个篮子等价于窗口内至多两种值。新种类使窗口超限时，左边某种水果必须全部移出。仅删掉一个 1 还剩 2、1、3，所以还得再移走 2。

| 刚读入 | $l$ | $r$ | 合法后缀 | 最佳长度 |
| --- | --- | --- | --- | --- |
| 1 | 0 | 1 | 1 | 1 |
| 2 | 0 | 2 | 1、2 | 2 |
| 1 | 0 | 3 | 1、2、1 | 3 |
| 3 | 2 | 4 | 1、3 | 3 |
| 3 | 2 | 5 | 1、3、3 | 3 |

```python
def totalFruit(fruits):
    best = 0
    for left, right in windows_at_most(fruits, 2):
        best = max(best, right - left)
    return best


print(totalFruit([1, 2, 1, 3, 3]))  # 3
```

时间 $O(n)$，最多暂存三种水果的频次，额外空间 $O(1)$。

## 例题二 · [LeetCode 992 · K 个不同整数的子数组](https://leetcode.cn/problems/subarrays-with-k-different-integers/)

**题意**　求整数数组中恰好含 $k$ 个不同整数的非空连续子数组个数。不同位置分别计数。

**手算**　`[1, 2, 1, 3, 3]`，$k=2$，答案为 5。五个片段是 `[1,2]`、`[2,1]`、`[1,2,1]`、`[1,3]`、`[1,3,3]`。

**分析**　直接问“恰好两种”，缩短一个合法窗口后，种类可能掉到一种。改成“至多两种”，从 $l$ 到 $r-1$ 开始的后缀都合法，贡献 $r-l$ 个。记 $F(k)$ 为至多含 $k$ 种的片段数，少于 $k$ 种的片段在两次统计中都会出现，相减即可。

$$
\operatorname{exact}(k)=F(k)-F(k-1)
$$

```python
def subarraysWithKDistinct(nums, k):
    def count(limit):
        return sum(r - l for l, r in windows_at_most(nums, limit))
    return count(k) - count(k - 1)


print(subarraysWithKDistinct([1, 2, 1, 3, 3], 2))  # 5
print(subarraysWithKDistinct([1, 1, 1], 1))        # 6
```

两轮分别贡献 `[1,2,3,2,3]` 和 `[1,1,1,1,2]`，得到 $11-6=5$。期望时间 $O(n)$，额外空间 $O(\min(n,k+1))$。当 $k=1$ 时，第二轮的合法窗口只能为空，贡献 0。
