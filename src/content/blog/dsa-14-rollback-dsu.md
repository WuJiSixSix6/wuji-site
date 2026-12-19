---
title: 数据结构与算法 · 地狱 14｜可回滚并查集，道路拆了还能查连通吗？
shortTitle: 地狱 14｜可回滚并查集，道路拆了还能查连通吗？
summary: 把每条路的使用期挂到时间线段树上，进入一个时间段就合并，离开时撤销。先回答洞穴是否连通，再看只有删点时怎样倒序恢复整张图。
pubDate: 2026-12-19T08:14:00+08:00
category: 数据结构与算法
tags: [地狱, 离线算法, 可回滚并查集, 线段树, 动态连通性]
---

[系列目录](/blog/dsa-00-guide/) · 14/32 · <a href="/code/dsa-14-rollback-dsu.py" download>下载 Python 源码</a>

先修 0 到 1，再修 1 到 2，最后修 0 到 2。[普通并查集](/blog/dsa-06-union-find/)会把第三条路判为多余。接着拆掉 1 到 2，三个点仍然连通。可如果照着第二次合并的记录直接撤销，2 就被错误地分了出去。

问题出在撤销顺序。第三条路原先没改变并查集，第二条路消失后，它却变得重要了。能否重新安排计算顺序，让每次撤销都只需要撤销最近的操作？

## 沿时间分治，让添加和撤销配对

假设事先拿到了全部 $q$ 条操作，第 $t$ 个叶子表示执行时刻 $t$ 的操作后的图。道路在时刻 $a$ 加入、$b$ 删除，就在 $[a,b)$ 内有效。没被删除的边一直有效到 $q$。

给时间轴建一棵[线段树](/blog/dsa-10-segment-tree/)。把有效区间拆成若干个恰好被完整覆盖的节点。例如时间范围是 $[0,8)$，一条边只在 $[1,6)$ 有效，它会挂在 $[1,2)$、$[2,4)$、$[4,6)$ 三处。

深度优先遍历这棵树时，每个节点做三件事。

1. 记住并查集的历史栈长度，再加入挂在本节点的边。
2. 若是叶子就回答查询，否则先后处理左右孩子。
3. 把历史栈退到刚才的长度，恢复进入这个节点前的图的连通关系。

一条边的有效区间由互不相交的节点拼成。对任意时刻 $t$，根到叶子的路径恰好遇到每条有效边一次，无效的边一次也不会遇到。这就是叶子处答案正确的原因。

## 模板代码 · 只记录真正发生的合并

为了让每次成功合并只修改常数个位置，保留按大小合并，去掉路径压缩。查根至多走 $O(\log n)$ 步。顺便维护一个量 `pairs`，表示能互相到达的无序点对数。

```python
class RollbackDSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n
        self.history = []
        self.pairs = 0

    def find(self, x):
        while x != self.parent[x]:
            x = self.parent[x]
        return x

    def union(self, a, b):
        a, b = self.find(a), self.find(b)
        if a == b:
            return
        if self.size[a] < self.size[b]:
            a, b = b, a
        self.history.append((a, b))
        self.pairs += self.size[a] * self.size[b]
        self.parent[b] = a
        self.size[a] += self.size[b]

    def rollback(self, mark):
        while len(self.history) > mark:
            a, b = self.history.pop()
            self.parent[b] = b
            self.size[a] -= self.size[b]
            self.pairs -= self.size[a] * self.size[b]
```

为什么只记两个根就够？被挂起的根 `b` 不再作为根参与合并，自己的 `size[b]` 保持原值。后发生的合并又会先撤销，所以退到这一条时，从 `size[a]` 减掉 `size[b]` 就能精确恢复。恢复点按历史长度记录，合并失败无需压入占位符。

还能用 `pairs` 检查撤销是否正确。大小为 2 和 3 的两组连通后，每一边都能与另一边的所有点配对，新增 $2\times3=6$ 对。撤销时先恢复两组的大小，再减去同样的乘积。若只关心两点是否连通，可以省去这个字段。

### 在时间树上安排每条边

操作从 0 编号。无向边用排过序的端点作键，重复添加表示多条平行边，每次删除一条仍存在的边。除 `add`、`del` 外的操作都交给查询函数 `answer`。

```python
def offline(n, ops, answer):
    q = len(ops)
    if not q:
        return []
    buckets = [[] for _ in range(4 * q)]
    active = {}
    dsu = RollbackDSU(n)
    result = []

    def place(p, l, r, start, end, edge):
        if end <= l or r <= start:
            return
        if start <= l and r <= end:
            buckets[p].append(edge)
            return
        m = (l + r) // 2
        place(2 * p, l, m, start, end, edge)
        place(2 * p + 1, m, r, start, end, edge)

    for t, op in enumerate(ops):
        if op[0] in ("add", "del"):
            edge = tuple(sorted(op[1:]))
            if op[0] == "add":
                active.setdefault(edge, []).append(t)
            else:
                start = active[edge].pop()
                place(1, 0, q, start, t, edge)
    for edge, starts in active.items():
        for start in starts:
            place(1, 0, q, start, q, edge)

    def visit(p, l, r):
        mark = len(dsu.history)
        for u, v in buckets[p]:
            dsu.union(u, v)
        if r - l == 1:
            if ops[l][0] not in ("add", "del"):
                result.append(answer(dsu, ops[l]))
        else:
            m = (l + r) // 2
            visit(2 * p, l, m)
            visit(2 * p + 1, m, r)
        dsu.rollback(mark)

    visit(1, 0, q)
    return result
```

每个有效区间存入 $O(\log(q+1))$ 个桶，每次入桶对应一次尝试合并。对这套时间树算法，期望总时间上界为 $O(n+q\log(q+1)\log(n+1))$，空间为 $O(n+q\log(q+1))$。一条根到叶路径上的成功合并至多 $n-1$ 次。

## 例题一 · [洛谷 P2147 洞穴勘测](https://www.luogu.com.cn/problem/P2147)

**题意**　洞穴从 1 编号，最初没有通道。`Connect` 添边，`Destroy` 删边，`Query` 询问两洞穴能否互达，输出 `Yes` 或 `No`。原题保证任意时刻图都是森林。

**手算**　先接通 1 与 2、2 与 3，询问 1 和 3 得 `Yes`。拆掉 2 与 3 再询问，结果是 `No`。

**分析**　开头的三角形说明一般图的删边难点，原题的森林中不出现环。仍可离线拆分有效时间。第一条边有效于 $[0,5)$，第二条有效于 $[1,3)$。时刻 2 的路径上两条边都已合并，时刻 4 只有第一条。输入端点减一，命令换成模板接受的名称即可。

```python
def caves(n, commands):
    names = {"Connect": "add", "Destroy": "del", "Query": "ask"}
    ops = [(names[op], u - 1, v - 1) for op, u, v in commands]

    def ask(dsu, op):
        return "Yes" if dsu.find(op[1]) == dsu.find(op[2]) else "No"

    return offline(n, ops, ask)


commands = [("Connect", 1, 2), ("Connect", 2, 3), ("Query", 1, 3),
            ("Destroy", 3, 2), ("Query", 1, 3)]
print(caves(3, commands))  # ['Yes', 'No']
```

每次询问只需两次查根，$O(\log(n+1))$。本题允许读完指令再按序输出。如果每条操作依赖上一条答案，无法事先确定删边时刻，这种离线做法就不能直接使用。

## 例题二 · [洛谷 P1197 星球大战](https://www.luogu.com.cn/problem/P1197)

**题意**　给出一张从 0 编号的无向图，以及依次被摧毁的互不重复的星球。输出最初和每次摧毁之后剩余星球的连通块数。

**手算**　星球排成 `0—1—2—3`，依次摧毁 1、2，答案为 `[1,2,2]`。摧毁 1 后，0 与 2、3 分离。再摧毁 2，只剩两个孤立点。

**分析**　题目只有删除。把时间倒过来，每次就只需添加一个点及它与现有点的边，不必维护时间树。每恢复一个点先让连通块数加 1，再针对每次成功合并减 1。模板的历史栈只在合并成功时增长，因此成功合并总数等于栈长，连通块数等于活跃点数减去栈长。

```python
def planets(n, edges, destroyed):
    graph = [[] for _ in range(n)]
    alive = [True] * n
    for u in destroyed:
        alive[u] = False
    dsu = RollbackDSU(n)
    for u, v in edges:
        graph[u].append(v)
        graph[v].append(u)
        if alive[u] and alive[v]:
            dsu.union(u, v)
    count = n - len(destroyed)
    result = [count - len(dsu.history)]
    for u in reversed(destroyed):
        alive[u] = True
        count += 1
        for v in graph[u]:
            if alive[v]:
                dsu.union(u, v)
        result.append(count - len(dsu.history))
    return result[::-1]


print(planets(4, [(0, 1), (1, 2), (2, 3)], [1, 2]))  # [1, 2, 2]
```

若有 $m$ 条边，时间 $O(n+m\log(n+1))$，空间 $O(n+m)$。逆序只加不删时还可以换用普通并查集，并单独记录成功合并次数。
