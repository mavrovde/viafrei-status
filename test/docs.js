// What the documents may name: links, files, headings, npm scripts and projects that exist.
const FENCE = /^```[\s\S]*?^```/gm;

const slug = (heading) =>
  heading
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_\- ]/gu, '')
    .replaceAll(' ', '-');

/** The anchors GitHub gives a document; a repeated heading gets -1, -2 and so on. */
function anchors(text) {
  const seen = new Map();
  const out = new Set();
  for (const [, heading] of text.replace(FENCE, '').matchAll(/^#{1,6}\s+(.+?)\s*#*$/gm)) {
    const s = slug(heading);
    const n = seen.get(s) ?? 0;
    seen.set(s, n + 1);
    out.add(n ? `${s}-${n}` : s);
  }
  return out;
}

/** `files`: every tracked path with its text. One line per finding; an empty list means the documents are right. */
export function judgeDocs(files, { scripts, projects }) {
  const out = [];
  const dirs = new Set();
  for (const f of files.keys()) {
    const parts = f.split('/');
    for (let n = 1; n < parts.length; n++) dirs.add(parts.slice(0, n).join('/'));
  }
  for (const [doc, text] of files) {
    if (!doc.endsWith('.md') || doc.endsWith('CHANGELOG.md')) continue;
    const say = (what) => out.push(`${doc}: ${what}`);
    const prose = text.replace(FENCE, '');
    for (const [, url] of prose.matchAll(/\]\(([^)\s]+)\)/g)) {
      const project = /^https:\/\/github\.com\/mavrovde\/([\w.-]+)/.exec(url)?.[1];
      if (project && !projects.includes(project)) say(`a link to a project that is not public: ${project}`);
      if (/^[a-z]+:/.test(url)) continue;
      const [path, anchor] = url.split('#');
      const at = path ? new URL(path, `file:///${doc}`).pathname.slice(1).replace(/\/$/, '') : doc;
      if (!files.has(at) && !dirs.has(at)) say(`no file for the link ${url}`);
      else if (anchor && files.has(at) && !anchors(files.get(at)).has(anchor)) say(`no heading for the link ${url}`);
    }
    // A path counts as one of this repository when its first folder is.
    for (const [, path] of prose.matchAll(/`([\w.-]+\/[\w./-]*)`/g)) {
      const at = path.replace(/\/$/, '');
      if (dirs.has(at.split('/')[0]) && !files.has(at) && !dirs.has(at)) say(`no file ${path}`);
    }
    for (const [, name] of text.matchAll(/npm run ([\w:-]+)/g)) {
      if (!scripts.includes(name)) say(`no script ${name}`);
    }
  }
  return out;
}
