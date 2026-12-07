import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { marked } from 'marked';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const articlesDir = path.join(root, 'articles');
const outDir = path.join(root, 'src', 'generated');
const outFile = path.join(outDir, 'articles.json');

function toISODate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return typeof value === 'string' ? value : '';
  return date.toISOString().slice(0, 10);
}

function firstHeading(markdown) {
  const match = markdown.match(/^\s*#{1,6}\s+(.+?)\s*$/m);
  return match ? match[1].trim() : '';
}

function unquote(value) {
  return value.trim().replace(/^['"]|['"]$/g, '');
}

function parseArticle(raw) {
  try {
    const parsed = matter(raw);
    return { data: parsed.data, content: parsed.content };
  } catch (err) {
    console.warn(`Invalid frontmatter, parsing leniently: ${err.message.split('\n')[0]}`);
  }

  const block = raw.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n?/);
  if (!block) return { data: {}, content: raw };

  const data = {};
  const titleMatch = block[1].match(/^title:\s*(.*)$/m);
  if (titleMatch) data.title = unquote(titleMatch[1]);
  const dateMatch = block[1].match(/^date:\s*(.*)$/m);
  if (dateMatch) data.date = unquote(dateMatch[1]);

  return { data, content: raw.slice(block[0].length) };
}

function build() {
  fs.mkdirSync(outDir, { recursive: true });

  if (!fs.existsSync(articlesDir)) {
    fs.writeFileSync(outFile, '[]\n');
    console.log('No articles/ directory found, wrote empty list.');
    return;
  }

  const files = fs
    .readdirSync(articlesDir)
    .filter((file) => file.toLowerCase().endsWith('.md'));

  const articles = files.map((file) => {
    const fullPath = path.join(articlesDir, file);
    const raw = fs.readFileSync(fullPath, 'utf8');
    const { data, content } = parseArticle(raw);
    const slug = file.replace(/\.md$/i, '');

    const title = data.title
      ? String(data.title)
      : firstHeading(content) || slug;

    const dateSource = data.date ?? fs.statSync(fullPath).mtime;
    const date = toISODate(dateSource);

    return {
      slug,
      title,
      date,
      html: marked.parse(content, { gfm: true, breaks: false }),
    };
  });

  articles.sort((a, b) => {
    if (a.date && b.date && a.date !== b.date) return a.date < b.date ? 1 : -1;
    if (a.date && !b.date) return -1;
    if (!a.date && b.date) return 1;
    return a.title.localeCompare(b.title);
  });

  fs.writeFileSync(outFile, JSON.stringify(articles, null, 2) + '\n');
  console.log(`Wrote ${articles.length} article(s) to src/generated/articles.json`);
}

build();
