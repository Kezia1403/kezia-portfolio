import { useEffect, useState } from 'react';
import { projects, moreProjects } from './data/projects.js';
import { experience } from './data/experience.js';

// The content written in the code. It shows until something is saved from the admin page,
// and whenever the saved content cannot be loaded.
export const defaults = { projects, moreProjects, experience };

let request;
const load = () => (request ??= fetch('/api/content')
  .then((res) => (res.ok ? res.json() : null))
  .then((data) => data?.content ?? defaults)
  .catch(() => defaults));

export const setContent = (content) => { request = Promise.resolve(content); };

export function useContent() {
  const [content, set] = useState(defaults);
  useEffect(() => { load().then(set); }, []);
  return content;
}
