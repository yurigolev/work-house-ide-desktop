import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';

function escapeHtml(code: string): string {
  return code.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;',
  })[char]!);
}

// html:false — не пускаем сырой HTML, защита от XSS в пользовательском markdown
const md = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true,
  highlight(code, language): string {
    if (language && hljs.getLanguage(language)) {
      return hljs.highlight(code, { language }).value;
    }
    return escapeHtml(code);
  },
});

function normalizeHeadings(src: string): string {
  let fence: '`' | '~' | null = null;

  return src
    .split('\n')
    .map((line) => {
      const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
      if (fenceMatch) {
        const marker = fenceMatch[1]![0] as '`' | '~';
        if (!fence) fence = marker;
        else if (fence === marker) fence = null;
        return line;
      }

      if (fence) return line;
      return line.replace(/^(\s{0,3}#{1,6})([^#\s])/, '$1 $2');
    })
    .join('\n');
}

/** Рендерит markdown-строку в безопасный HTML. */
export function renderMarkdown(src: string): string {
  return md.render(normalizeHeadings(src ?? ''));
}
