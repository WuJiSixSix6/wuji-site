---
title: 数据结构与算法 · 进阶 23｜希尔排序与堆排序，怎样原地整理数据？
shortTitle: 进阶 23｜希尔排序与堆排序，怎样原地整理数据？
summary: 让插入排序先跨大步移动，再用数组表示一棵大顶堆。比较两种原地排序，并用小顶堆从连续读入的数据中保留前 k 名。
pubDate: 2026-12-19T08:23:00+08:00
category: 数据结构与算法
tags: [进阶, 排序算法, 希尔排序, 堆排序, Top K]
---

[系列目录](/blog/dsa-00-guide/) · 23/32 · <a href="/code/dsa-23-shell-heap-sort.py" download>下载 Python 源码</a>

把 `[9, 2, 3, 4, 5, 6, 7, 1]` 按升序排列。最小的 1 在最右边，普通插入排序要把它左侧的七个数依次右移。能不能先让它向前跨几大步？

希尔排序把距离相同的元素分成组，让小数提前靠左。堆排序则利用父子下标之间的关系，让当前最大值总能从数组开头取出来。这两种方法都能在原数组里完成。

## 模板代码 · 希尔排序把间隔逐步缩到 1

间隔 `gap = 4` 时，依次对下标 0、4，1、5，2、6，3、7 这四组做插入排序。把[普通插入排序](/blog/dsa-17-elementary-sorts/)里向左移动一步的操作改成向左移动 `gap` 步即可。

```python
def shell_sort(a):
    gap = len(a) // 2
    while gap:
        for i in range(gap, len(a)):
            x = a[i]
            j = i
            while j >= gap and a[j - gap] > x:
                a[j] = a[j - gap]
                j -= gap
            a[j] = x
        gap //= 2
```

| 间隔 | 一轮结束后的数组 |
| --- | --- |
| 4 | `[5, 2, 3, 1, 9, 6, 7, 4]` |
| 2 | `[3, 1, 5, 2, 7, 4, 9, 6]` |
| 1 | `[1, 2, 3, 4, 5, 6, 7, 9]` |

正确性由最后一轮保证。间隔为 1 时整列属于同一组，执行的是完整插入排序。间隔为 $g$ 时有 $g$ 个组，每组约 $n/g$ 项，最坏工作量为 $O(n^2/g)$。这里采用折半间隔，总时间上界为 $O(n^2)$。换用其他间隔序列，复杂度需要重新分析。

## 模板代码 · 堆排序让最大值逐个归位

把下标 $i$ 的左右孩子放在 $2i+1$、$2i+2$。每个父节点都不小于自己的孩子，就构成大顶堆。沿着任意叶子向上看，值不会变小，所以根一定是最大值。

若两个孩子的子树已经是堆，只有父节点可能太小，便把它和**较大的孩子**交换，继续向下检查。选较小的孩子会使新的根仍然小于另一侧。

```python
def sift_down(a, root, end):
    while 2 * root + 1 < end:
        child = 2 * root + 1
        if child + 1 < end and a[child + 1] > a[child]:
            child += 1
        if a[root] >= a[child]:
            break
        a[root], a[child] = a[child], a[root]
        root = child


def heap_sort(a):
    n = len(a)
    for root in range(n // 2 - 1, -1, -1):
        sift_down(a, root, n)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]
        sift_down(a, 0, end)
```

建堆从最后一个有孩子的节点倒着走。靠近底部的节点很多，却只能下沉一两步。高度为 $h$ 的节点至多约 $n/2^{h+1}$ 个，把 $h/2^h$ 的级数相加得到常数，因此建堆只需 $O(n)$。

每次把根换到待排序区间的末尾，该元素就已归位。用右开边界 `end` 把它排除，再恢复剩余的堆。取出全部最大值最坏耗时 $O(n\log n)$。两种模板都只用 $O(1)$ 辅助空间，都可能让相等记录跨过彼此，因此都不稳定。

## 例题一 · [LeetCode 912 · 排序数组](https://leetcode.cn/problems/sort-an-array/)

**题意**　把给定整数数组按升序排列并返回，不能调用内置排序。要求 $O(n\log n)$ 时间，并尽量少用额外空间。

**手算**　`[4,-1,4,2,0]` 排成 `[-1,0,2,4,4]`。

**分析**　折半间隔的希尔排序能节省空间，但缺少所需的最坏时间保证。选择堆排序，建堆得到 `[4,2,4,-1,0]`。将根与末尾交换，0 下沉后，剩余堆又以 4 开头，两个 4 会先后归位。

```python
def sortArray(nums):
    heap_sort(nums)
    return nums


print(sortArray([4, -1, 4, 2, 0]))  # [-1, 0, 2, 4, 4]
```

建堆耗时 $O(n)$，之后至多做 $n-1$ 次下沉，最坏总时间 $O(n\log n)$，额外空间 $O(1)$。

## 例题二 · [LeetCode 703 · 数据流中的第 K 大元素](https://leetcode.cn/problems/kth-largest-element-in-a-stream/)

**题意**　实现 `KthLargest`。构造时给出 $k$ 和已有数据，每次调用 `add(val)` 加入一个新数，并立即返回目前第 $k$ 大的元素。重复值占不同名次。

**手算**　$k=3$，初始 `[7,1,5]`，随后加入 8、5、9，分别返回 5、5、7。

**分析**　保留最大的三项，淘汰时要找到其中最小的一项，因此改用小顶堆。8 替掉 1，门槛变成 5。下一个 5 无需替换，9 换走堆顶的 5，新的最低入选值为 7。构造期间数据可能还不够 $k$ 个，先逐个入堆即可。

```python
from heapq import heappush, heapreplace


class KthLargest:
    def __init__(self, k, nums):
        self.k = k
        self.heap = []
        for x in nums:
            self.add(x)

    def add(self, val):
        if len(self.heap) < self.k:
            heappush(self.heap, val)
        elif val > self.heap[0]:
            heapreplace(self.heap, val)
        return self.heap[0]


stream = KthLargest(3, [7, 1, 5])
print([stream.add(x) for x in [8, 5, 9]])  # [5, 5, 7]
```

每次加入最坏耗时 $O(\log(k+1))$，空间 $O(k)$。外部调用 `add` 后按题目保证已有至少 $k$ 个元素，所以只需读取堆顶。
