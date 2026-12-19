---
title: 数据结构与算法 · 进阶 22｜三路快排，重复值该放在哪一边？
shortTitle: 进阶 22｜三路快排，重复值该放在哪一边？
summary: 用三个指针把一段数组划成小于、等于和大于基准的三段。同一轮划分既能给颜色分组，也能让快速选择跳过不用排序的部分。
pubDate: 2026-12-19T08:22:00+08:00
category: 数据结构与算法
tags: [进阶, 排序算法, 快速排序, 快速选择, 双指针]
---

[系列目录](/blog/dsa-00-guide/) · 22/32 · <a href="/code/dsa-22-quicksort.py" download>下载 Python 源码</a>

假如十万个数全是 7，想把它们从小到大排好，最有用的发现是什么？只要扫描一遍，确认所有数都等于基准 7，这一整段就可以结束了。

快速排序先把元素送到基准的两边，再处理两边各自的顺序。把等于基准的值单独集中在中间，就能一轮排除所有重复的基准值。这里采用的写法叫三路划分。

## 模板代码 · 三个指针分出四段

处理 $[l,r)$ 时，`lt` 左边都小于基准，`[lt,i)` 都等于基准，`[i,gt)` 暂时未知，`[gt,r)` 都大于基准。

```python
from random import randrange


def partition(a, l, r, pivot):
    lt = i = l
    gt = r
    while i < gt:
        if a[i] < pivot:
            a[lt], a[i] = a[i], a[lt]
            lt += 1
            i += 1
        elif a[i] > pivot:
            gt -= 1
            a[i], a[gt] = a[gt], a[i]
        else:
            i += 1
    return lt, gt
```

为什么把大数换到右边后不能立刻让 `i` 前进？拿 `[2, 1, 0]` 和基准 1 试一次。把 2 送到最右，换回来的 0 仍属于未知段，必须留在原地再检查。反过来，小数和 `lt` 交换时，换回来的只可能是已经确认的等值项，或发生一次原地交换，所以可以前进。

每一步都让未知段长度 `gt - i` 减少 1。结束时未知段消失，只剩三段，划分耗时与区间长度成正比。

### 两边都要有序时用快速排序

```python
def quick_sort(a):
    def sort(l, r):
        while r - l > 1:
            pivot = a[randrange(l, r)]
            lt, gt = partition(a, l, r, pivot)
            if lt - l < r - gt:
                sort(l, lt)
                l = gt
            else:
                sort(gt, r)
                r = lt

    sort(0, len(a))
```

基准从当前段中随机抽取，因此中间至少有一项。左右两段各自排好后，所有左段值都小于中段，中段又小于右段，无需再合并。

若次次接近均分，就有约 $\log_2 n$ 层，每层扫描至多 $n$ 项。随机选取基准时，落在中间一半排名的概率至少约为一半，这样一轮能把任一后续子问题缩小到至多原来的约四分之三。期望总时间 $O(n\log n)$，连续抽中极端值时仍可能达到 $O(n^2)$。

模板只递归较短的一侧，它的长度至多是原来的一半。较长一侧留给循环，因此即使划分很偏，调用栈也只有 $O(\log n)$ 层。跨区交换可能打乱等值记录的顺序，快排不稳定。

## 例题一 · [LeetCode 75 · 颜色分类](https://leetcode.cn/problems/sort-colors/description/)

**题意**　列表中只有 0、1、2 三种标签。只扫描一轮未知区间，原地把相同颜色放在一起，顺序为 0、1、2，不能申请同长度的临时数组。

**手算**　`[2, 0, 2, 1, 1, 0]` 变为 `[0, 0, 1, 1, 2, 2]`。

**分析**　选择固定基准 1。所有较小值都只能是 0，较大值都只能是 2，因此一次划分结束后，每段内部也已排好。即使输入里没有 1，中间段长度为零也不会影响结果。

```python
def sort_colors(colors):
    partition(colors, 0, len(colors), 1)


colors = [2, 0, 2, 1, 1, 0]
sort_colors(colors)
print(colors)  # [0, 0, 1, 1, 2, 2]
```

每轮未知段缩短一格，总时间 $O(n)$，额外空间 $O(1)$。

## 例题二 · [LeetCode 215 · 数组中的第K个最大元素](https://leetcode.cn/problems/kth-largest-element-in-an-array/)

**题意**　给定非空整数列表和 $1\le k\le n$，允许修改输入。返回第 $k$ 大的数，重复元素分别占用名次。

**手算**　`[5, 3, 5, 1, 9, 5]` 的第 3 大是 5。

**分析**　升序的目标下标为 $n-k=3$。假设抽中 5，左段两个数，中段三个 5，右段一个 9。目标落在中段 $[2,5)$，立刻返回。若目标在左段，只需缩小右边界。目标在右段时保留全局下标，直接移动左边界即可。

```python
def kth_largest(a, k):
    if not 1 <= k <= len(a):
        raise ValueError("名次越界")
    target = len(a) - k
    l, r = 0, len(a)
    while True:
        pivot = a[randrange(l, r)]
        lt, gt = partition(a, l, r, pivot)
        if target < lt:
            r = lt
        elif target >= gt:
            l = gt
        else:
            return pivot


print(kth_largest([5, 3, 5, 1, 9, 5], 3))  # 5
print(kth_largest([7, 7, 7], 1))           # 7
```

快速选择每轮只走一侧。每缩小到原来的四分之三左右，期望只需常数轮扫描，工作量按几何级数递减，期望时间 $O(n)$，最坏 $O(n^2)$，额外空间 $O(1)$。若数据不断到来，无法回头重新划分，可以让[一个大小为 k 的堆](/blog/dsa-23-shell-heap-sort/)持续保留候选。
