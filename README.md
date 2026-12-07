# YedTheEmo.github.io

Personal website and blog. Black and white, Markdown articles, deployed to
GitHub Pages with `gh-pages`.

## Writing an article

Drop a Markdown file into `articles/`. It is picked up automatically at build
time — no config to edit.

```
articles/my-post.md
```

Only the filename matters for the URL (`#/my-post`). A title and date are
optional:

```markdown
---
title: My post
date: 2026-12-08
---

# My post

Body in **Markdown**.
```

- **Title**: frontmatter `title`, else the first `# H1`, else the filename.
- **Date**: frontmatter `date`, else the file's modified time.
- Articles are listed newest first.

## Development

```
npm start
```

New articles require restarting the dev server (the manifest is generated on
`prestart`).

## Build & deploy

```
npm run build
npm run deploy
```
