import type { APIRoute, GetStaticPaths } from 'astro';
import { getPublishedPosts } from '../../utils/blog';

// Keep the download in reading order and in sync with the article's Python blocks.
export const getStaticPaths = (async () => {
  const posts = await getPublishedPosts();
  return posts.flatMap(({ id, body }) => {
    if (!id.startsWith('dsa-') || !body) return [];
    const blocks = Array.from(body.matchAll(/^```python\r?\n([\s\S]*?)^```\s*$/gm), ([, code]) =>
      code.trimEnd(),
    );
    if (!blocks.length) return [];
    return [{ params: { slug: id }, props: { source: blocks.join('\n\n\n') + '\n' } }];
  });
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(props.source, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
