import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { marked } from 'marked';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const configPath = path.join(root, 'src', 'config.json');
const outDir = path.join(root, 'src', 'generated');
const outFile = path.join(outDir, 'content.json');

const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const sections = config.sections || [];

function parseDate(value) {
  if (value == null) return { date: '', timestamp: NaN };
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { date: '', timestamp: NaN };
  }
  return { date: date.toISOString().slice(0, 10), timestamp: date.getTime() };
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

function readPosts(dir, category) {
  if (!fs.existsSync(dir)) return [];

  return fs
    .readdirSync(dir)
    .filter((file) => file.toLowerCase().endsWith('.md') && !file.startsWith('.'))
    .map((file) => {
      const fullPath = path.join(dir, file);
      const raw = fs.readFileSync(fullPath, 'utf8');
      const { data, content } = parseArticle(raw);
      const slug = file.replace(/\.md$/i, '');

      const title = data.title ? String(data.title) : firstHeading(content) || slug;

      let { date, timestamp } = parseDate(data.date);
      if (Number.isNaN(timestamp)) {
        if (data.date != null) {
          console.warn(`Unparseable date "${data.date}" in ${category}/${file}, using file mtime`);
        }
        const mtime = parseDate(fs.statSync(fullPath).mtime);
        date = date || mtime.date;
        timestamp = mtime.timestamp;
      }

      return {
        slug,
        title,
        date,
        timestamp,
        category,
        path: category ? `${category}/${slug}` : slug,
        html: marked.parse(content, { gfm: true, breaks: false }),
      };
    });
}

function readSection(section) {
  const dir = path.join(root, section.id);
  if (!fs.existsSync(dir)) return [];

  const posts = readPosts(dir, '');

  const categories = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));

  for (const category of categories) {
    posts.push(...readPosts(path.join(dir, category), category));
  }

  return sortArticles(posts);
}

function sortArticles(items) {
  const byCategory = (a, b) => {
    if (a.category === b.category) return 0;
    if (a.category === '') return -1;
    if (b.category === '') return 1;
    return a.category.localeCompare(b.category);
  };

  return items.sort((a, b) => {
    const categoryOrder = byCategory(a, b);
    if (categoryOrder !== 0) return categoryOrder;

    const aValid = !Number.isNaN(a.timestamp);
    const bValid = !Number.isNaN(b.timestamp);
    if (aValid && bValid && a.timestamp !== b.timestamp) return b.timestamp - a.timestamp;
    if (aValid && !bValid) return -1;
    if (!aValid && bValid) return 1;
    return a.title.localeCompare(b.title);
  });
}

function build() {
  fs.mkdirSync(outDir, { recursive: true });

  const content = {};
  for (const section of sections) {
    content[section.id] = sortArticles(readSection(section));
  }

  fs.writeFileSync(outFile, JSON.stringify(content, null, 2) + '\n');

  const summary = sections
    .map((section) => `${section.id}: ${content[section.id].length}`)
    .join(', ');
  console.log(`Wrote sections to src/generated/content.json (${summary})`);
}

build();
