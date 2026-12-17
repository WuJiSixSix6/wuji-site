import { visit } from 'unist-util-visit';

// Preserve plain labels before KaTeX adds duplicate MathML, TeX and visual text.
// Leave Astro's generated IDs intact so bookmarked sections keep working.
export default function remarkTocMath() {
  return (tree, file) => {
    const labels = {};
    let index = 0;
    visit(tree, 'heading', (heading) => {
      const parts = [];
      let math = false;
      visit(heading, (node) => {
        if (node.type === 'text' || node.type === 'inlineCode') parts.push(node.value);
        if (node.type === 'inlineMath') {
          math = true;
          parts.push(node.value.replaceAll('\\pi', 'π').replace(/\\sqrt\{([^}]+)\}/g, '√($1)'));
        }
      });
      if (math) labels[index] = parts.join('');
      index++;
    });
    if (Object.keys(labels).length) file.data.astro.frontmatter.tocLabels = labels;
  };
}
