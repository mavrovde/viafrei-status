// What the page may be: static, complete, and with nothing loaded from elsewhere.
const ALLOWED = /^(https:\/\/viafrei\.de(\/|$)|https:\/\/status\.viafrei\.de\/$|data:)/i;

/** One line per finding; an empty list means the page is right. */
export function judgePage(html) {
  const out = [];
  const say = (bad, text) => {
    if (bad) out.push(text);
  };
  say(/<script/i.test(html), 'a script');
  say(/\son[a-z]+\s*=/i.test(html), 'an event handler');
  say(/<(form|iframe|object|embed)[\s>]/i.test(html), 'a form or an embedded document');
  for (const m of html.matchAll(/\s(?:src|href)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/gi)) {
    const url = m[1] ?? m[2] ?? m[3];
    say(!url.startsWith('#') && !ALLOWED.test(url), `a resource or link off viafrei.de: ${url}`);
  }
  for (const [tag] of html.matchAll(/<link[^>]*>/gi)) {
    say(!/rel="(icon|canonical)"/i.test(tag), `a linked resource: ${tag}`);
  }
  say(/url\(\s*["']?https?:|@import/i.test(html), 'a style that loads a resource');
  say(
    !html.includes(`<meta http-equiv="Content-Security-Policy" content="default-src 'none';`),
    "no default-src 'none' policy",
  );
  say(
    html.split('rel="canonical"').length !== 2 ||
      !html.includes('<link rel="canonical" href="https://status.viafrei.de/">'),
    'not exactly one canonical, https://status.viafrei.de/',
  );
  say(!/<html lang="[a-z]{2}">/.test(html), 'no language');
  say(!/<title>[^<]+<\/title>/.test(html), 'no title');
  say(!/<meta name="description" content="[^"]{50,}">/.test(html), 'no description');
  say(!html.includes('https://mcp.viafrei.de/mcp<'), "the MCP server's address is missing");
  return out;
}
