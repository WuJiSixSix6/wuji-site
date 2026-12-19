---
title: 数据结构与算法 · 基础 18｜查找一个数，值得先建索引吗？
shortTitle: 基础 18｜查找一个数，值得先建索引吗？
summary: 一次查找、重复查找、长度未知的有序序列，适合三种不同做法。把顺序查找、哈希索引和指数搜索放到同一份日志上比较。
pubDate: 2026-12-19T08:18:00+08:00
category: 数据结构与算法
tags: [基础, 搜索算法, 顺序查找, 哈希查找, 指数搜索, 二分查找]
---

[系列目录](/blog/dsa-00-guide/) · 18/32 · <a href="/code/dsa-18-lookup.py" download>下载 Python 源码</a>

值班同事发来一个订单号，让你查它第一次出现在哪一行。日志没排过序，你从第一行往下看，第三行就找到了。几秒后，同事又发来一张有十万个订单号的表。这次还从头扫吗？

先问三个问题。**数据有序吗？同一份数据会查几次？需要找相等的值，还是找一条边界？** 三个答案往往比“哪个算法最快”更有用。

## 模板代码 · 顺序扫描与哈希索引

在无序表里，任何没看过的位置都有可能藏着目标。若目标根本不存在，就必须读完全部元素才能确认。顺序查找最坏耗时 $O(n)$，额外空间 $O(1)$，还可以直接处理只能读一遍的输入流。

```python
def linear_find(items, target):
    for i, x in enumerate(items):
        if x == target:
            return i
    return -1


def first_index(items):
    index = {}
    for i, x in enumerate(items):
        index.setdefault(x, i)
    return index
```

第二个函数在第一次扫描时记下每个值最早的下标。字典用键的哈希值定位候选位置，再比较键是否相等。`setdefault` 只在键不存在时写入，所以重复出现的订单不会覆盖第一条记录。

有 $q$ 次查询，逐次扫描最坏要 $O(nq)$ 时间。若元素可哈希，哈希和相等比较按常数成本计，建表再查询的期望总时间是 $O(n+q)$，空间是 $O(u)$，$u$ 为不同键的数量。哈希表能快速找某个确定的键，却没有保留键的大小顺序。

## 例题一 · [LeetCode 1 · 两数之和](https://leetcode.cn/problems/two-sum/description/)

**题意**　从整数数组找出两个不同下标，使它们对应的值之和等于给定目标。原题保证恰好一组答案，返回两个下标即可。

**手算**　`[4,7,4]` 的目标为 8，输出 `[0,2]`，不能把第一项重复使用两次。

**分析**　枚举第二个下标 $j$，在之前的记录里查 `target - nums[j]`。查完再登记当前位置，保证匹配到的下标一定严格小于 $j$。若先建好完整索引，也必须额外排除当前下标本身。

```python
def twoSum(nums, target):
    seen = {}
    for j, x in enumerate(nums):
        if target - x in seen:
            return [seen[target - x], j]
        seen.setdefault(x, j)


print(twoSum([4, 7, 4], 8))  # [0, 2]
```

每个位置进行常数次字典操作，期望时间 $O(n)$，空间 $O(n)$。对照顺序查找，每次都线性扫描前缀会形成平方级工作量。

## 指数搜索 · 先把边界圈出来

现在日志按时间升序排列，接口只允许 `read(i)` 按位置读取，越界返回 `None`，却不提供长度。想找第一条时间不早于给定时刻的记录，[二分查找](/blog/dsa-04-binary-search/)还缺一个右边界。

先检查 0，然后试 1、2、4、8……只要读到的数还小于目标，就能跳过截至该处的所有记录。遇到大于等于目标的值或越界位置就停。把越界视为比所有有效记录都晚，就得到了一串先假后真的判断。

```python
def exponential_lower_bound(read, target):
    def reached(i):
        value = read(i)
        return value is None or value >= target

    if reached(0):
        return 0
    hi = 1
    while not reached(hi):
        hi *= 2
    lo = hi // 2 + 1
    while lo < hi:
        mid = (lo + hi) // 2
        if reached(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo
```

设第一个满足判断的位置是 $p$，若所有值都较小则 $p=n$。倍增阶段至多读 $O(\log(p+2))$ 次，第一次成功的上界在 $p>0$ 时小于 $2p$ 或等于 1。再二分只需同阶读取次数，额外空间 $O(1)$。

## 例题二 · [洛谷 P2249 查找](https://www.luogu.com.cn/problem/P2249)

**题意**　给出非降序整数数组，对每个询问输出该数第一次出现的编号，编号从 1 开始，缺失时输出 −1。

**手算**　`[2,5,5,8,11,15,15]` 上查 `[5,12,15,16]`，应输出 `2 -1 6 -1`。

**分析**　原题已知长度，可以直接二分。这里用指数搜索练习在前段快速缩小范围。查 15 时先探测下标 0、1、2、4、8，最后一个已越界，分界点必在 5 到 8 之间。二分得到 5，换成原题编号是 6。查 12 同样得到下标 5，但值是 15，还要检查相等性。

```python
def first_positions(a, queries):
    def read(i):
        return a[i] if i < len(a) else None

    answers = []
    for x in queries:
        i = exponential_lower_bound(read, x)
        answers.append(i + 1 if read(i) == x else -1)
    return answers


print(*first_positions([2, 5, 5, 8, 11, 15, 15], [5, 12, 15, 16]))
# 2 -1 6 -1
```

每次查询最坏 $O(\log(n+1))$，找靠前的位置只需 $O(\log(p+2))$ 次读取。若只想写出最短的提交版本，也可以直接调用 `bisect_left` 并检查等值。
