import type { APIRoute } from 'astro';
import { getPublishedPosts, computePostMeta, formatDate } from '../utils/blog';

export const GET: APIRoute = async () => {
  const posts = await getPublishedPosts();

  const index = posts.map((post) => {
    const { readingMinutes } = computePostMeta(post.body);
    const plainContent = (post.body || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/\$\$[\s\S]*?\$\$/g, ' ')
      .replace(/::(bilibili|youtube|video)\[[^\]]*\](?:\{[^}]*\})?/gi, ' ')
      .replace(/<\/?a\b[^>]*>/gi, ' ')
      .replace(/[#>*_`~\[\]()]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    return {
      slug: post.id,
      title: post.data.shortTitle ?? post.data.title,
      summary: post.data.excerpt ?? post.data.summary,
      category: post.data.category,
      tags: post.data.tags,
      date: formatDate(post.data.pubDate),
      readingMinutes,
      content: [
        post.data.shortTitle && post.data.title,
        post.data.excerpt && post.data.summary,
        plainContent,
      ]
        .filter(Boolean)
        .join(' '),
    };
  });

  return new Response(JSON.stringify(index), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
