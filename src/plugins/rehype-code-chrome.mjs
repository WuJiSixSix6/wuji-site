import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { visit } from 'unist-util-visit';

const LANG_LABELS = {
  ts: 'TypeScript',
  tsx: 'TSX',
  js: 'JavaScript',
  jsx: 'JSX',
  py: 'Python',
  python: 'Python',
  rs: 'Rust',
  rust: 'Rust',
  go: 'Go',
  sh: 'Shell',
  bash: 'Bash',
  zsh: 'Zsh',
  yml: 'YAML',
  yaml: 'YAML',
  json: 'JSON',
  css: 'CSS',
  html: 'HTML',
  md: 'Markdown',
  mdx: 'MDX',
  astro: 'Astro',
  nginx: 'Nginx',
  sql: 'SQL',
  cpp: 'C++',
  c: 'C',
  tex: 'LaTeX',
  latex: 'LaTeX',
  plaintext: 'Text',
  text: 'Text',
};

const approved = JSON.parse(
  readFileSync(new URL('../../runner/examples.json', import.meta.url), 'utf8'),
);
const text = (value) => ({ type: 'text', value });
const element = (tagName, properties, ...children) => ({
  type: 'element',
  tagName,
  properties,
  children,
});

function exampleFor(node, lang) {
  const lines = [];
  const content = (n) => (n.type === 'text' ? n.value : (n.children ?? []).map(content).join(''));
  visit(node, 'element', (n) => {
    if (n.properties?.className?.includes('line')) lines.push(content(n));
  });
  const source = (lines.length ? lines.join('\n') : content(node)).trim();
  const hash = createHash('sha256').update(source).digest('hex');
  return approved.find((e) => e.lang === lang && e.sha256 === hash);
}

export default function rehypeCodeChrome() {
  return (tree) => {
    visit(tree, 'element', (node, index, parent) => {
      if (!parent || typeof index !== 'number') return;
      if (node.tagName !== 'pre') return;

      const props = node.properties || {};
      const langRaw = String(props['dataLanguage'] || props['data-language'] || 'text').toLowerCase();
      const langLabel = LANG_LABELS[langRaw] || langRaw.toUpperCase();

      // Ensure astro-code has our class
      const existingClass = Array.isArray(props.className)
        ? props.className
        : typeof props.className === 'string'
          ? [props.className]
          : [];
      node.properties = {
        ...props,
        className: [...existingClass, 'wuji-code-pre'],
      };

      const example = exampleFor(node, langRaw);
      const tiny = example?.post.startsWith('transformer-');
      const actions = element(
        'div',
        { className: ['wuji-actions'] },
        element(
          'button',
          { type: 'button', className: ['wuji-copy-btn'], 'aria-label': '复制代码' },
          element('span', { className: ['wuji-copy-label'] }, text('复制')),
        ),
      );
      const header = element(
        'div',
        { className: ['wuji-code-header'] },
        element('span', { className: ['wuji-code-lang'] }, text(langLabel)),
        actions,
      );
      const wrapper = element('div', { className: ['wuji-code-block'], 'data-lang': langRaw }, header);
      if (example) {
        wrapper.properties['data-example'] = example.sha256;
        const extras = [];
        if (example.post.startsWith('dsa-')) {
          const required = example.requires;
          wrapper.properties['data-requires'] = required.join(',');
          if (example.fixture) {
            extras.push(
              element(
                'details',
                { className: ['wuji-input'] },
                element('summary', {}, text('查看样例调用')),
                element('div', { className: ['wuji-driver'] }, text(example.fixture)),
              ),
            );
          }
          extras.push(
            element(
              'div',
              { className: ['wuji-sample-info'] },
              element(
                'span',
                {},
                text(required.length ? '自动载入第 ' + required.join('、') + ' 段代码' : '可独立运行'),
              ),
              element('button', { type: 'button', className: ['wuji-copy-sample'] }, text('复制完整示例')),
            ),
          );
        }
        actions.children.push(
          element(
            'button',
            {
              type: 'button',
              className: ['wuji-run'],
              hidden: true,
              title: tiny ? '本机运行 · 轻量张量实现，缩小输入和模型规模' : '在本机隔离运行固定示例',
            },
            text(tiny ? '运行小样例' : '运行示例'),
          ),
        );
        wrapper.children.push(
          element(
            'div',
            { className: ['wuji-result'], hidden: true },
            element(
              'div',
              { className: ['wuji-run-info'] },
              element('span', { role: 'status', 'aria-live': 'polite' }),
              element('button', { type: 'button', 'aria-label': '关闭并清空运行结果' }, text('收起')),
            ),
            element(
              'div',
              { className: ['wuji-fixture'] },
              text((tiny ? '本机 · 轻量张量实现（非原生 PyTorch） · ' : '本机 · ') + example.label),
            ),
            element('samp', { hidden: true }),
            ...extras,
          ),
        );
      }
      wrapper.children.push(node);
      parent.children[index] = wrapper;
    });
  };
}
