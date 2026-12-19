---
title: 数据结构与算法 · 困难 26｜双向 BFS，从两端出发在哪儿相遇？
shortTitle: 困难 26｜双向 BFS，从两端出发在哪儿相遇？
summary: 当起点、终点都已知，给两边各留一张距离表。用四位转盘锁和单词接龙，验证相遇时如何计算步数，以及什么时候需要再加一。
pubDate: 2026-12-19T08:26:00+08:00
category: 数据结构与算法
tags: [困难, 搜索算法, 双向 BFS, 图论, 最短路]
---

[系列目录](/blog/dsa-00-guide/) · 26/32 · <a href="/code/dsa-26-bidirectional-bfs.py" download>下载 Python 源码</a>

从一个词出发，每次改一个字母，要改几次才能到达另一个词？如果每个词都有许多邻居，单向 BFS 很可能先访问大量离起点近、离终点很远的词。既然知道终点，可以让终点也派出一支搜索队伍。

若每个状态平均能扩出 $b$ 个新状态，目标深度为 $d$，树形展开到深度 $d$ 大约要看 $b^d$ 个状态。理想情况下，两边各扩展到一半，只需约 $2b^{d/2}$ 个。这是帮助判断是否值得尝试的估算，遇到长链或大量重复边，节省会小得多。

## 两端各保留完整的一层

一侧的距离表记下从起点走到各点的步数，另一侧记下从各点走到终点的步数。两侧都遵守 [BFS](/blog/dsa-05-bfs/) 的分层顺序。每次可以选当前层较小的一侧，但必须一口气扩展完这一层。

设两侧已经发现了距离分别不超过 $a$ 和 $b$ 的所有点，且两张表尚无交集。若存在长度不超过 $a+b$ 的路径，在这条路径上就能找到一个点，离起点不超过 $a$，离终点不超过 $b$，两张表早就相交了。

所以下一轮从深度 $a$ 扩到 $a+1$，若遇到另一侧记录过的点，拼出的路径至多长 $a+1+b$。它又必须大于 $a+b$，于是恰好是最短路。

## 模板代码 · 把扩展方向和距离表一起换

输入的每一步代价均为 1。`forward(u)` 列出从 $u$ 可以走到的点。`backward(v)` 列出一步能到 $v$ 的点。无向图上两个函数相同。

```python
def bidirectional(start, goal, forward, backward=None):
    if start == goal:
        return 0
    if backward is None:
        backward = forward
    left, right = {start}, {goal}
    dl, dr = {start: 0}, {goal: 0}
    while left and right:
        if len(left) > len(right):
            left, right = right, left
            dl, dr = dr, dl
            forward, backward = backward, forward
        layer = set()
        for u in left:
            for v in forward(u):
                if v in dl:
                    continue
                dl[v] = dl[u] + 1
                if v in dr:
                    return dl[v] + dr[v]
                layer.add(v)
        left = layer
    return -1
```

`layer` 单独存放下轮的点，避免还没处理完本层就越过下一层。相遇时上面的距离论证已经成立，因此可以立刻返回。只有没相遇才需要完成整层再决定是否换向。

每个方向至多各访问一次所有点和边。按邻接表和平均常数时间的字典操作计算，最坏搜索范围对应 $O(V+E)$ 时间、$O(V)$ 额外空间，不含反向图。

## 例题一 · [LeetCode 752 · 打开转盘锁](https://leetcode.cn/problems/open-the-lock/)

**题意**　四位转盘锁从 `0000` 开始，每步将一个拨轮前进或后退一格，9 和 0 相邻。不能停在死亡数字上。求到目标的最少步数，不可达返回 −1。

**手算**　目标 `0002`，死亡数字只有 `0001`。可以走 `0000 → 0010 → 0011 → 0012 → 0002`，答案为 4。

**分析**　两步直达必须经过 `0001`，绕行至少还要多转一位再转回去。每步都能反转，两边可以共用邻居函数。起点若已经锁死，要在调用模板之前排除，否则起点等于终点时会误报成功。

```python
def openLock(deadends, target):
    blocked = set(deadends)
    if "0000" in blocked or target in blocked:
        return -1

    def moves(s):
        for i in range(4):
            for delta in (-1, 1):
                digit = str((int(s[i]) + delta) % 10)
                v = s[:i] + digit + s[i+1:]
                if v not in blocked:
                    yield v

    return bidirectional("0000", target, moves)


print(openLock(["0001"], "0002"))  # 4
print(openLock(["0000"], "9000"))  # -1
```

共有 $10^4$ 种状态，每个状态至多八个邻居。设实际访问了 $V$ 个状态、死亡数字有 $D$ 个，处理四位字符串时预计耗时 $O(8V+D)$，空间 $O(V+D)$。

## 例题二 · [LeetCode 127 · 单词接龙](https://leetcode.cn/problems/word-ladder/)

**题意**　每次只改一个字母，从起始词变到目标词。除起始词外每个词都必须属于给定字典。求最短转换序列包含的**单词数**，无解返回 0。

**手算**　起点 `cat`，终点 `dog`，词表 `["cot","cog","dog","dot"]`。`cat → cot → cog → dog` 用 3 次替换，共 4 个单词。

**分析**　目标必须先在字典中。起始词允许不在字典里，反向搜索仍需能发现它，所以检查目标后再把起始词补进集合。把合法单词作为顶点，改一个字符得到相邻顶点。模板返回边数，最后加 1 才是词数。失败时模板给出 −1，正好变为 0。

```python
from string import ascii_lowercase


def ladderLength(beginWord, endWord, wordList):
    words = set(wordList)
    if endWord not in words:
        return 0
    words.add(beginWord)

    def changes(word):
        for i, old in enumerate(word):
            for ch in ascii_lowercase:
                if ch == old:
                    continue
                v = word[:i] + ch + word[i+1:]
                if v in words:
                    yield v

    return bidirectional(beginWord, endWord, changes) + 1


print(ladderLength("cat", "dog", ["cot", "cog", "dog", "dot"]))  # 4
```

设有 $N$ 个词、词长为 $L$。每次扩展检查 $25L$ 个候选，Python 切片拼接与首次计算哈希各花 $O(L)$，期望时间上界 $O(26NL^2)$，字符串和搜索表占 $O(NL)$ 空间。
