---
title: 数据结构与算法 · 困难 25｜计数、桶与基数，怎样绕开比较排序的下界？
shortTitle: 困难 25｜线性排序，怎样少做比较？
summary: 利用整数取值范围、分布和数位，把记录送到合适的位置。先按给定次序排列整数，再用基数排序找相邻数的最大间距。
pubDate: 2026-12-19T08:25:00+08:00
category: 数据结构与算法
tags: [困难, 排序算法, 计数排序, 桶排序, 基数排序, 稳定排序]
---

[系列目录](/blog/dsa-00-guide/) · 25/32 · <a href="/code/dsa-25-distribution-sorts.py" download>下载 Python 源码</a>

把一万张试卷按整数分数从低到高排好，分数只在 0 到 100 之间。桌上放 101 个盒子，每张试卷按分数放入对应盒子，最后依次取出。整个过程没有比较过两张试卷谁得分高。

只靠两两比较来区分 $n$ 个互不相同的元素，最坏要分清 $n!$ 种排列。每次比较只有两种有效结果，做 $h$ 次比较至多区分 $2^h$ 种情况。因此 $h\ge\log_2(n!)$，量级至少是 $n\log n$。利用整数值直接定位盒子时，已经用到了比较之外的信息。

## 模板代码 · 计数排序先算每一组从哪里开始

设键为 $0$ 到 $R-1$ 的整数。先统计频次，再用前缀和得到每种键在输出数组中的起始位置。按原顺序写入，每放一项就把该组的下一个空位右移一格。

```python
def counting_sort(rows, width, key=lambda x: x):
    pos = [0] * width
    for row in rows:
        pos[key(row)] += 1
    start = 0
    for i, count in enumerate(pos):
        pos[i] = start
        start += count
    out = [None] * len(rows)
    for row in rows:
        i = key(row)
        out[pos[i]] = row
        pos[i] += 1
    return out
```

用 `[2, 0, 2, 1, 0]` 手算，三个键的频次是 `[2, 1, 2]`，初始写入位置为 `[0, 2, 3]`。第一项 2 放在下标 3，下一项 2 自然落到下标 4。这就解释了为什么相同键能保持输入次序。

时间与额外空间均为 $O(n+R)$。两个值 `[0, 1000000000]` 就能让直接计数需要十亿多个位置。申请数组之前，先看最大值与最小值之差。

## 桶排序 · 让一个盒子接收一段范围

计数排序为每个键留位置。若改成把相邻的若干个值分到同一桶，桶数可以更少，但桶内还需要排序。下面将整个整数范围均分成 $b$ 桶，桶内使用稳定的插入排序，$b$ 必须为正。

```python
def bucket_sort(a, b):
    if not a:
        return []
    low, high = min(a), max(a)
    span = high - low + 1
    buckets = [[] for _ in range(b)]
    for x in a:
        idx = (x - low) * b // span
        buckets[idx].append(x)
    result = []
    for group in buckets:
        for i in range(1, len(group)):
            x, j = group[i], i
            while j and group[j - 1] > x:
                group[j] = group[j - 1]
                j -= 1
            group[j] = x
        result.extend(group)
    return result


print(bucket_sort([8, -2, 7, 0, 4, 1], 3))  # [-2, 0, 1, 4, 7, 8]
```

分母加 1 保证最大值的桶号也小于 $b$。样例中三个桶收到的数依次是 `[-2,0,1]`、`[4]`、`[8,7]`。桶号随数值单调不减，每桶内部排好后就能直接拼接。

设各桶大小是 $s_i$，时间上界为 $O(n+b+\sum_i s_i^2)$。元素独立均匀落桶时，任意两项落在同一桶的概率为 $1/b$，所以平方和的期望为 $n+n(n-1)/b$。取 $b$ 与 $n$ 同阶就能得到期望线性时间。若大量逆序元素挤进一个桶，仍会退化到平方级。空间为 $O(n+b)$。

## 例题一 · [LeetCode 1122 · 数组的相对排序](https://leetcode.cn/problems/relative-sort-array/)

**题意**　按 `arr2` 指定的先后次序排列 `arr1`，每个值保留原有次数。没有出现在 `arr2` 的值统一放在最后，按升序排列。输入值在 0 到 1000 之间。

**手算**　`arr1=[4,1,3,1,2,4]`，`arr2=[3,4]`，答案为 `[3,4,4,1,1,2]`。

**分析**　每种值建立一个计数位置。先依次清空 `arr2` 指定的计数，再按数值升序清空其余计数。指定次序中每个值只出现一次，清零能避免第二轮再次输出。

```python
def relativeSortArray(arr1, arr2):
    count = [0] * 1001
    for x in arr1:
        count[x] += 1
    out = []
    for x in arr2:
        out.extend([x] * count[x])
        count[x] = 0
    for x, times in enumerate(count):
        out.extend([x] * times)
    return out


print(relativeSortArray([4, 1, 3, 1, 2, 4], [3, 4]))  # [3, 4, 4, 1, 1, 2]
```

时间 $O(n+m+1001)$，含输出和临时列表的空间为 $O(n+1001)$。这里输出整数本身，无需额外记录同值元素的原下标。

## 例题二 · [LeetCode 164 · 最大间距](https://leetcode.cn/problems/maximum-gap/)

**题意**　给定非负整数数组，求升序排列后相邻两数差值的最大值。少于两个数返回 0，要求线性时间和线性额外空间。

**手算**　`[12,5,3,18,5]` 排序后为 `[3,5,5,12,18]`，最大相邻间距是 $12-5=7$。

**分析**　从最低位开始逐轮做稳定计数排序。第一轮按个位得到 `[12,3,5,5,18]`，第二轮按十位，十位相同的 3、5、5 延续原有次序。若已按低 $d$ 位排好，下一轮稳定地按第 $d+1$ 位排序，就能得到按低 $d+1$ 位整体有序的结果。排序完成后扫描一次即可。

```python
def maximumGap(nums):
    if len(nums) < 2:
        return 0
    a = list(nums)
    largest = max(a)
    place = 1
    while place <= largest:
        a = counting_sort(a, 10, key=lambda x: x // place % 10)
        place *= 10
    return max(a[i] - a[i - 1] for i in range(1, len(a)))


print(maximumGap([12, 5, 3, 18, 5]))  # 7
print(maximumGap([0, 0]))             # 0
```

若最大值有 $D$ 位，需要 $O(n+D(n+10))$ 时间和 $O(n+10)$ 空间。原题数值不超过十亿，十进制最多十轮，所以时间随 $n$ 线性增长。全为 0 时无需执行数位循环。
