---
title: 数据结构与算法 · 进阶 08｜背包动态规划，容量为什么要倒着枚举？
shortTitle: 进阶 08｜背包动态规划，容量为什么要倒着枚举？
summary: 从只能采一次的草药到可以反复使用的硬币，沿着同一张表追踪每个状态来自哪一轮，分清倒序、正序和恰好装满。
pubDate: 2026-12-19T08:08:00+08:00
category: 数据结构与算法
tags: [进阶, 动态规划, 01 背包, 完全背包]
---

[系列目录](/blog/dsa-00-guide/) · 08/32 · <a href="/code/dsa-08-knapsack.py" download>下载 Python 源码</a>

桌上只有一台重 2 千克、价值 3 分的相机。背包能装 4 千克。你从左到右更新一排容量，算出的最高价值居然是 6 分。

多出来的那台相机从哪里来？容量 2 刚用过这台相机，容量 4 紧接着又读了容量 2 的新结果。要弄清这次重复，先把被省略的物品编号写回来。

## 从最后一件物品倒推

令 $F_i(c)$ 表示只考虑前 $i$ 件物品，总重量**不超过** $c$ 时的最大价值。若第 $i$ 件重 $w$、价值 $v$，最优方案只能落在两类里。

- 没有选它，剩下的是 $F_{i-1}(c)$。
- 选了它，且 $c\ge w$，剩余容量 $c-w$ 只能从前 $i-1$ 件里挑。

$$
F_i(c)=\max\big(F_{i-1}(c),\ F_{i-1}(c-w)+v\big)
$$

当 $c<w$ 时只能沿用上一行。每行都只依赖上一行，因此可以共用一条数组。让容量从大往小更新，读到的较小容量还没变，正好是上一行。

| 只有这台相机 | 容量 0 | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- | --- |
| 初始 | 0 | 0 | 0 | 0 | 0 |
| 从 4 向 2 更新 | 0 | 0 | 3 | 3 | 3 |
| 从 2 向 4 更新，另从初始出发 | 0 | 0 | 3 | 3 | 6 |

如果货架上同款相机有无限台，选完一台，余下容量仍能选第 $i$ 种。公式里的第二项就要改用 $F_i(c-w)$，正序更新恰好满足这个依赖。

## 模板代码 · 先选初值，再选方向

容量和重量为整数，容量非负，重量严格为正。`exact` 决定是否必须装满，`repeat` 决定每种物品能否重复取。

```python
from math import inf


def knapsack(items, capacity, *, repeat=False, exact=False):
    dp = [0] + ([-inf] if exact else [0]) * capacity
    for weight, value in items:
        if repeat:
            order = range(weight, capacity + 1)
        else:
            order = range(capacity, weight - 1, -1)
        for c in order:
            dp[c] = max(dp[c], dp[c - weight] + value)
    return dp[capacity]
```

“至多装这么重”允许什么也不取，每个容量的初值都是 0。“恰好装这么重”时，只有重量 0 可以用空集达到，其余位置用负无穷表示不可达。任何有限价值加到负无穷上仍是负无穷。

## 例题一 · [洛谷 P1048 采药](https://www.luogu.com.cn/problem/P1048)

**题意**　每株草药有采摘时间和价值，只能采一次。在给定总时间内，最多能得到多少价值？

**手算**　给 5 分钟，草药的 `(时间, 价值)` 分别为 `[(2,3),(3,4),(4,6)]`，答案是 7。

**分析**　直接采价值 6 的草药只剩 1 分钟。处理第二株时，容量 5 可以读出上一轮容量 2 的 3 分，加上第二株的 4 分得到 7。第三株只能与容量 1 的空方案组合，无法改进。时间可以剩余，倒序枚举，每格初值为 0。

```python
def herbs(time_limit, plants):
    return knapsack(plants, time_limit)


print(herbs(5, [(2, 3), (3, 4), (4, 6)]))  # 7
print(herbs(4, [(2, 3)]))                  # 3
```

$m$ 株草药、$T$ 分钟，时间 $O(mT)$，额外空间 $O(T)$。第二个测试只允许采一株，能检查更新方向是否写反。

## 例题二 · [LeetCode 322 · 零钱兑换](https://leetcode.cn/problems/coin-change/)

**题意**　有若干种正整数面额的硬币，每种数量不限。用最少的硬币恰好凑出目标金额，无法凑齐返回 −1。

**手算**　面额 `[1,3,4]`，目标为 6，取两枚 3 即可。若先拿 4，还得补两枚 1。

**分析**　每用一枚硬币就扣一分，最大化总分等价于最小化枚数。把面额当作重量、金额当作容量。处理面额 3 时，先用它把 `dp[3]` 更新成 −1，再用刚算好的状态把 `dp[6]` 更新成 −2。重复使用正是本题允许的操作。

```python
def coinChange(coins, amount):
    items = [(v, -1) for v in coins]
    score = knapsack(items, amount, repeat=True, exact=True)
    return -1 if score == -inf else -score


print(coinChange([1, 3, 4], 6))  # 2
print(coinChange([2, 4], 3))     # -1
print(coinChange([2], 0))        # 0
```

面额有 $m$ 种，目标金额为 $T$，时间 $O(m(T+1))$，含物品列表的空间为 $O(m+T+1)$。初值若全填成 0，每一次扣分都会输给空方案，所以一定要使用恰好装满的初始化。
