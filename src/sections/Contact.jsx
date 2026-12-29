import { useState } from 'react';
import Reveal from '../components/Reveal.jsx';
import { EmailLink, GitHubLink, LinkedInLink, ResumeButton } from '../components/Links.jsx';
import { profile } from '../data/profile.js';

export default function Contact() {
  const [v, setV] = useState({ name: '', email: '', message: '' });
  const [err, setErr] = useState({});
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const mailto = `mailto:${profile.email}?subject=${encodeURIComponent(`Portfolio enquiry from ${v.name}`)}&body=${encodeURIComponent(`${v.message}\n\n${v.name}\n${v.email}`)}`;
  const submit = async (e) => {
    e.preventDefault();
    const x = {};
    if (v.name.trim().length < 2) x.name = 'Please enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) x.email = 'Please enter a valid email address.';
    if (v.message.trim().length < 10) x.message = 'Please write at least 10 characters.';
    setErr(x); setNote(''); setFailed(false);
    if (Object.keys(x).length) { e.currentTarget.elements[Object.keys(x)[0]].focus(); return; }
    const website = e.currentTarget.elements.website.value;
    setSending(true);
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...v, website }) });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error('not sent');
      setV({ name: '', email: '', message: '' });
      setNote('Message sent. Thank you!');
    } catch {
      setFailed(true);
      setNote('Sorry, your message was not sent.');
    } finally {
      setSending(false);
    }
  };
  const field = (id, label, props) => {
    const Tag = props.rows ? 'textarea' : 'input';
    return (
      <label htmlFor={id}>{label}
        <Tag id={id} name={id} value={v[id]} onChange={(e) => setV({ ...v, [id]: e.target.value })} aria-invalid={!!err[id]} aria-describedby={err[id] ? `${id}-e` : undefined} {...props} />
        {err[id] && <span id={`${id}-e`} className="error">{err[id]}</span>}
      </label>
    );
  };
  return (
    <section id="contact" className="section contact">
      <div className="wrap split">
        <Reveal>
          <h2>Let’s talk</h2>
          <p className="lede">I’m looking for Data Analyst and Data Science internships.</p>
          <div className="socials col"><EmailLink /><LinkedInLink /><GitHubLink /></div>
          <div className="actions"><ResumeButton /></div>
        </Reveal>
        <Reveal>
          <form noValidate onSubmit={submit}>
            {field('name', 'Name', { autoComplete: 'name' })}
            {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
            {field('message', 'Message', { rows: 5 })}
            <input type="text" name="website" tabIndex="-1" autoComplete="off" aria-hidden="true" style={{ display: 'none' }} />
            <button className="btn btn-fill" type="submit" disabled={sending}>{sending ? 'Sending…' : 'Send message'}</button>
            <p role="status" className="status">{note} {failed && <a href={mailto}>Send it from your email app instead.</a>}</p>
          </form>
        </Reveal>
      </div>
    </section>
  );
}
