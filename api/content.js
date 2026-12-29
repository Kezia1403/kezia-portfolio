// Vercel serverless function: stores the editable portfolio content in a private Vercel Blob store.
// GET is public. POST checks the password. PUT saves (password required).
import { createHash, timingSafeEqual } from 'node:crypto';
import { get, put } from '@vercel/blob';

const FILE = 'content.json';
const ART = ['colleges', 'code', 'xray', 'wave', 'bars'];

const hash = (v) => createHash('sha256').update(v).digest();
function allowed(req) {
  const password = process.env.ADMIN_PASSWORD || '';
  const given = String(req.headers.authorization || '').replace(/^Bearer /, '');
  // A short password is treated as not set, because it could be guessed.
  return password.length >= 12 && timingSafeEqual(hash(given), hash(password));
}

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const link = (v) => (/^https:\/\//.test(str(v, 300)) ? str(v, 300) : '');
const list = (v) => (Array.isArray(v) ? v.slice(0, 60) : []);

// Keeps only the expected fields, so nothing unexpected is ever published.
export function clean(data) {
  return {
    projects: list(data?.projects).map((p, i) => ({
      id: str(p.id, 60) || `project-${i}`,
      title: str(p.title, 100),
      subtitle: str(p.subtitle, 100),
      lead: p.lead === true,
      color: str(p.color, 20),
      art: ART.includes(p.art) ? p.art : 'code',
      summary: str(p.summary, 400),
      problem: str(p.problem, 800),
      objective: str(p.objective, 800),
      contribution: str(p.contribution, 1500),
      tech: list(p.tech).map((t) => str(t, 40)).filter(Boolean),
      results: list(p.results).map((r) => [str(r?.[0], 30), str(r?.[1], 100)]).filter((r) => r[0] && r[1]),
      repo: link(p.repo),
      screenshots: list(p.screenshots).map((s) => str(s, 300)).filter((s) => /^(https:\/\/|\/[^/])/.test(s)),
    })).filter((p) => p.title),
    moreProjects: list(data?.moreProjects).map((m) => ({ title: str(m.title, 100), text: str(m.text, 400), tech: str(m.tech, 200) })).filter((m) => m.title),
    experience: list(data?.experience).map((e) => ({ title: str(e.title, 120), detail: str(e.detail, 600), meta: str(e.meta, 80), color: str(e.color, 20) })).filter((e) => e.title),
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'GET') {
      const file = await get(FILE, { access: 'private', useCache: false });
      const content = file?.stream ? clean(await new Response(file.stream).json()) : null;
      return res.status(200).json({ content });
    }
    if (req.method !== 'POST' && req.method !== 'PUT') {
      res.setHeader('Allow', 'GET, POST, PUT');
      return res.status(405).json({ error: 'Method not allowed' });
    }
    if (!allowed(req)) {
      await new Promise((done) => setTimeout(done, 1000)); // slows down password guessing
      return res.status(401).json({ error: 'Wrong password, or ADMIN_PASSWORD is not set (12 characters or more)' });
    }
    if (req.method === 'POST') return res.status(200).json({ ok: true });
    if (!req.body || !['projects', 'moreProjects', 'experience'].every((k) => Array.isArray(req.body[k]))) {
      return res.status(400).json({ error: 'Invalid content' });
    }
    const content = clean(req.body);
    await put(FILE, JSON.stringify(content), { access: 'private', allowOverwrite: true, contentType: 'application/json' });
    return res.status(200).json({ ok: true, content });
  } catch (error) {
    console.error('Content request failed', error);
    return res.status(500).json({ error: 'Storage is not available. Check the Blob store in Vercel.' });
  }
}
