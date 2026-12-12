import { Marked } from "marked";

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

const markdown = new Marked({
  gfm: true,
  renderer: {
    html({ text }) {
      return escapeHtml(text);
    },
    link({ href, title, tokens }) {
      const label = this.parser.parseInline(tokens);
      if (!/^(?:https?:\/\/|mailto:|\/(?!\/)|#)/i.test(href)) return label;

      const external = /^https?:\/\//i.test(href);
      const titleAttribute = title ? ` title="${escapeHtml(title)}"` : "";
      return `<a href="${escapeHtml(href)}"${titleAttribute}${external ? ' target="_blank" rel="noreferrer"' : ""}>${label}</a>`;
    },
  },
});

export function companionMarkdownHtml(text) {
  return markdown.parse(text);
}
