---
title: 数据结构与算法 · 基础 20｜区间贪心，先结束的活动为什么值得选？
shortTitle: 基础 20｜区间贪心，先结束的活动为什么值得选？
summary: 按结束时刻排一次序，解决两道方向相反的问题。先选出最多的不重叠区间，再用最少的箭射爆所有气球。
pubDate: 2026-12-19T08:20:00+08:00
category: 数据结构与算法
tags: [基础, 贪心算法, 区间调度, 交换论证]
---

[系列目录](/blog/dsa-00-guide/) · 20/32 · <a href="/code/dsa-20-greedy.py" download>下载 Python 源码</a>

一间教室有三份预约。甲想从 8 点用到 12 点，乙想从 9 点用到 10 点，丙想从 10 点用到 11 点。若先答应最早开始的甲，只能接一场。如果先答应最早结束的乙，还能接下丙。

那就选持续时间最短的吗？再试 `[0,4)`、`[3,5)`、`[4,8)`。中间那场最短，偏偏挡住了左右两场。

## 把最优方案里的第一场换掉

设所有活动的价值相同，只想让场数最多。把结束最早的活动记作 $g$，取任意一个最优方案，按时间排列，第一场叫 $a$。根据选择规则，

$$
\operatorname{end}(g)\le \operatorname{end}(a)
$$

把 $a$ 换成 $g$，后面每一场仍能准时开始，总场数不变。也就是说，至少存在一个最优方案以 $g$ 开头。选定它后，只留下开始时间不早于它结束时刻的活动，剩下的还是同一种问题。重复交换就得到整个贪心方案。

这个证明只依赖结束时间。若每场带来不同的收入，把一场替换成另一场可能损失收入，最多场数和最高收入就要分开讨论。

## 模板代码 · 按右端点扫描

每项为 `(开始, 结束)`，满足开始严格早于结束。采用半开区间 $[l,r)$，前一场刚结束时允许下一场入场。

```python
def by_finish(intervals):
    return sorted(intervals, key=lambda item: item[1])


def schedule(intervals):
    chosen = []
    for left, right in by_finish(intervals):
        if not chosen or left >= chosen[-1][1]:
            chosen.append((left, right))
    return chosen
```

排序花 $O(n\log n)$ 时间，扫描只需 $O(n)$。这里使用 `sorted` 以保留输入，连同返回的活动列表共用 $O(n)$ 额外空间。若数据已经按结束时间排列，可直接读入一场、判断一场。

## 例题一 · [LeetCode 435 · 无重叠区间](https://leetcode.cn/problems/non-overlapping-intervals/)

**题意**　删去最少几个区间，使剩余区间互不重叠。两个区间仅在端点接触时允许共存。

**手算**　`[[8,12],[9,10],[10,11],[11,13],[12,14]]`，最少删除 2 个。

**分析**　最少删除数等于总数减去最多可保留数。按结束时刻排序，选完一段就更新下一段最早能开始的位置。

| 区间 | 决定 | 下一段最早开始 |
| --- | --- | --- |
| `[9,10]` | 留 | 10 |
| `[10,11]` | 留 | 11 |
| `[8,12]` | 删 | 11 |
| `[11,13]` | 留 | 13 |
| `[12,14]` | 删 | 13 |

```python
def eraseOverlapIntervals(intervals):
    return len(intervals) - len(schedule(intervals))


print(eraseOverlapIntervals([[8, 12], [9, 10], [10, 11],
                             [11, 13], [12, 14]]))  # 2
print(eraseOverlapIntervals([[1, 2], [2, 3]]))       # 0
```

排序决定总时间 $O(n\log n)$，额外空间 $O(n)$。两段相接时模板中的 `>=` 正好允许保留下一段。

## 例题二 · [LeetCode 452 · 用最少数量的箭引爆气球](https://leetcode.cn/problems/minimum-number-of-arrows-to-burst-balloons/)

**题意**　气球在横轴上的投影为闭区间。一支箭沿固定横坐标射出，能同时射爆所有覆盖此坐标的气球。求最少箭数。

**手算**　`[[1,4],[2,3],[3,5],[6,8],[7,9]]` 可在 3 和 8 各射一箭，共 2 支。

**分析**　最早结束的气球是 `[2,3]`，任何方案都要在其中射一箭。把这支箭从 $p$ 右移到 3，原本被它射中的区间左端点都不超过 $p$，右端点都不早于 3，所以仍然全部命中。之后若当前气球左端点严格大于上一箭的位置，才需要新箭。

```python
def findMinArrowShots(points):
    arrows = 0
    last = None
    for left, right in by_finish(points):
        if last is None or last < left:
            arrows += 1
            last = right
    return arrows


print(findMinArrowShots([[1, 4], [2, 3], [3, 5], [6, 8], [7, 9]]))  # 2
print(findMinArrowShots([[1, 2], [2, 3]]))                           # 1
```

同样需要 $O(n\log n)$ 时间、$O(n)$ 空间。第二个测试的端点 2 同时属于两个闭区间，不能把第一题的判断符号照搬过来。
