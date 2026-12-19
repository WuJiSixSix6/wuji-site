export const SITE = {
  name: '无极',
  title: '无极手记 · WuJi',
  shortTitle: '无极 · WuJi',
  heroSubtitle: '无极的技术博客。写算法与机器学习，附代码、推导和交互演示。',
  author: '无极 (WuJi)',
  githubUrl: 'https://github.com/WuJiSixSix6',
  repoUrl: 'https://github.com/WuJiSixSix6/wuji-site',
  email: 'wujisixsix6@gmail.com',
} as const;

export const NAV_LINKS = [
  { label: '首页', href: '/' },
  { label: '文章', href: '/blog/' },
  { label: '专题', href: '/categories/' },
  { label: '归档', href: '/archive/' },
  { label: '关于', href: '/about/' },
] as const;

export const CATEGORY_META: Record<string, { desc: string; oldestFirst?: boolean }> = {
  数据结构与算法: {
    desc: '从十种排序、查找与搜索到图论、分治和动态规划。32 篇教程分为基础、进阶、困难、地狱四级，每篇含原理动画、Python 模板和两道 LeetCode 或洛谷真题解析。',
    oldestFirst: true,
  },
  算法精研: {
    desc: '从一次失配开始，逐步推导 KMP，再看看它和自动机的关系。',
  },
  大模型前沿: {
    desc: '用哪些任务比较模型？怎样在调用成本、速度和准确率之间取舍？',
  },
  'Transformer 原理': {
    desc: '对照张量的形状，用 PyTorch 从头写一个 Transformer。',
  },
};

export function getCategoryMeta(category: string) {
  return (
    CATEGORY_META[category] || {
      desc: `收录「${category}」主题下的全部技术文章与思考笔记。`,
    }
  );
}
