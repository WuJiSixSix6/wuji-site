---
title: 数据结构与算法 · 基础 17｜冒泡、选择与插入，谁先排好？
shortTitle: 基础 17｜三种排序，谁先排好？
summary: 三种排序都可能做平方次比较，却有不同的交换次数和稳定性。用稳定排序重新排列日志，再算一列车厢至少要交换多少次。
pubDate: 2026-12-19T08:17:00+08:00
category: 数据结构与算法
tags: [基础, 排序算法, 冒泡排序, 选择排序, 插入排序]
---

[系列目录](/blog/dsa-00-guide/) · 17/32 · <a href="/code/dsa-17-elementary-sorts.py" download>下载 Python 源码</a>

两位选手甲和乙都得了 4 分，甲先交卷。名单按交卷时间排成 `[甲4, 乙4, 丙2]`，现在要按分数升序重排。丙肯定在前面，甲和乙呢？

如果只要求分数非降，两种先后都符合题意。若同分时要保留交卷顺序，就得关心排序的**稳定性**。判断一种排序是否稳定，要看任意两个键相等的记录能否一直保持原先的相对顺序。

## 同一排数字，三种第一轮

把 `[4, 2, 3, 1]` 放在桌上，分别试着做一趟操作。

| 方法 | 第一趟结束 | 已经可以确信的事 |
| --- | --- | --- |
| 冒泡 | `[2, 3, 1, 4]` | 最大值到了最右端 |
| 选择 | `[1, 2, 3, 4]` | 最小值到了最左端 |
| 插入 | `[2, 4, 3, 1]` | 开头两个数已经有序 |

选择排序第一趟就排完纯属巧合。把原数组里的 2、3 调换，再试一遍，就会发现算法只能保证第一个位置已经确定。插入排序则允许原先排好的元素在下一趟继续往右移动。

## 模板代码 · 用同一个键函数做比较

三个函数都在原列表上操作。`key` 提取比较用的值，默认直接比较元素。假设提取和比较各花常数时间。

### 冒泡排序

从左往右比较相邻两项。走到下标 $j$ 后，扫描过的最大值就到了 $j$。每趟可以少看末尾一项。若一趟里完全没交换，每一对相邻元素都已有序，可以提前停下。

```python
def bubble_sort(a, key=lambda x: x):
    swaps = 0
    for end in range(len(a) - 1, 0, -1):
        changed = False
        for j in range(end):
            if key(a[j]) > key(a[j + 1]):
                a[j], a[j + 1] = a[j + 1], a[j]
                swaps += 1
                changed = True
        if not changed:
            break
    return swaps
```

### 选择排序

每次完整扫描未排序的部分，找到最小项后再交换。前 $i$ 个位置已经放好最小的 $i$ 项，接下来只看从 $i$ 开始的后缀。

```python
def selection_sort(a, key=lambda x: x):
    for i in range(len(a) - 1):
        best = i
        for j in range(i + 1, len(a)):
            if key(a[j]) < key(a[best]):
                best = j
        if best != i:
            a[i], a[best] = a[best], a[i]
```

它至多交换 $n-1$ 次，但即使数组有序也要比较 $n(n-1)/2$ 次。回到开头，第一轮交换甲和丙就会变成 `[丙2, 乙4, 甲4]`。即使找最小值时用严格小于，远距离交换仍可能让同分者换位。

### 插入排序

拿起下一个元素 $x$，在已经有序的前缀里，从右向左把大于它的元素挪开。第一个不大于它的元素就是它的前邻。只要相等时停下，后来者就不会插到同分者之前。

```python
def insertion_sort(a, key=lambda x: x):
    for i in range(1, len(a)):
        x = a[i]
        j = i
        while j > 0 and key(a[j - 1]) > key(x):
            a[j] = a[j - 1]
            j -= 1
        a[j] = x
```

三者都只用 $O(1)$ 额外空间，最坏时间都是 $O(n^2)$。带提前退出的冒泡和插入在有序输入上只花 $O(n)$。这两种写法也都稳定。

## 例题一 · [LeetCode 937 · 重新排列日志文件](https://leetcode.cn/problems/reorder-data-in-log-files/)

**题意**　日志首字段是标识符，后面是字母正文或数字正文。字母日志排前面，先按正文再按标识符排序。数字日志放后面，保持原有顺序。

**手算**　`["d2 8","b art","d1 3","a art"]` 应得到 `["a art","b art","d2 8","d1 3"]`。

**分析**　给字母日志构造键 `(0, 正文, 标识符)`，所有数字日志使用同一个键 `(1,)`。插入排序遇到相等键会停下，数字日志的原始次序自然保留。若换成普通选择排序，远距离交换可能破坏它。

```python
def reorderLogFiles(logs):
    def key(log):
        split = log.index(" ")
        name, content = log[:split], log[split + 1:]
        if "0" <= content[0] <= "9":
            return (1,)
        return (0, content, name)

    result = list(logs)
    insertion_sort(result, key)
    return result


print(reorderLogFiles(["d2 8", "b art", "d1 3", "a art"]))
# ['a art', 'b art', 'd2 8', 'd1 3']
```

设最长日志长度为 $L$，重新提取和比较键最坏需要 $O(L)$，整体最坏 $O(n^2L)$，额外空间 $O(n+L)$。数据量更大时，可以改用[稳定归并排序](/blog/dsa-21-merge-sort/)。

## 例题二 · [洛谷 P1116 车厢重组](https://www.luogu.com.cn/problem/P1116)

**题意**　最多 1000 节车厢，编号互不相同。每次只能交换相邻两节，求按编号升序排列的最少交换次数。

**手算**　`[3,1,4,2]` 至少要 3 次，依次交换 3 和 1、4 和 2、3 和 2 即可。

**分析**　3 和后面的 1、2 各形成一个逆序对，4 和 2 再形成一对。交换相邻项只改变这一对的次序，一步至多消灭一个逆序对，因此至少需要三步。冒泡只交换严格逆序的邻居，每步都能消灭一对，恰好达到下界。

```python
def min_adjacent_swaps(cars):
    return bubble_sort(list(cars))


print(min_adjacent_swaps([3, 1, 4, 2]))  # 3
```

模拟最坏耗时 $O(n^2)$，复制输入占 $O(n)$ 空间。题目中的编号可能跨行，读入时应按空白拆分。若规模更大，只要次数就可以直接用[树状数组统计逆序对](/blog/dsa-09-fenwick/)。
