---
title: 数据结构与算法，从基础到地狱的 32 讲
summary: 四个等级，32 篇动画教程，64 道 LeetCode 与洛谷真题。按难度练习，或从十种排序、查找与搜索、贪心、分治、图论和动态规划中选一条路线。
pubDate: 2026-12-19T08:00:00+08:00
category: 数据结构与算法
tags: [导读, 学习路线, Python]
featured: true
---

给一万张试卷按分数排序，同分要保留收卷顺序。换成从一千万笔交易中找最大的十笔，还要把所有记录排好再取前十吗？同样是比较大小，输出要求一变，合适的算法也跟着变了。

**想先学排序**，从 [冒泡、选择与插入](/blog/dsa-17-elementary-sorts/) 开始，接着比较 [归并](/blog/dsa-21-merge-sort/) 与 [三路快排](/blog/dsa-22-quicksort/)，再读 [希尔与堆排序](/blog/dsa-23-shell-heap-sort/) 和 [计数、桶与基数排序](/blog/dsa-25-distribution-sorts/)。下文有一张十种排序的对照表。

**想先学搜索**，在数组里找记录，先读 [顺序、哈希与指数查找](/blog/dsa-18-lookup/) 和 [二分查找](/blog/dsa-04-binary-search/)。在地图上走路，从 [DFS](/blog/dsa-19-dfs/) 与 [BFS](/blog/dsa-05-bfs/) 开始。要枚举方案就读 [回溯剪枝](/blog/dsa-24-backtracking/)，要找最短路再比较 [双向 BFS](/blog/dsa-26-bidirectional-bfs/)、[A*](/blog/dsa-27-a-star/) 和 [IDA*](/blog/dsa-29-ida-star/)。

编号 01 到 16 讲数据结构及其经典应用，17 到 32 集中讲算法。下面按难度把两组文章放在一起，每级八篇。每行左侧进入原理动画与讲解，右侧两道题直达 LeetCode（LC）或洛谷原题。初次阅读可以先看题目，自己写一个直接解法，再对照推导和代码。

## 基础 · 数组、排序、查找与贪心

会写循环、函数，能读懂列表和字典，就可以从这里开始。每篇先在纸上跟踪一个短样例，再写下循环每轮结束时一定成立的条件。

| 文章 | 例题一 | 例题二 |
| --- | --- | --- |
| [01 前缀和与哈希表](/blog/dsa-01-prefix-sums/) | [LC 303 区域和检索 - 数组不可变](https://leetcode.cn/problems/range-sum-query-immutable/) | [LC 560 和为 K 的子数组](https://leetcode.cn/problems/subarray-sum-equals-k/) |
| [02 滑动窗口](/blog/dsa-02-sliding-window/) | [LC 904 水果成篮](https://leetcode.cn/problems/fruit-into-baskets/) | [LC 992 K 个不同整数的子数组](https://leetcode.cn/problems/subarrays-with-k-different-integers/) |
| [03 单调栈](/blog/dsa-03-monotonic-stack/) | [LC 739 每日温度](https://leetcode.cn/problems/daily-temperatures/) | [LC 503 下一个更大元素 II](https://leetcode.cn/problems/next-greater-element-ii/) |
| [04 二分查找](/blog/dsa-04-binary-search/) | [LC 34 在排序数组中查找元素的第一个和最后一个位置](https://leetcode.cn/problems/find-first-and-last-position-of-element-in-sorted-array/) | [LC 1011 在 D 天内送达包裹的能力](https://leetcode.cn/problems/capacity-to-ship-packages-within-d-days/) |
| [17 冒泡、选择与插入排序](/blog/dsa-17-elementary-sorts/) | [LC 937 重新排列日志文件](https://leetcode.cn/problems/reorder-data-in-log-files/) | [P1116 车厢重组](https://www.luogu.com.cn/problem/P1116) |
| [18 顺序、哈希与指数查找](/blog/dsa-18-lookup/) | [LC 1 两数之和](https://leetcode.cn/problems/two-sum/description/) | [P2249 查找](https://www.luogu.com.cn/problem/P2249) |
| [19 深度优先搜索 DFS](/blog/dsa-19-dfs/) | [LC 695 岛屿的最大面积](https://leetcode.cn/problems/max-area-of-island/) | [LC 1020 飞地的数量](https://leetcode.cn/problems/number-of-enclaves/) |
| [20 区间贪心与交换论证](/blog/dsa-20-greedy/) | [LC 435 无重叠区间](https://leetcode.cn/problems/non-overlapping-intervals/) | [LC 452 用最少数量的箭引爆气球](https://leetcode.cn/problems/minimum-number-of-arrows-to-burst-balloons/) |

**自测**　为什么两个零的连续子数组有三个？为什么连续两天同温时，第二天还不能把第一天从栈里弹出？能用自己的话回答，就说明你知道表和栈里的每个元素在等什么。

## 进阶 · 排序、回溯与图算法

先认识图中的点和边。把城市看成点、道路看成边，某座城市能直接到达的邻居组成它的邻接表。每条路代价相同就先读第 5 篇，代价不同且非负就接着读第 7 篇。

| 文章 | 例题一 | 例题二 |
| --- | --- | --- |
| [05 广度优先搜索](/blog/dsa-05-bfs/) | [LC 542 01 矩阵](https://leetcode.cn/problems/01-matrix/description/) | [LC 1293 网格中的最短路径](https://leetcode.cn/problems/shortest-path-in-a-grid-with-obstacles-elimination/) |
| [06 并查集与 Kruskal](/blog/dsa-06-union-find/) | [LC 684 冗余连接](https://leetcode.cn/problems/redundant-connection/) | [P3366 最小生成树](https://www.luogu.com.cn/problem/P3366) |
| [07 堆与 Dijkstra](/blog/dsa-07-dijkstra/) | [LC 743 网络延迟时间](https://leetcode.cn/problems/network-delay-time/) | [P4568 飞行路线](https://www.luogu.com.cn/problem/P4568) |
| [08 背包动态规划](/blog/dsa-08-knapsack/) | [P1048 采药](https://www.luogu.com.cn/problem/P1048) | [LC 322 零钱兑换](https://leetcode.cn/problems/coin-change/) |
| [21 归并排序](/blog/dsa-21-merge-sort/) | [LC 88 合并两个有序数组](https://leetcode.cn/problems/merge-sorted-array/) | [LC 315 计算右侧小于当前元素的个数](https://leetcode.cn/problems/count-of-smaller-numbers-after-self/) |
| [22 三路快排与快速选择](/blog/dsa-22-quicksort/) | [LC 75 颜色分类](https://leetcode.cn/problems/sort-colors/description/) | [LC 215 数组中的第K个最大元素](https://leetcode.cn/problems/kth-largest-element-in-an-array/) |
| [23 希尔排序与堆排序](/blog/dsa-23-shell-heap-sort/) | [LC 912 排序数组](https://leetcode.cn/problems/sort-an-array/) | [LC 703 数据流中的第 K 大元素](https://leetcode.cn/problems/kth-largest-element-in-a-stream/) |
| [24 回溯与剪枝](/blog/dsa-24-backtracking/) | [LC 90 子集 II](https://leetcode.cn/problems/subsets-ii/) | [LC 52 N 皇后 II](https://leetcode.com/problems/n-queens-ii/) |

**自测**　到达同一个站点，手里有券和没券能合并成一个状态吗？一件物品只能拿一次时，为什么一维背包要倒着更新？两道题都要求你辨认哪些过去的信息会影响下一步。

## 困难 · 区间查询、搜索与依赖关系

第 09 到 12 篇都会提前建表。开始写代码前先估一下表有多大。树状数组只要线性空间，倍增表要多一层对数，集合状态则会随站点数指数增长。学会按区间拆分后，再比较第 25 篇用值域换时间的做法。第 26 到 28 篇则从不同角度决定先访问图里的哪个点。

| 文章 | 例题一 | 例题二 |
| --- | --- | --- |
| [09 树状数组](/blog/dsa-09-fenwick/) | [LC 307 区域和检索 - 数组可修改](https://leetcode.cn/problems/range-sum-query-mutable/) | [P1908 逆序对](https://www.luogu.com.cn/problem/P1908) |
| [10 懒标记线段树](/blog/dsa-10-segment-tree/) | [P3372 线段树 1](https://www.luogu.com.cn/problem/P3372) | [P1168 中位数](https://www.luogu.com.cn/problem/P1168) |
| [11 倍增与最近公共祖先](/blog/dsa-11-lca/) | [P3379 最近公共祖先（LCA）](https://www.luogu.com.cn/problem/P3379) | [LC 1483 树节点的第 K 个祖先](https://leetcode.cn/problems/kth-ancestor-of-a-tree-node/) |
| [12 状态压缩 DP](/blog/dsa-12-bitmask-dp/) | [P1171 售货员的难题](https://www.luogu.com.cn/problem/P1171) | [P1433 吃奶酪](https://www.luogu.com.cn/problem/P1433) |
| [25 计数、桶与基数排序](/blog/dsa-25-distribution-sorts/) | [LC 1122 数组的相对排序](https://leetcode.cn/problems/relative-sort-array/) | [LC 164 最大间距](https://leetcode.cn/problems/maximum-gap/) |
| [26 双向 BFS](/blog/dsa-26-bidirectional-bfs/) | [LC 752 打开转盘锁](https://leetcode.cn/problems/open-the-lock/) | [LC 127 单词接龙](https://leetcode.cn/problems/word-ladder/) |
| [27 A* 启发式搜索](/blog/dsa-27-a-star/) | [LC 1091 二进制矩阵中的最短路径](https://leetcode.cn/problems/shortest-path-in-binary-matrix/) | [LC 773 滑动谜题](https://leetcode.cn/problems/sliding-puzzle/) |
| [28 拓扑排序与 DAG 动态规划](/blog/dsa-28-topological-sort/) | [LC 210 课程表 II](https://leetcode.cn/problems/course-schedule-ii/) | [LC 2050 并行课程 III](https://leetcode.cn/problems/parallel-courses-iii/) |

**自测**　把“第 k 件商品”改成“售价第 k 小的商品”，线段树的左右孩子各自应该代表什么？带着这个问题读下一篇。

## 地狱 · 一道题里组合多种方法

第 13 篇沿用离散化和线段树。第 14 篇把并查集放到时间轴上。第 15 篇要求能独立遍历一棵树，重点看路径如何归类。第 16 篇从 BFS 出发讲网络流。第 29 到 32 篇再把搜索、分治、字符串匹配与动态规划组合起来。

| 文章 | 例题一 | 例题二 |
| --- | --- | --- |
| [13 可持久化线段树](/blog/dsa-13-persistent-tree/) | [P3834 可持久化线段树 2（静态区间第 k 小）](https://www.luogu.com.cn/problem/P3834) | [LC 2080 区间内查询数字的频率](https://leetcode.cn/problems/range-frequency-queries/) |
| [14 可回滚并查集](/blog/dsa-14-rollback-dsu/) | [P2147 洞穴勘测](https://www.luogu.com.cn/problem/P2147) | [P1197 星球大战](https://www.luogu.com.cn/problem/P1197) |
| [15 点分治](/blog/dsa-15-centroid-decomposition/) | [P3806 点分治](https://www.luogu.com.cn/problem/P3806) | [P4149 Race](https://www.luogu.com.cn/problem/P4149) |
| [16 最大流与最小割](/blog/dsa-16-max-flow/) | [P3386 二分图最大匹配](https://www.luogu.com.cn/problem/P3386) | [P4174 最大获利](https://www.luogu.com.cn/problem/P4174) |
| [29 迭代加深与 IDA*](/blog/dsa-29-ida-star/) | [P1379 八数码难题](https://www.luogu.com.cn/problem/P1379) | [P2324 骑士精神](https://www.luogu.com.cn/problem/P2324) |
| [30 CDQ 分治](/blog/dsa-30-cdq/) | [P4390 Mokia 摩基亚](https://www.luogu.com.cn/problem/P4390) | [P3810 三维偏序 / 陌上花开](https://www.luogu.com.cn/problem/P3810) |
| [31 AC 自动机](/blog/dsa-31-aho-corasick/) | [P5357 AC 自动机](https://www.luogu.com.cn/problem/P5357) | [P4052 文本生成器](https://www.luogu.com.cn/problem/P4052) |
| [32 斜率优化 DP](/blog/dsa-32-convex-hull-dp/) | [P3195 玩具装箱](https://www.luogu.com.cn/problem/P3195) | [P2120 仓库建设](https://www.luogu.com.cn/problem/P2120) |

**自测**　从任意一篇里找出一个不能随便交换的操作顺序。试着调换它们，构造一个尽可能小的错误样例，再解释错在哪里。

## 十种排序怎么选

点击第一列的算法名，直接看对应的排序动画。下面的稳定性和空间开销以本系列的具体实现为准。稳定意味着键相等的记录会保留原顺序。$n$ 是元素个数，$R$ 是整数值域长度，$b$ 是桶数，$B$ 和 $D$ 是基数和位数。空间列包含排序副本及递归栈。

| 排序 | 时间 | 额外空间 | 稳定 |
| --- | --- | --- | --- |
| [冒泡](/blog/dsa-17-elementary-sorts/?demo=冒泡排序#demo) | 有序 $O(n)$，最坏 $O(n^2)$ | $O(1)$ | 是 |
| [选择](/blog/dsa-17-elementary-sorts/?demo=选择排序#demo) | $O(n^2)$ | $O(1)$ | 否 |
| [插入](/blog/dsa-17-elementary-sorts/?demo=插入排序#demo) | 有序 $O(n)$，最坏 $O(n^2)$ | $O(1)$ | 是 |
| [希尔](/blog/dsa-23-shell-heap-sort/?demo=希尔排序#demo) | 折半间隔最坏 $O(n^2)$ | $O(1)$ | 否 |
| [归并](/blog/dsa-21-merge-sort/#demo) | $O(n\log n)$ | $O(n)$ | 是 |
| [快速](/blog/dsa-22-quicksort/#demo) | 期望 $O(n\log n)$，最坏 $O(n^2)$ | $O(\log n)$ | 否 |
| [堆](/blog/dsa-23-shell-heap-sort/?demo=堆排序#demo) | 最坏 $O(n\log n)$ | $O(1)$ | 否 |
| [计数](/blog/dsa-25-distribution-sorts/?demo=计数排序#demo) | $O(n+R)$ | $O(n+R)$ | 是 |
| [桶](/blog/dsa-25-distribution-sorts/?demo=桶排序#demo) | 均匀分布且桶数与元素数同阶时，期望 $O(n)$，最坏 $O(n^2+b)$ | $O(n+b)$ | 是 |
| [基数](/blog/dsa-25-distribution-sorts/?demo=基数排序#demo) | $O(n+D(n+B))$ | $O(n+B)$ | 是 |

回到开头，试卷分数若都是 0 到 100 的整数，用稳定计数排序就够。若分数是任意精度的小数，归并排序照样能保持同分顺序。要从数据流里留下金额最大的十笔交易，则可以只维护一个十项的小顶堆。

## 查找与搜索怎么选

| 手上的问题 | 从哪里读起 | 先确认什么 |
| --- | --- | --- |
| 找第一次出现的位置 | [顺序查找与哈希索引](/blog/dsa-18-lookup/) | 同一份数据会查几次 |
| 找最小可行值 | [二分答案](/blog/dsa-04-binary-search/) | 判定结果能否从假变真后一直为真 |
| 找连通块 | [DFS](/blog/dsa-19-dfs/) | 怎样定义相邻和已访问 |
| 列出所有不同方案 | [回溯](/blog/dsa-24-backtracking/) | 哪些选择要在退出时撤销 |
| 找等步长的最短路 | [BFS](/blog/dsa-05-bfs/) 或 [双向 BFS](/blog/dsa-26-bidirectional-bfs/) | 是否已知终点，能否生成前驱 |
| 找非负权的最短路 | [Dijkstra](/blog/dsa-07-dijkstra/) 或 [A*](/blog/dsa-27-a-star/) | 能否估计剩余费用的下界 |
| 内存装不下整个搜索队列 | [IDA*](/blog/dsa-29-ida-star/) | 能否接受反复探索同一分支 |
| 在文本里找词 | [KMP](/blog/kmp-01-intuition-and-prefix-function/) 或 [AC 自动机](/blog/dsa-31-aho-corasick/) | 一个模式还是整张词表 |

## 其他算法路线

- **区间查询**　先读 01。只有单点修改就接 09，成段修改接 10，要在历史区间里找第 k 小再接 13。
- **图与树**　从 05、06 起步。找最短路接 07，树上距离接 11、15，反复删边接 14，分配与取舍接 16。
- **动态规划**　先在 08 里判断每件物品能用几次，再到 12 里把集合写成二进制数。接着读 28 的拓扑序、31 的自动机状态和 32 的转移优化。
- **贪心与分治**　20 的区间选择和 06 的最小生成树都能用交换论证。21 的归并排序先解决左右两半，再计算跨越边界的贡献，30 把同样的思路用到了多维查询。

如果更关心字符串匹配，站内还有一组带动画的 [KMP 笔记](/blog/kmp-01-intuition-and-prefix-function/)，可以和第 3 篇一起看，比较两种算法怎样计算循环的总次数。

## 用一张表读懂时间复杂度

读到 $O(n)$ 时，可以先把 $n$ 想成账本里的记录条数。复杂度描述的是工作量随输入规模增长的趋势。假设每次询问都涉及一整本账，比较下面几种做法。

| 做法 | 增长量级 | 100 条记录 | 10,000 条记录 |
| --- | --- | --- | --- |
| 从已经建好的前缀表取两个数 | $O(1)$ | 读 2 格 | 读 2 格 |
| 在排好序的账本里二分 | $O(\log n)$ | 至多判断 7 次 | 至多判断 14 次 |
| 从第一条一直加到最后 | $O(n)$ | 加 100 次 | 加 10,000 次 |
| 把不同的两条记录两两配对 | $O(n^2)$ | 4,950 对 | 49,995,000 对 |

二分每判断一次，待查范围至少缩小一半，所以记录数增大一百倍，也只多了几次判断。两两配对时，第 1 条要看另外 $n-1$ 条，第 2 条只看后面 $n-2$ 条，合起来是 $n(n-1)/2$ 对。估算增长量级时忽略固定的系数和低次项，就得到平方级。

还要看表格左边省略了哪些准备工作。建立前缀表本身就得读完所有记录，也要多存一整排数字，这叫 $O(n)$ 的额外空间。若一共只查一次，直接累加更省空间。查询越多，提前建表越划算。

## 怎样使用代码和例题

每篇的原理动画支持单步、回放和拖动进度。先猜下一步会改哪一个位置，再按「下一步」检查自己的判断。

每个代码块都可以直接点「运行示例」。例题会自动带上所需的前文模板，互不影响。只有函数或类定义的模板另配了测试输入，展开「查看样例调用」就能看到怎样传参。结果区的「复制完整示例」会把所需定义、当前代码和测试调用一起复制，方便你在本地改数据再试。

每篇教程都能下载完整的 `.py` 文件。用 **Python 3.10 或更高版本**运行，只需要标准库。例如下载第一篇后，在文件所在目录执行 `python3 dsa-01-prefix-sums.py`，依次会看到 `2 4`、`5` 和 `3`。如果分块复制，先复制模板，再按正文顺序追加例题。每个文件都可以独立运行。

题目链接指向官方原题，正文用自己的话概括题意，配合便于手算的测试数据。代码以可在本地运行的核心解法为主。提交 LeetCode 时按原题补上类和方法签名，提交洛谷时按题目格式读写标准输入输出。对于大规模竞赛题，还要核对评测语言的时间和内存限制。

除题目单独说明外，下标从 0 开始，区间 $[l,r)$ 包含左端点、排除右端点，长度为 $r-l$。“第 $k$ 个”从 1 开始。复杂度按一次基本整数运算耗时为常数估算，读到“额外空间”时默认不计输入和返回结果。

做题时可以先遮住分析，留一份最直接的写法。比如求区间和就直接切片累加。改用模板后，给两种写法喂同一批小数组，比较输出。发现差异就逐个删去元素，直到剩下一个还能出错的最短例子。很多看起来复杂的边界问题，最后都能缩到一个空区间、两个相等的数，或一条方向写反的边。
