import { useState } from 'react';
import { defaults, setContent } from '../content.js';

// [key, label, type]
const forms = {
  experience: { label: 'Achievements', blank: { title: '', detail: '', meta: '', color: 'rose' }, fields: [['title', 'Title'], ['detail', 'What happened', 'area'], ['meta', 'Date or team']] },
  moreProjects: { label: 'More projects', blank: { title: '', text: '', tech: '' }, fields: [['title', 'Title'], ['text', 'Short description', 'area'], ['tech', 'Technologies']] },
  projects: {
    label: 'Featured projects',
    blank: { id: '', title: '', subtitle: '', lead: false, color: 'sage', art: 'code', summary: '', problem: '', objective: '', contribution: '', tech: [], results: [], repo: '', screenshots: [] },
    fields: [['title', 'Title'], ['subtitle', 'Subtitle (optional)'], ['summary', 'Summary', 'area'], ['problem', 'Problem', 'area'], ['objective', 'Objective', 'area'], ['contribution', 'My contribution', 'area'],
      ['tech', 'Technologies, separated by commas', 'tech'], ['results', 'Results, one per line: 90% | accuracy', 'results'], ['repo', 'GitHub link (https://...)'], ['art', 'Picture', 'art']],
  },
};
const toText = (value, type) => (type === 'tech' ? value.join(', ') : type === 'results' ? value.map((r) => r.join(' | ')).join('\n') : value);
const fromText = (value, type) => (type === 'tech' ? value.split(',').map((t) => t.trim()).filter(Boolean)
  : type === 'results' ? value.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((r) => r[0] && r[1]) : value);
const draftOf = (kind, item) => Object.fromEntries(forms[kind].fields.map(([key, , type]) => [key, toText(item[key] ?? '', type)]));

export default function Admin() {
  const [password, setPassword] = useState('');
  const [content, setData] = useState(null);
  const [kind, setKind] = useState('experience');
  const [editing, setEditing] = useState(null); // { index, draft }; index -1 means new
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const call = async (method, body) => {
    const res = await fetch('/api/content', { method, headers: { 'Content-Type': 'application/json', ...(method !== 'GET' && { Authorization: `Bearer ${password}` }) }, body: body && JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'The request failed.');
    return data;
  };
  const run = async (task) => {
    setBusy(true); setNote('');
    try { await task(); } catch (error) { setNote(error.message); } finally { setBusy(false); }
  };
  // If loading fails, stop here, so that saved work is never overwritten with old content.
  const login = (e) => {
    e.preventDefault();
    run(async () => {
      await call('POST');
      const data = await call('GET');
      setData(data.content ?? defaults);
    });
  };
  const save = (next, done) => run(async () => {
    const data = await call('PUT', next);
    setData(data.content); setContent(data.content); setEditing(null); setNote(done);
  });

  if (!content) {
    return (
      <section className="section"><div className="wrap admin">
        <h2>Admin</h2>
        <form onSubmit={login}>
          <label htmlFor="pw">Password<input id="pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
          <button className="btn btn-fill" disabled={busy}>{busy ? 'Checking…' : 'Log in'}</button>
          <p role="status" className="status">{note}</p>
        </form>
      </div></section>
    );
  }

  const items = content[kind];
  const form = forms[kind];
  const replace = (list) => ({ ...content, [kind]: list });
  const submit = (e) => {
    e.preventDefault();
    const old = editing.index < 0 ? form.blank : items[editing.index];
    const item = { ...old };
    form.fields.forEach(([key, , type]) => { item[key] = fromText(editing.draft[key], type); });
    if (!item.title.trim()) { setNote('Please enter a title.'); return; }
    if (items.some((other, i) => i !== editing.index && other.title === item.title.trim())) { setNote('Another entry already has this title.'); return; }
    if (kind === 'projects' && !item.id) item.id = `p-${Date.now()}`;
    save(replace(editing.index < 0 ? [item, ...items] : items.map((x, i) => (i === editing.index ? item : x))), 'Saved. Your site now shows this.');
  };
  const remove = (i) => { if (window.confirm(`Delete "${items[i].title}"?`)) save(replace(items.filter((_, n) => n !== i)), 'Deleted.'); };
  const up = (i) => { const list = [...items]; [list[i - 1], list[i]] = [list[i], list[i - 1]]; save(replace(list), 'Order saved.'); };

  return (
    <section className="section"><div className="wrap admin">
      <h2>Admin</h2>
      <div className="actions">
        {Object.entries(forms).map(([key, f]) => <button key={key} className={`btn btn-small ${key === kind ? 'btn-fill' : 'btn-outline'}`} onClick={() => { setKind(key); setEditing(null); setNote(''); }}>{f.label}</button>)}
      </div>
      <p role="status" className="status">{note}</p>
      {editing ? (
        <form onSubmit={submit}>
          {form.fields.map(([key, label, type]) => {
            const props = { id: `a-${key}`, value: editing.draft[key], onChange: (e) => setEditing({ ...editing, draft: { ...editing.draft, [key]: e.target.value } }) };
            return (
              <label key={key} htmlFor={props.id}>{label}
                {type === 'art' ? <select {...props}><option value="code">Code</option><option value="bars">Bar chart</option><option value="colleges">List</option><option value="xray">X-ray</option><option value="wave">Sound wave</option></select>
                  : type === 'area' || type === 'results' ? <textarea rows={3} {...props} /> : <input {...props} />}
              </label>
            );
          })}
          <div className="actions">
            <button className="btn btn-fill" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
            <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          <button className="btn btn-fill" onClick={() => { setNote(''); setEditing({ index: -1, draft: draftOf(kind, form.blank) }); }}>Add new</button>
          <ul className="admin-list">
            {items.map((item, i) => (
              <li key={item.title}>
                <span>{item.title}</span>
                <div className="actions">
                  <button className="btn btn-small btn-outline" disabled={busy || i === 0} onClick={() => up(i)} aria-label={`Move ${item.title} up`}>↑</button>
                  <button className="btn btn-small btn-outline" disabled={busy} onClick={() => setEditing({ index: i, draft: draftOf(kind, item) })}>Edit</button>
                  <button className="btn btn-small btn-outline" disabled={busy} onClick={() => remove(i)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div></section>
  );
}
