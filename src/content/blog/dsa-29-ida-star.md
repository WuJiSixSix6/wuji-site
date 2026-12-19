---
title: 数据结构与算法 · 地狱 29｜IDA* 搜索，内存只够记一条路径时怎么办？
shortTitle: 地狱 29｜IDA* 搜索，内存只够记一条路径时怎么办？
summary: 让深度优先搜索在代价上限内反复试探。用八数码的曼哈顿距离和骑士棋盘上的错位数，推导两种不会误删最优解的下界。
pubDate: 2026-12-19T08:29:00+08:00
category: 数据结构与算法
tags: [地狱, 搜索算法, IDA*, 迭代加深, 启发式搜索, 剪枝]
---

[系列目录](/blog/dsa-00-guide/) · 29/32 · <a href="/code/dsa-29-ida-star.py" download>下载 Python 源码</a>

[上一组搜索题里的 A*](/blog/dsa-27-a-star/) 会把值得继续探索的状态都放进优先队列。棋盘局面一多，队列和距离表可能比当前路径大得多。如果只记住眼前这条路径，能否仍然保证第一次找到的解就是最短解？

先试一个简单版本。限制最多走 1 步，失败后改成 2 步、3 步，每一轮重新做深度优先搜索。这叫迭代加深。它用重复工作换取较低的存储开销。若还知道每个状态离目标至少有多远，就能提前放弃一批即使走满步数也到不了的分支。

## 用超过上限的最小值决定下一轮

记已经走过的步数为 $g$，剩余步数的非负整数下界为 $h$，每步代价为 1。若 $g+h>B$，任何经过当前路径的完整方案都超过本轮上限 $B$，立即回退。第一轮把 $B$ 设为起点的 $h$。

本轮若无解，收集所有被剪掉的 $g+h$，下一轮把 $B$ 设成其中最小的值。例如当前上限为 6，所有被挡住的值只有 8 和 10，那就不用再试 7。

为什么不会跳过最短解？设最优长度为 $D$。当 $B<D$ 时，沿某条最优路径总有一个位置第一次被挡住，因为终点的 $g+h=D$。那个位置的估计不高估，故 $B<g+h\le D$。下一轮取所有超限值的最小值，自然也不会越过 $D$。

## 模板代码 · 按路径判重，按下界剪枝

状态必须可哈希，`neighbors` 逐个产生一步能到的邻居，`estimate` 返回下界，目标处为 0。适用于有限状态、解的深度适合递归的题目。

```python
from math import inf


def ida_star(start, goal, neighbors, estimate, limit=inf):
    bound = estimate(start)
    path = {start}

    def search(u, g, bound):
        f = g + estimate(u)
        if f > bound:
            return False, f
        if u == goal:
            return True, g
        next_bound = inf
        for v in neighbors(u):
            if v in path:
                continue
            path.add(v)
            solved, value = search(v, g + 1, bound)
            path.remove(v)
            if solved:
                return True, value
            next_bound = min(next_bound, value)
        return False, next_bound

    while bound <= limit:
        solved, value = search(start, 0, bound)
        if solved:
            return value
        if value == inf:
            return -1
        bound = value
    return -1
```

在当前路径上重访同一局面会形成正代价的环，删掉这一圈只会更短。退出分支要把标记撤销，因为另一条路线可能用更少的步数抵达同一局面。若没有任何超限候选又没找到目标，说明所有简单路径都已检查完毕。

在状态大小固定、邻居逐个生成的条件下，额外空间随当前搜索深度线性增长。若分支数上界为 $b>1$，有解且最短深度为 $D$，单轮最多展开 $O(b^D)$ 个节点。下界为整数时至多做 $D+1$ 轮，搜索时间仍可能是指数级。

## 例题一 · [洛谷 P1379 八数码难题](https://www.luogu.com.cn/problem/P1379)

**题意**　输入为九位数字，0 是空格。每次和上下左右一个数字交换，求移到固定目标 `123804765` 的最少步数。原题保证可达。

**手算**　`123084765` 只需把空格右移一次。此时 8 也向左走了一格，正好到达目标布局。再看动画里的 `263814075`，初始估计为 6。第一轮所有超限分支的估计值都是 8，第二轮就把上限调到 8。

**分析**　目标按螺旋排列，不能用 `数字减一` 计算目标下标。先记录每个数字的目标行列，再把八个数字的曼哈顿距离相加。一次只移动一个数字一格，估计最多下降 1。若再加上空格的距离，手算样例就会被高估为 2。

```python
def puzzle(board):
    goal = "123804765"
    pos = {x: divmod(i, 3) for i, x in enumerate(goal)}

    def estimate(s):
        total = 0
        for i, x in enumerate(s):
            if x != "0":
                r, c = divmod(i, 3)
                a, b = pos[x]
                total += abs(r - a) + abs(c - b)
        return total

    def moves(s):
        i = s.index("0")
        r, c = divmod(i, 3)
        for x, y in [(r-1, c), (r+1, c), (r, c-1), (r, c+1)]:
            if 0 <= x < 3 and 0 <= y < 3:
                j = 3 * x + y
                a = list(s)
                a[i], a[j] = a[j], a[i]
                yield "".join(a)

    return ida_star(board, goal, moves, estimate)


print(puzzle("123084765"))  # 1
print(puzzle("123804765"))  # 0
print(puzzle("263814075"))  # 8
```

把输入保留为字符串可以避免丢掉开头的 0。每个局面最多有四个后继，除第一步外，路径集合还能排除原路返回的候选。估价只扫描九个位置。

## 例题二 · [洛谷 P2324 骑士精神](https://www.luogu.com.cn/problem/P2324)

**题意**　在五行五列的棋盘上，0、1 表示两种骑士，星号为空位。每次让一名骑士按走马规则跳进空位。对每组输入，求到指定目标的最少步数，超过 15 步返回 −1。

**手算**　目标五行如代码中的 `goal`。把左上角一行的第 2 格与中心空位对调，得到测试棋盘。两格行列差为 2 和 1，可以一步还原。

**分析**　只统计位置错误的骑士，排除空位。一步至多把一个错误的骑士放对，所以错位数是下界。预先求出空位在每一格时能交换的位置。模板的 `limit=15` 限制每轮上界，下一轮上界一旦超过 15 就结束。

```python
def knight_board(rows):
    goal = "11111" "01111" "00*11" "00001" "00000"
    adj = [[] for _ in range(25)]
    for i in range(25):
        for j in range(25):
            dr = abs(i // 5 - j // 5)
            dc = abs(i % 5 - j % 5)
            if dr * dc == 2:
                adj[i].append(j)

    def estimate(s):
        return sum(1 for x, y in zip(s, goal) if x != "*" and x != y)

    def moves(s):
        i = s.index("*")
        for j in adj[i]:
            a = list(s)
            a[i], a[j] = a[j], a[i]
            yield "".join(a)

    return ida_star("".join(rows), goal, moves, estimate, limit=15)


print(knight_board(["1*111", "01111", "00111", "00001", "00000"]))  # 1
```

每个状态至多有八种跳法，下一层会排除立即往回跳的选择。深度限制约束了内存用量，但扩展节点数仍可能很大。多组输入要逐个求解，不能共用上一局的路径标记。
