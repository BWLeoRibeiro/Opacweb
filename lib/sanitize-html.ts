const ALLOWED_TAGS = new Set([
  "a",
  "b",
  "blockquote",
  "br",
  "div",
  "em",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "i",
  "li",
  "ol",
  "p",
  "s",
  "span",
  "strong",
  "sub",
  "sup",
  "u",
  "ul",
]);

const VOID_TAGS = new Set(["br", "hr"]);

const STRIP_WITH_CONTENT_PATTERN =
  /<\s*(script|style|iframe|object|embed|svg|math|form|template|noscript)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi;

const STRIP_UNCLOSED_DANGEROUS_PATTERN =
  /<\s*(script|style|iframe|object|embed|svg|math|form|template|noscript)\b[^>]*\/?>/gi;

function escapeHtmlAttribute(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function sanitizeHref(rawHref: string): string | null {
  const decoded = rawHref
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#([0-9]+);?/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/[\u0000-\u0020]+/g, "")
    .trim();

  if (!decoded) return null;
  if (decoded.startsWith("/") && !decoded.startsWith("//")) return rawHref.trim();
  if (/^(https?:|mailto:)/i.test(decoded)) return rawHref.trim();
  return null;
}

function sanitizeAnchorAttributes(rawAttributes: string): string {
  const attrs: string[] = [];
  let hasBlankTarget = false;

  const attrPattern = /([a-z0-9-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/gi;
  for (const match of rawAttributes.matchAll(attrPattern)) {
    const name = match[1]?.toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? "";
    if (!name) continue;

    if (name === "href") {
      const safeHref = sanitizeHref(value);
      if (safeHref) {
        attrs.push(`href="${escapeHtmlAttribute(safeHref)}"`);
      }
    } else if (name === "target" && value.toLowerCase() === "_blank") {
      hasBlankTarget = true;
      attrs.push('target="_blank"');
    } else if (name === "title" && value.trim()) {
      attrs.push(`title="${escapeHtmlAttribute(value.trim())}"`);
    }
  }

  if (hasBlankTarget) {
    attrs.push('rel="noopener noreferrer"');
  }

  return attrs.length > 0 ? ` ${attrs.join(" ")}` : "";
}

/**
 * Sanitizes merchant-authored HTML (e.g. Shopify product descriptions) using a
 * strict tag and attribute allowlist before rendering via dangerouslySetInnerHTML.
 */
export function sanitizeHtml(input: string): string {
  if (!input) return "";

  const withoutCommentsAndDangerous = input
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(STRIP_WITH_CONTENT_PATTERN, "")
    .replace(STRIP_UNCLOSED_DANGEROUS_PATTERN, "");

  return withoutCommentsAndDangerous.replace(
    /<\s*(\/?)\s*([a-z0-9-]+)([^>]*)>/gi,
    (_full, closingSlash: string, rawTag: string, rawAttrs: string) => {
      const tag = rawTag.toLowerCase();
      if (!ALLOWED_TAGS.has(tag)) {
        return "";
      }

      if (closingSlash) {
        return VOID_TAGS.has(tag) ? "" : `</${tag}>`;
      }

      if (tag === "a") {
        return `<a${sanitizeAnchorAttributes(rawAttrs)}>`;
      }

      return VOID_TAGS.has(tag) ? `<${tag} />` : `<${tag}>`;
    }
  );
}
