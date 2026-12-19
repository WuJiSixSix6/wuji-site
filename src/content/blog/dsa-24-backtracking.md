---
title: 数据结构与算法 · 进阶 24｜回溯与剪枝，退出分支时要还原什么？
shortTitle: 进阶 24｜回溯与剪枝，退出分支时要还原什么？
summary: 用一棵选择树生成不重复的子集，再用列和对角线约束求解 N 皇后。分清哪些分支已经算过，哪些分支注定无解。
pubDate: 2026-12-19T08:24:00+08:00
category: 数据结构与算法
tags: [进阶, 搜索算法, 回溯, 剪枝, DFS, N 皇后]
---

[系列目录](/blog/dsa-00-guide/) · 24/32 · <a href="/code/dsa-24-backtracking.py" download>下载 Python 源码</a>

从三张卡片 `[1, 1, 2]` 里选两张。挑第一张 1 和 2，或者挑第二张 1 和 2，读出来都是 `[1, 2]`。但若拿走第一张 1 就永久禁止再用 1，又会漏掉 `[1, 1]`。

回溯需要先分清两件事。**同一层**的选择决定下一步往哪条分支走，**相邻两层**的选择却会同时出现在最终答案里。去重必须知道自己正在比较哪两次选择。

## 模板代码 · 做选择，递归，再撤销

先给出“从 $n$ 个数中选 $k$ 个”的完整模板，结果不计顺序。将输入排序，让相同的值相邻。`start` 表示接下来可选的最小下标，`path` 保存已经选中的值。

```python
def combinations_unique(nums, k):
    a = sorted(nums)
    path, answers = [], []

    def visit(start):
        need = k - len(path)
        if need == 0:
            answers.append(path.copy())
            return
        for i in range(start, len(a) - need + 1):
            if i > start and a[i] == a[i - 1]:
                continue
            path.append(a[i])
            visit(i + 1)
            path.pop()

    if 0 <= k <= len(a):
        visit(0)
    return answers
```

`i > start` 表明同一层已经试过前一张相同卡片。若选靠后的那张，剩余选择只是前一种情况的子集。换到下一层，`i == start` 时就允许再选相同的值。

循环上界也有原因。从 $i$ 开始只剩 $n-i$ 张，若还要选 $need$ 张，必须有 $i\le n-need$。提前截掉不可能凑够数量的分支，就叫可行性剪枝。

> [!TIP] 把路径当作一张反复擦写的草稿纸
> `path.pop()` 会改变同一个列表。若直接把 `path` 存进答案，回溯结束时看到的可能是一堆空列表。找到答案的那一刻需要保存副本。

## 例题一 · [LeetCode 90 · 子集 II](https://leetcode.cn/problems/subsets-ii/)

**题意**　数组可以包含重复整数，求所有互不相同的子集，包含空集，输出次序不限。

**手算**　`[1,2,2]` 的结果有六个，分别为 `[]`、`[1]`、`[2]`、`[1,2]`、`[2,2]`、`[1,2,2]`。

**分析**　模板固定选择数量，原题允许每一种长度。改为进入每个递归节点时就记录当前路径，包括根上的空集。第一层选择过下标 1 的 2 后，跳过同层的第二个 2。进入下一层时，第二个 2 仍能和第一个组成 `[2,2]`。

```python
def subsetsWithDup(nums):
    a = sorted(nums)
    path, result = [], []

    def visit(start):
        result.append(path.copy())
        for i in range(start, len(a)):
            if i > start and a[i] == a[i - 1]:
                continue
            path.append(a[i])
            visit(i + 1)
            path.pop()

    visit(0)
    return result


print(subsetsWithDup([1, 2, 2]))
# [[], [1], [1, 2], [1, 2, 2], [2], [2, 2]]
```

全部元素互异时有 $2^n$ 个子集，含路径复制的最坏时间是 $O(n2^n)$。不计答案，排序副本、路径和栈共用 $O(n)$ 空间。

## 例题二 · [LeetCode 52 · N 皇后 II](https://leetcode.com/problems/n-queens-ii/)

**题意**　在 $n\times n$ 棋盘上放 $n$ 个皇后，任意两个不能同行、同列或同斜线。求所有合法摆法数，旋转或镜像后的不同布局分别计数，$1\le n\le 9$。

**手算**　$n=4$ 时有 2 种。按行记录列号，它们是 `[1, 3, 0, 2]` 和 `[2, 0, 3, 1]`。

**分析**　每行恰好一个皇后，所以深度就是行号 $r$，下一步只选列 $c$。同一条向右下方延伸的斜线上 $r-c$ 不变，另一方向则是 $r+c$ 不变。用三个集合记录已占用的列和两类斜线，一旦冲突就跳过。

例如第一行放在 `(0,1)`，第二行的 1 列被占，0 和 2 列分别被两条斜线挡住，只剩 3 列。退出这一步时必须释放三项约束，让其他分支从相同的局面开始。

```python
def queens(n):
    columns, down, up = set(), set(), set()

    def visit(r):
        if r == n:
            return 1
        total = 0
        for c in range(n):
            if c in columns or r - c in down or r + c in up:
                continue
            columns.add(c)
            down.add(r - c)
            up.add(r + c)
            total += visit(r + 1)
            columns.remove(c)
            down.remove(r - c)
            up.remove(r + c)
        return total

    return visit(0)


print(queens(4))  # 2
print(queens(3))  # 0
```

只靠列互异，完整摆法就至多有 $n!$ 种。各层部分排列总数不超过 $n!\sum_{i=0}^n 1/i!$，每个非叶节点还会试遍 $n$ 列。按集合操作平均常数时间计，宽松上界为 $O(n\cdot n!)$，搜索栈和集合共占 $O(n)$ 空间。

[岛屿搜索](/blog/dsa-19-dfs/)里已经访问的格子从此不用再看。皇后题里的列只在当前分支被占用。判断一个标记该不该撤销，先说清它描述的是整场搜索，还是眼前的这条路径。
