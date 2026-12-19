---
title: 数据结构与算法 · 地狱 32｜斜率优化 DP，怎样跳过不会再赢的决策？
shortTitle: 地狱 32｜斜率优化 DP，哪些决策可以删掉？
summary: 把平方费用拆成一组直线，用交点判断谁还有机会成为最优解。利用斜率与查询顺序的单调性，把两道平方时间的动态规划降到线性。
pubDate: 2026-12-19T08:32:00+08:00
category: 数据结构与算法
tags: [地狱, 动态规划, 斜率优化, 凸包, 单调队列]
---

[系列目录](/blog/dsa-00-guide/) · 32/32 · <a href="/code/dsa-32-convex-hull-dp.py" download>下载 Python 源码</a>

一列货物必须按顺序分批，每批收一笔固定费用 $C$，另加整批重量的平方。一次运得太多，平方项很贵。分得太细，固定费用又会累积。最后一批应该从哪里开始？

记 $S_i$ 为前 $i$ 件货物的总重量，$dp_i$ 为运完前 $i$ 件的最低费用。最后一批从第 $j+1$ 件到第 $i$ 件，枚举分界点就有

$$
dp_i=\min_{0\le j<i}\{dp_j+(S_i-S_j)^2+C\}
$$

直接实现需要枚举约 $n^2/2$ 对下标。先别急着优化循环，把和当前查询有关的项提出来。

$$
dp_i=S_i^2+C+\min_{j<i}
\{(-2S_j)S_i+(dp_j+S_j^2)\}
$$

现在每个旧决策 $j$ 都提供了一条直线，斜率 $m_j=-2S_j$，截距 $b_j=dp_j+S_j^2$。求 $dp_i$ 时只需在 $x=S_i$ 处找最低的那条。货物重量非负，所以直线按斜率不增的顺序加入，查询点按横坐标不减的顺序出现。

## 队头和队尾分别删什么

先看三条线 $A=0$、$B=-2x+6$、$C=-4x+8$。$B$ 要到 $x=3$ 才能追上 $A$，而 $C$ 在 $x=1$ 就追上了 $B$。等 $B$ 有机会胜过 $A$ 时，$C$ 早已更低。于是 $B$ 可以永久删除。

一般地，设三条线的斜率满足 $m_A>m_B>m_C$。若 $A,B$ 的交点不早于 $B,C$ 的交点，则 $B$ 没有单独最优的区间。用正数分母交叉相乘，避免浮点误差。

$$
(b_B-b_A)(m_B-m_C)
\ge (b_C-b_B)(m_A-m_B)
$$

这是**队尾**的删除条件。反复去掉中间这条线，剩下的相邻交点就严格递增。

到了**队头**，若第二条线在当前 $x$ 已经不高于第一条，之后它的斜率又更小，第一条就再也赢不了。因为查询只往右走，可以放心弹出第一条。交点有序保证一旦第二条还赢不了第一条，更后面的线也赢不了。

## 模板代码 · 递减斜率，递增查询，取最小值

下面允许相等的斜率和查询点。斜率相同只保留截距较小的那条，先处理这一步，交点判断的分母就一定为正。查询前至少要加入一条直线。

```python
from collections import deque


class MinHull:
    def __init__(self):
        self.lines = deque()

    def add(self, m, b):
        q = self.lines
        if q and q[-1][0] == m:
            if q[-1][1] <= b:
                return
            q.pop()
        while len(q) >= 2:
            ma, ba = q[-2]
            mb, bb = q[-1]
            if (bb - ba) * (mb - m) < (b - bb) * (ma - mb):
                break
            q.pop()
        q.append((m, b))

    def query(self, x):
        q = self.lines

        def value(line):
            m, b = line
            return m * x + b

        while len(q) >= 2 and value(q[1]) <= value(q[0]):
            q.popleft()
        return value(q[0])
```

每条线进队一次，至多从队头或队尾离开一次，$n$ 次插入与 $q$ 次查询总时间 $O(n+q)$，最坏空间 $O(n)$。这里按整数运算为常数成本估算。使用定长整数语言时，尤其要留意交叉乘积的范围。

## 例题一 · [洛谷 P3195 玩具装箱](https://www.luogu.com.cn/problem/P3195)

**题意**　按编号把玩具划分为若干连续非空箱子。相邻玩具之间加一个单位的填充物，一箱实际长度为 $x$ 时费用为 $(x-L)^2$。可以超过 $L$，求最小总费用。

**手算**　玩具长度 `[2,2,3]`，$L=5$。前两件装一箱，长度 $2+1+2=5$，第三件单独一箱，费用 $0+4=4$。

**分析**　和开头的简化推导相比，原题还要计算间隔。定义 $S_i=\sum_{t=1}^i(C_t+1)$，第 $j+1$ 到第 $i$ 件共占 $S_i-S_j-1$。每箱末尾不需要填充物。令 $X_i=S_i-L-1$，展开后得到

$$
dp_i=X_i^2+\min_{j<i}\{-2S_jX_i+dp_j+S_j^2\}
$$

初始 $S_0=dp_0=0$，加入直线 $y=0$。查询横坐标可以为负，但始终递增。新直线的斜率不断减小，正好符合模板。

```python
def pack_toys(lengths, target):
    hull = MinHull()
    hull.add(0, 0)
    total = cost = 0
    for length in lengths:
        total += length + 1
        x = total - target - 1
        cost = x * x + hull.query(x)
        hull.add(-2 * total, cost + total * total)
    return cost


print(pack_toys([2, 2, 3], 5))  # 4
```

每轮先查询、后插入，保证箱子非空。总时间和最坏空间均为 $O(n)$。把每件长度加 1 后，别忘了在查询时扣回箱尾多算的那一个单位。

## 例题二 · [洛谷 P2120 仓库建设](https://www.luogu.com.cn/problem/P2120)

**题意**　工厂按从山顶到山脚的顺序给出位置 $x_i$、产品数量 $p_i$ 和建仓费用 $c_i$。产品只能留在本厂仓库或运往下方仓库，每件每单位距离收费 1。求总费用最小值。

**手算**　三个工厂分别为 `(0,2,3)`、`(3,1,8)`、`(6,1,4)`。在第一、三厂建仓，第二厂的一件产品下运 3 个单位，费用为 $3+4+3=10$。

**分析**　给定仓库位置后，每件产品只需运到最近的下游仓库。定义 $P_i=\sum_{t\le i}p_t$、$Q_i=\sum_{t\le i}p_t x_t$。若上一座仓库在 $j$，由第 $i$ 座仓库接收的货物运费为 $x_i(P_i-P_j)-(Q_i-Q_j)$。令 $dp_i$ 为已安置前 $i$ 厂产品、并在 $i$ 建仓的最低费用。

$$
dp_i=c_i+x_iP_i-Q_i+\min_{j<i}(-P_jx_i+dp_j+Q_j)
$$

以虚拟前驱 0 表示第一次建仓。产量可能为零，若最后几个工厂无货，最后一批货仍可运到更下方成本较低的空厂建仓。应在最后一座有货工厂及其下游的所有候选中取最小值。每遇到新产量时重置答案，后续空厂继续尝试改进。

```python
def warehouses(factories):
    hull = MinHull()
    hull.add(0, 0)
    quantity = weighted = answer = 0
    for x, p, c in factories:
        quantity += p
        weighted += p * x
        cost = c + x * quantity - weighted + hull.query(x)
        answer = cost if p else min(answer, cost)
        hull.add(-quantity, cost + weighted)
    return answer


print(warehouses([(0, 2, 3), (3, 1, 8), (6, 1, 4)]))  # 10
print(warehouses([(0, 1, 8), (2, 0, 1)]))              # 3
```

位置递增、累计产量不减，查询点和斜率恰好满足模板条件。零产量会产生相同斜率，只保留截距更低的直线。总时间和最坏额外空间 $O(n)$，全部工厂都没有货时答案是 0。
