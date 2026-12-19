---
title: 数据结构与算法 · 地狱 16｜最大流与最小割，怎样给已经分配的任务换人？
shortTitle: 地狱 16｜网络流，分好的任务怎么换人？
summary: 先让反向边修正一次错误的匹配，再用 Dinic 的分层图批量增广。最后把用户和中转站之间的依赖关系写成容量，求出净收益最大的选择。
pubDate: 2026-12-19T08:16:00+08:00
category: 数据结构与算法
tags: [地狱, 网络流, Dinic, 二分图匹配, 最小割]
---

[系列目录](/blog/dsa-00-guide/) · 16/32 · <a href="/code/dsa-16-max-flow.py" download>下载 Python 源码</a>

甲会排版和校对，乙只会排版。两个人各接一项工作。如果先把排版交给甲，乙就闲下来了。理想的安排要让乙接手排版，甲改做校对。

这个小例子里最有价值的动作是**撤销一部分已经做出的决定**。网络流给这个动作安排了一条专门的边。有了它，算法就可以先尝试一条可行的分配，再沿着新的路径逐步修正。

## 能再送多少，又能撤回多少

给一张有向图，选源点 $s$ 和汇点 $t$。每条边有非负容量，流量不能超过容量。除源汇外，每个点都要满足流入量等于流出量。最大流求的是从源点净送到汇点的最大总量。

一条容量为 $c$、当前流量为 $f$ 的边，在**残量网络**里对应两个方向。

| 方向 | 剩余容量 | 含义 |
| --- | --- | --- |
| $u\to v$ | $c-f$ | 可以再送的量 |
| $v\to u$ | $f$ | 可以撤回的量 |

沿剩余容量均为正的路径从源走到汇，就能增大总流量。这叫增广。能增加多少由路径上最小的剩余容量决定。沿路径每走一条边，扣减它的剩余容量，同时给配对的反向边加上等量。

以分工为例，先走 `源 → 甲 → 排版 → 汇`，送出 1 单位。在残量图中，下一条路就能走 `源 → 乙 → 排版 → 甲 → 校对 → 汇`。中间的 `排版 → 甲` 正好撤销了旧安排，总流量从 1 变成 2。

## Dinic 怎样组织一轮增广

每轮先用 [BFS](/blog/dsa-05-bfs/) 沿正剩余容量的边计算从源点出发的最少边数 `level`。随后只沿层数恰好增加 1 的边做深度优先搜索，直到分层图中所有源汇路径都被至少一条饱和边截断，这一轮就得到了阻塞流。

同一轮里，新增加的反向容量只通向上一层。若某条边已经用尽，或从它出发无法再走到汇点，这一轮都不用重新检查它。用 `cur[u]` 记住节点 $u$ 下一条还值得尝试的边，这叫当前弧优化。

## 模板代码 · 成对保存残量边

节点从 0 开始，源汇必须不同。容量为非负整数，忽略不影响答案的自环。每个边对象为 `[终点, 反向边下标, 剩余容量]`。即使输入里两点间原本就有双向边，也要为每一条输入边单独建一对。

```python
from collections import deque


class Dinic:
    def __init__(self, n):
        self.g = [[] for _ in range(n)]

    def add(self, u, v, cap):
        if u == v:
            return
        forward = [v, len(self.g[v]), cap]
        backward = [u, len(self.g[u]), 0]
        self.g[u].append(forward)
        self.g[v].append(backward)

    def levels(self, s):
        level = [-1] * len(self.g)
        level[s] = 0
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v, _, cap in self.g[u]:
                if cap > 0 and level[v] == -1:
                    level[v] = level[u] + 1
                    queue.append(v)
        return level

    def max_flow(self, s, t):
        if s == t:
            raise ValueError("源点与汇点必须不同")
        flow = 0
        limit = sum(edge[2] for edge in self.g[s])

        def send(u, available, level, cur):
            if u == t:
                return available
            while cur[u] < len(self.g[u]):
                edge = self.g[u][cur[u]]
                v, rev, cap = edge
                if cap > 0 and level[v] == level[u] + 1:
                    pushed = send(v, min(available, cap), level, cur)
                    if pushed:
                        edge[2] -= pushed
                        self.g[v][rev][2] += pushed
                        return pushed
                cur[u] += 1
            return 0

        while True:
            level = self.levels(s)
            if level[t] == -1:
                return flow
            cur = [0] * len(self.g)
            while True:
                pushed = send(s, limit, level, cur)
                if not pushed:
                    break
                flow += pushed
```

成功送出流量时 `cur[u]` 保持原位，因为这条边可能还有余量。下一轮重建分层图后，要把全部游标归零。`max_flow` 会原地修改残量图，在同一图上再次调用只返回还能增加的流量。

一轮之内，每条失效的边只被游标跳过一次，每次成功增广至少耗尽一条分层边，路径长至多 $V-1$。因此阻塞流可在 $O(VE)$ 时间内求出。轮次之间最短增广路严格变长，因为原先的最短路都被阻断，而新出现的反向边只会走向更浅的一层。一般图的总时间上界为 $O(V^2E)$，存储为 $O(V+E)$。

> [!NOTE] 递归深度
> 以下是教学用的递归增广版本。大图的增广路可能超过 Python 默认递归深度，提交时需按评测环境改用显式栈或合理配置递归限制。

## 例题一 · [洛谷 P3386 二分图最大匹配](https://www.luogu.com.cn/problem/P3386)

**题意**　给定左右两侧点数 $n,m$ 与允许的配对边，求最多能选多少条两端都不重复的边。左右两侧分别从 1 编号，输入可能有重边。

**手算**　两侧各两个点，边为 `[(1,1),(1,2),(2,1)]`，答案是 2。左侧 1 匹配右侧 2，左侧 2 匹配右侧 1。

**分析**　从源点向左侧各连一条容量 1 的边，每条配对边容量也为 1，右侧再各接一条容量 1 的边到汇点。整数增广保证流量只取 0 或 1，两端容量限制保证同一个点不会被用两次。每组合法匹配都能送出等量的流，因此最大流就是最大匹配数。

```python
def matching(n, m, edges):
    s, t = 0, n + m + 1
    net = Dinic(t + 1)
    for u in range(1, n + 1):
        net.add(s, u, 1)
    for v in range(1, m + 1):
        net.add(n + v, t, 1)
    for u, v in edges:
        net.add(u, n + v, 1)
    return net.max_flow(s, t)


print(matching(2, 2, [(1, 1), (1, 2), (2, 1)]))  # 2
print(matching(1, 1, [(1, 1), (1, 1)]))          # 1
```

建图后有 $n+m+2$ 个点和 $n+m+e$ 条原边。第一组测试必须允许先匹配的点换人，第二组则检查重边会不会突破两侧的容量限制。

## 例题二 · [洛谷 P4174 最大获利](https://www.luogu.com.cn/problem/P4174)

**题意**　建设每座中转站需要付一次成本。一组用户只有在指定的两座站都建好时才能产生收益。决定建哪些站，使总收益减建站成本最大，输出这一个数。

**手算**　三座站成本分别为 5、4、5。用户群 A 使用 1、2 号站，收益 8。用户群 B 使用 2、3 号站，收益也是 8。单独服务任一群都亏 1，一起服务却能共用 2 号站，净赚 $16-14=2$。

**分析**　不妨先假设能拿到全部 16 的收益，再算最少要扣掉多少。扣款有两种来源，放弃用户群会失去收益，选择中转站则会产生建站成本。一次图上的切割恰好可以同时表达这两个决定。

### 从最大流读出最小割

把点分为源侧和汇侧，从源侧指向汇侧的原边容量之和就是割容量。净流量不可能超过它。最大流结束后，从源点沿正残量边能到达的点组成源侧。这时所有正向跨割边都已满载，反向跨回来的原边流量为零，否则残量图仍能向外走。因此此割容量等于流量，二者同时最优。

### 用割表示失去的收益与支付的成本

放在源侧表示选择。源点向用户群连容量为收益的边，放弃一群就损失这笔收益。站点向汇点连容量为建站成本的边，选中它就必须支付。每个用户群再向需要的两个站各连一条容量为总收益 $P+1$ 的边。全部放弃的割只值 $P$，所以最小割绝不会选了用户群却不选必需的站。

```python
def max_profit(costs, customers):
    n, m = len(costs), len(customers)
    s, t = 0, n + m + 1
    net = Dinic(t + 1)
    total = sum(gain for a, b, gain in customers)
    for station, cost in enumerate(costs, 1):
        net.add(station, t, cost)
    for i, customer in enumerate(customers, n + 1):
        a, b, gain = customer
        net.add(s, i, gain)
        net.add(i, a, total + 1)
        net.add(i, b, total + 1)
    return total - net.max_flow(s, t)


print(max_profit([5, 4, 5], [(1, 2, 8), (2, 3, 8)]))  # 2
```

割的代价就是放弃的收益加实际支付的建站费，用总收益减去最小割即可。$n$ 座站、$m$ 个用户群共建 $n+m+2$ 个点与 $n+3m$ 条原边。这类依赖选择问题也叫最大权闭合子图。
