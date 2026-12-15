import React, { useEffect, useState } from 'react';
import config from './config.json';
import content from './generated/content.json';

const GithubIcon = () => (
  <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true" focusable="false">
    <path
      fill="currentColor"
      d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
    />
  </svg>
);

const LinkedinIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
    <path
      fill="currentColor"
      d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z"
    />
  </svg>
);

const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
    <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="17.2" cy="6.8" r="1.2" fill="currentColor" />
  </svg>
);

const YoutubeIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
    <path
      fill="currentColor"
      d="M23.5 6.19a3 3 0 0 0-2.11-2.12C19.5 3.54 12 3.54 12 3.54s-7.5 0-9.39.53A3 3 0 0 0 .5 6.19 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.81 3 3 0 0 0 2.11 2.12c1.89.53 9.39.53 9.39.53s7.5 0 9.39-.53a3 3 0 0 0 2.11-2.12A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.81ZM9.55 15.57V8.43L15.82 12l-6.27 3.57Z"
    />
  </svg>
);

const MailIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
    <rect x="2.5" y="4.5" width="19" height="15" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.75" />
    <path d="m3.5 6 8.5 6.5L20.5 6" fill="none" stroke="currentColor" strokeWidth="1.75" />
  </svg>
);

const EmailMenu = ({ emails }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="email-menu">
      <button
        type="button"
        className="icon-button"
        aria-label="Email"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <MailIcon />
      </button>
      {open && (
        <ul className="email-list">
          {emails.map((email) => (
            <li key={email}>
              <a href={`mailto:${email}`}>{email}</a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const useRoute = () => {
  const [hash, setHash] = useState(() => window.location.hash);

  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return hash.replace(/^#\/?/, '');
};

const humanize = (value) =>
  value.replace(/[-_]/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());

const groupByCategory = (items) => {
  const roots = [];
  const categories = new Map();

  for (const item of items) {
    if (!item.category) {
      roots.push(item);
      continue;
    }
    if (!categories.has(item.category)) categories.set(item.category, []);
    categories.get(item.category).push(item);
  }

  return { roots, categories };
};

const ArticleList = ({ items, sectionId }) => {
  if (items.length === 0) {
    return <p className="empty">Nothing here yet.</p>;
  }

  return (
    <ul className="article-list">
      {items.map((item) => (
        <li key={item.path}>
          <a href={`#/${sectionId}/${item.path}`}>{item.title}</a>
          {item.date && <span className="date">{item.date}</span>}
        </li>
      ))}
    </ul>
  );
};

const App = () => {
  const route = useRoute();
  const segments = route.split('/').filter(Boolean);

  let sectionId = null;
  let category = '';
  let slug = null;

  if (segments.length === 2) {
    sectionId = segments[0];
    slug = segments[1];
  } else if (segments.length === 3) {
    sectionId = segments[0];
    category = segments[1];
    slug = segments[2];
  } else if (segments.length === 1) {
    const legacy = (content.musings || []).find(
      (item) => !item.category && item.slug === segments[0]
    );
    if (legacy) {
      sectionId = 'musings';
      slug = segments[0];
    }
  }

  const article = sectionId
    ? (content[sectionId] || []).find(
        (item) => item.category === category && item.slug === slug
      )
    : null;

  const currentSection = sectionId
    ? config.sections.find((section) => section.id === sectionId)
    : null;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  return (
    <div className="page">
      <header className="topbar">
        <a className="brand" href="#/">
          {config.siteTitle}
        </a>
        <nav className="icons">
          <a
            className="icon-button"
            href={config.contact.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
          >
            <GithubIcon />
          </a>
          <a
            className="icon-button"
            href={config.contact.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
          >
            <LinkedinIcon />
          </a>
          <a
            className="icon-button"
            href={config.contact.instagram}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
          >
            <InstagramIcon />
          </a>
          <a
            className="icon-button"
            href={config.contact.youtube}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="YouTube"
          >
            <YoutubeIcon />
          </a>
          <EmailMenu emails={config.contact.emails} />
        </nav>
      </header>

      <main>
        {article ? (
          <article>
            <a className="back" href="#/">
              &larr; Back
            </a>
            {currentSection && (
              <p className="breadcrumb">
                {currentSection.title}
                {article.category ? ` / ${humanize(article.category)}` : ''}
              </p>
            )}
            <h1>{article.title}</h1>
            {article.date && <p className="date">{article.date}</p>}
            <div className="article-body" dangerouslySetInnerHTML={{ __html: article.html }} />
          </article>
        ) : (
          <>
            <section className="intro">
              <h1>Homepage</h1>
              <p>{config.tagline}</p>
            </section>
            {config.sections.map((section) => {
              const items = content[section.id] || [];
              const { roots, categories } = groupByCategory(items);
              const categoryNames = [...categories.keys()].sort((a, b) =>
                a.localeCompare(b)
              );

              return (
                <section key={section.id}>
                  <h2>{section.title}</h2>
                  {items.length === 0 ? (
                    <p className="empty">Nothing here yet.</p>
                  ) : (
                    <>
                      {roots.length > 0 && (
                        <ArticleList sectionId={section.id} items={roots} />
                      )}
                      {categoryNames.map((category) => (
                        <div className="category" key={category}>
                          <h3>{humanize(category)}</h3>
                          <ArticleList
                            sectionId={section.id}
                            items={categories.get(category)}
                          />
                        </div>
                      ))}
                    </>
                  )}
                </section>
              );
            })}
          </>
        )}
      </main>
    </div>
  );
};

export default App;
