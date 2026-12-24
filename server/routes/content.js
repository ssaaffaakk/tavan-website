import express from 'express';
import { AppError, validationError } from '../../shared/errors.js';

const LANGUAGES = ['bs', 'en'];
const POST_KINDS = ['text', 'news'];

/** Reads `?lang=`; Bosnian when absent. */
export function languageOf(req) {
  const lang = req.query.lang ?? 'bs';
  if (!LANGUAGES.includes(lang)) throw validationError('lang must be "bs" or "en"', 'invalid_language');
  return lang;
}

// Column names below are fixed strings, never user input, so interpolating the
// language suffix is safe; values always go through bound parameters.
const postSummary = (lang) => `
  slug, kind, category, author, image_url AS imageUrl,
  title_${lang} AS title, excerpt_${lang} AS excerpt, published_at AS publishedAt`;

const projectSummary = (lang) => `
  slug, status, funder, years, image_url AS imageUrl,
  title_${lang} AS title, summary_${lang} AS summary`;

const notFound = (what) => new AppError('business', `${what} not found`, { status: 404, code: 'not_found' });

export function contentRoutes(db) {
  const router = express.Router();

  const listProjects = (lang) =>
    db.prepare(`SELECT ${projectSummary(lang)} FROM projects ORDER BY status = 'completed', sort_order`).all();

  const listGroups = (lang) =>
    db
      .prepare(
        `SELECT slug, open, name_${lang} AS name, description_${lang} AS description, image_url AS imageUrl
         FROM support_groups ORDER BY sort_order`,
      )
      .all()
      .map((group) => ({ ...group, open: group.open === 1 }));

  router.get('/home', (req, res) => {
    const lang = languageOf(req);
    const posts = (where, limit) =>
      db.prepare(`SELECT ${postSummary(lang)} FROM posts WHERE ${where} ORDER BY published_at DESC LIMIT ?`).all(limit);

    res.json({
      featured: posts('featured = 1', 5),
      texts: posts("kind = 'text'", 3),
      news: posts("kind = 'news'", 3),
      projects: listProjects(lang),
      groups: listGroups(lang),
    });
  });

  router.get('/posts', (req, res) => {
    const lang = languageOf(req);
    const { kind } = req.query;
    if (!POST_KINDS.includes(kind)) throw validationError('kind must be "text" or "news"', 'invalid_kind');
    const posts = db
      .prepare(`SELECT ${postSummary(lang)} FROM posts WHERE kind = ? ORDER BY published_at DESC`)
      .all(kind);
    res.json({ posts });
  });

  router.get('/posts/:slug', (req, res) => {
    const lang = languageOf(req);
    const post = db
      .prepare(`SELECT ${postSummary(lang)}, body_${lang} AS body FROM posts WHERE slug = ?`)
      .get(req.params.slug);
    if (!post) throw notFound('Post');
    res.json({ post });
  });

  router.get('/projects', (req, res) => {
    res.json({ projects: listProjects(languageOf(req)) });
  });

  router.get('/projects/:slug', (req, res) => {
    const lang = languageOf(req);
    const project = db
      .prepare(`SELECT ${projectSummary(lang)}, body_${lang} AS body FROM projects WHERE slug = ?`)
      .get(req.params.slug);
    if (!project) throw notFound('Project');
    res.json({ project });
  });

  router.get('/team', (req, res) => {
    const lang = languageOf(req);
    const team = db
      .prepare(
        `SELECT slug, name, team, role_${lang} AS role, bio_${lang} AS bio FROM team_members
         ORDER BY CASE team WHEN 'coordinator' THEN 0 WHEN 'volunteer' THEN 1 ELSE 2 END, sort_order`,
      )
      .all();
    res.json({ team });
  });

  router.get('/groups', (req, res) => {
    res.json({ groups: listGroups(languageOf(req)) });
  });

  return router;
}
