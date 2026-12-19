---
title: 数据结构与算法 · 进阶 21｜归并排序，两条有序队伍怎么合流？
shortTitle: 进阶 21｜归并排序，两条有序队伍怎么合流？
summary: 从合并两个日志文件出发，推导分治排序的时间和空间开销。再把合并时跳过的元素数，变成每个人身后有多少人更矮的答案。
pubDate: 2026-12-19T08:21:00+08:00
category: 数据结构与算法
tags: [进阶, 排序算法, 归并排序, 分治算法, 稳定排序]
---

[系列目录](/blog/dsa-00-guide/) · 21/32 · <a href="/code/dsa-21-merge-sort.py" download>下载 Python 源码</a>

两个收银台分别导出按时间排好的交易记录。假设第一份最早一条是 09:03，第二份最早一条是 09:01。全店最早的记录一定在这两条里。挑走 09:01 后，第二份只需往后挪一格，又回到了同一个问题。

把“每次只看两个队首”这件事写成函数，就能合并任意两段有序序列。再往前推一步，每个单独元素天生有序。把整段反复对半切到只剩单个元素，再一层层合并，就得到了归并排序。

## 模板代码 · 在半开区间上拆分和合并

`merge` 的输入是两段相邻的有序区间 $[l,m)$ 与 $[m,r)$，辅助数组 `buf` 与原数组等长。比较时只在右边严格更小时取右边，因此相等的记录总是左边先走。

```python
def merge(a, buf, l, m, r, key):
    i, j = l, m
    for p in range(l, r):
        if i == m or (j < r and key(a[j]) < key(a[i])):
            buf[p] = a[j]
            j += 1
        else:
            buf[p] = a[i]
            i += 1
    for p in range(l, r):
        a[p] = buf[p]


def merge_sort(a, key=lambda x: x):
    buf = [None] * len(a)

    def sort(l, r):
        if r - l < 2:
            return
        m = (l + r) // 2
        sort(l, m)
        sort(m, r)
        merge(a, buf, l, m, r, key)

    sort(0, len(a))
```

第一次读 `if` 可以分三种情况。左边空了，只剩右边。两边都还有元素，右边较小才取右边。余下的情况都取左边。每轮写入的是所有未取出元素的最小值，写满时整段就有序了。

以 `[4, 1, 3, 2]` 为例，最底层先把 `[4]`、`[1]` 合成 `[1,4]`，再把 `[3]`、`[2]` 合成 `[2,3]`。最后一轮如下。

| 左队首 | 右队首 | 取出 | 已合并 |
| --- | --- | --- | --- |
| 1 | 2 | 左 1 | 1 |
| 4 | 2 | 右 2 | 1、2 |
| 4 | 3 | 右 3 | 1、2、3 |
| 4 | 空 | 左 4 | 1、2、3、4 |

每一层的区间互不重叠，总共至多处理 $n$ 个元素。对半切分只有 $\lceil\log_2 n\rceil$ 层，时间为 $O(n\log n)$。辅助数组在所有层之间复用，加上递归栈共占 $O(n)$。每层都保留相等元素的原有相对顺序，所以整个排序稳定。

## 例题一 · [LeetCode 88 · 合并两个有序数组](https://leetcode.cn/problems/merge-sorted-array/)

**题意**　`nums1` 前 $m$ 个数和 `nums2` 的 $n$ 个数分别有序。第一份数组末尾留了 $n$ 个位置，要求直接写回 `nums1`，不返回新列表。

**手算**　`nums1=[1,4,7,0,0]`、$m=3$、`nums2=[2,4]`，结果 `[1,2,4,4,7]`。

**分析**　从前面开始写，2 会覆盖尚未读取的 4。把模板的合并方向反过来，从最后一个空位开始，每次放两个队尾中较大的那个。相等时优先放右边的元素，它最终处在较后的位置。只要第二个数组耗尽，第一个数组尚未读取的前缀就已经就位。

```python
def merge_arrays(nums1, m, nums2, n):
    i, j = m - 1, n - 1
    while j >= 0:
        p = i + j + 1
        if i >= 0 and nums1[i] > nums2[j]:
            nums1[p] = nums1[i]
            i -= 1
        else:
            nums1[p] = nums2[j]
            j -= 1


a = [1, 4, 7, 0, 0]
merge_arrays(a, 3, [2, 4], 2)
print(a)  # [1, 2, 4, 4, 7]
```

为区别于上方的通用模板，这里把原题的 `merge` 方法写作 `merge_arrays`。时间 $O(m+n)$，额外空间 $O(1)$。

## 例题二 · [LeetCode 315 · 计算右侧小于当前元素的个数](https://leetcode.cn/problems/count-of-smaller-numbers-after-self/)

**题意**　给定整数数组，对每个位置统计右侧严格小于它的元素个数。结果按原下标排列。

**手算**　`[5, 2, 6, 1]` 返回 `[2, 1, 1, 0]`。

**分析**　把原下标一起带着排序。末轮合并的是 `[2,5]` 和 `[1,6]`。右边的 1 先出队。等到左边的 2、5 依次出队时，右边都已有一个更小的数出队，所以它们各得 1 次贡献。5 和 2 之间的贡献，早在合并左半部分时就算过了。

只在左侧出队时增加 `j - m`，也就是右侧已取走的元素个数。相等时仍优先取左边，这样就不会把相等的数也算进去。

```python
def smaller_after(a):
    order = list(range(len(a)))
    buf = order.copy()
    answer = [0] * len(a)

    def sort(l, r):
        if r - l < 2:
            return
        m = (l + r) // 2
        sort(l, m)
        sort(m, r)
        i, j = l, m
        for p in range(l, r):
            if i == m or (j < r and a[order[j]] < a[order[i]]):
                buf[p] = order[j]
                j += 1
            else:
                answer[order[i]] += j - m
                buf[p] = order[i]
                i += 1
        for p in range(l, r):
            order[p] = buf[p]

    sort(0, len(a))
    return answer


print(smaller_after([5, 2, 6, 1]))  # [2, 1, 1, 0]
print(smaller_after([2, 2, 1]))     # [1, 1, 0]
```

任意一对位置只在第一次分属左右两段又被合并时产生贡献。再上一层时它们已经同处一侧，不会重算。总时间 $O(n\log n)$，额外空间 $O(n)$。把所有答案相加就是整列的逆序对数，可以与[第 9 篇](/blog/dsa-09-fenwick/)相互验证。
