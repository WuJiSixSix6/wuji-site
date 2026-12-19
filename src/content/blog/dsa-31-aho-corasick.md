---
title: 数据结构与算法 · 地狱 31｜AC 自动机，一趟扫描匹配整张词表
shortTitle: 地狱 31｜AC 自动机，一趟扫描匹配整张词表
summary: 把多条模式串放进前缀树，再沿失配指针复用后缀。统计每个词出现几次，接着用补集数出至少包含一个单词的字符串。
pubDate: 2026-12-19T08:31:00+08:00
category: 数据结构与算法
tags: [地狱, 字符串算法, AC 自动机, Trie, 多模式匹配, 动态规划]
---

[系列目录](/blog/dsa-00-guide/) · 31/32 · <a href="/code/dsa-31-aho-corasick.py" download>下载 Python 源码</a>

在 `ushers` 中同时找 `he`、`she`、`his`、`hers`。读到第 4 个字母 `e` 时，刚刚读完的 `she` 命中了，后缀 `he` 也命中了。接着读 `r`，还有机会沿着 `he` 继续匹配 `hers`。

对每个词各跑一次 [KMP](/blog/kmp-01-intuition-and-prefix-function/)，文本就得扫描四遍。词表变大后，希望一次维护所有词的匹配进度。AC 自动机把可以共享的前缀放在同一个节点上，再用失配指针把后缀关系连起来。

## 从前缀树到失配指针

先把模式串逐个插入前缀树（Trie）。根代表空串，根到节点的路径拼成一个前缀。`he`、`his` 和 `hers` 可以共用第一个 `h`，`he` 的终点同时还是 `hers` 的中间节点。

每读完一个字符，当前节点代表**已读文本的最长后缀，且这个后缀也是词表的某个前缀**。节点 $u$ 的 `fail[u]` 指向它的最长真后缀中仍在树里的那个节点。沿这条链走，能找到所有更短的候选。

| 读完的文本 | 当前节点 | 顺着失配链还能看到 |
| --- | --- | --- |
| `us` | `s` | 根 |
| `ush` | `sh` | `h`、根 |
| `ushe` | `she` | `he`、根 |
| `usher` | `her` | 根 |
| `ushers` | `hers` | `s`、根 |

若 $u$ 有字符 $c$ 对应的孩子 $v$，则 $v$ 的失配指针可以从 $u$ 的失配节点再读一个 $c$ 得到。根的直接孩子例外，它们的失配指针统一指向根。若没有这样的孩子，就直接沿用失配节点读 $c$ 的结果。按深度从浅到深构造，所有依赖都已经算好。

## 模板代码 · 按层补全转移

输入为非空模式串列表和一个无重复字符的有限字母表。每个模式都必须只含表内字符。根编号为 0，`ends` 按输入顺序记录每个词的终点，重复词可以共享同一个终点。

```python
from collections import deque


def automaton(words, alphabet):
    go = [{}]
    ends = []
    for word in words:
        u = 0
        for ch in word:
            if ch not in go[u]:
                go[u][ch] = len(go)
                go.append({})
            u = go[u][ch]
        ends.append(u)

    fail = [0] * len(go)
    queue = deque(go[0].values())
    for ch in alphabet:
        go[0].setdefault(ch, 0)
    order = [0]
    while queue:
        u = queue.popleft()
        order.append(u)
        for ch in alphabet:
            fallback = go[fail[u]][ch]
            if ch in go[u]:
                v = go[u][ch]
                fail[v] = fallback
                queue.append(v)
            else:
                go[u][ch] = fallback
    return go, fail, order, ends
```

先把根的真实孩子放入队列，再给缺失字符补上回到根的转移。若顺序反过来，会把根的自环也塞进队列。`order` 保留了由浅到深的处理顺序，后面两题会分别沿两个方向使用它。

设模式总长度为 $L$，节点数为 $S\le L+1$，字母表大小为 $\sigma$，词数为 $p$。按字典操作平均常数时间计，建表耗时 $O(L+S\sigma)$，空间 $O(S\sigma+p)$。这里把所有转移都补齐，适合较小的固定字母表。

## 例题一 · [洛谷 P5357 AC 自动机](https://www.luogu.com.cn/problem/P5357)

**题意**　给出若干非空小写英文模式串和一段小写英文文本，按输入顺序返回各词的出现次数。重叠出现也计数。

**手算**　词表 `["a", "aa", "aaa", "aa"]`，文本 `"aaaa"`，答案为 `[4, 3, 2, 3]`。

**分析**　每读一个字母，只给当前最长匹配的节点记一次访问。四次到达的节点依次为 `a`、`aa`、`aaa`、`aaa`，直接访问次数为 1、1、2。每次访问 `aaa` 也必然出现了 `aa`。倒着遍历构造顺序，把次数向失配指针累加，`aa` 变成 3，再把 3 加给 `a`，得到 4。

```python
from string import ascii_lowercase


def occurrences(words, text):
    go, fail, order, ends = automaton(words, ascii_lowercase)
    visits = [0] * len(go)
    u = 0
    for ch in text:
        u = go[u].get(ch, 0)
        visits[u] += 1
    for v in reversed(order[1:]):
        visits[fail[v]] += visits[v]
    return [visits[v] for v in ends]


print(occurrences(["a", "aa", "aaa", "aa"], "aaaa"))   # [4, 3, 2, 3]
print(occurrences(["he", "she", "his", "hers"], "ushers"))
# [1, 1, 0, 1]
```

每个位置对失配链上的每个前缀贡献一次，倒序汇总让贡献从长串逐级传到短串。建表后扫描长度 $n$ 的文本并返回结果只需期望 $O(n+S+p)$ 时间。即使模式都是连续的 `a`，也无需在每读一个字母时重走整条失配链。

## 例题二 · [洛谷 P4052 文本生成器](https://www.luogu.com.cn/problem/P4052)

**题意**　由 26 个大写英文字母组成长度为 $m$ 的文本，问其中至少含有一个给定单词的文本有多少种，对 10007 取余。

**手算**　词表为 `["A","BC"]`，长度为 2。含 A 的字符串有 $26+26-1=51$ 个，再加单独的 `BC`，答案为 52。

**分析**　直接把各个词的出现情况相加会重复统计。先数没有命中任何单词的安全文本，再用 $26^m$ 减去它。每个模式终点都不能进入。若失配链包含模式终点，该节点同样不安全。例如词表中有 `A` 和 `BAD`，读到 `BA` 就已经命中后缀 `A`。按从浅到深的顺序传播这个标记。

令 $dp[u]$ 为当前长度下，尚未命中、停在节点 $u$ 的文本数。初始只有根上有一个空串，尝试追加 26 种字母，目标安全才累加。

```python
from string import ascii_uppercase


def readable(words, m):
    mod = 10007
    go, fail, order, ends = automaton(words, ascii_uppercase)
    banned = [False] * len(go)
    for u in ends:
        banned[u] = True
    for u in order[1:]:
        banned[u] |= banned[fail[u]]
    dp = [0] * len(go)
    dp[0] = 1
    for _ in range(m):
        nxt = [0] * len(go)
        for u, ways in enumerate(dp):
            if ways:
                for v in go[u].values():
                    if not banned[v]:
                        nxt[v] = (nxt[v] + ways) % mod
        dp = nxt
    return (pow(26, m, mod) - sum(dp)) % mod


print(readable(["A", "BC"], 2))  # 52
print(readable(["A", "A"], 1))   # 1
```

多个字符可能转移到同一节点，每个字符都代表不同文本，所以遍历转移值不能去重。建表后需要 $O(26mS)$ 时间、$O(S)$ 滚动数组空间。第一题逆序累加出现次数，这一题正序继承禁用标记。
