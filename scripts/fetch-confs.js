const db = require('../utils/db');
const getMeta = require('../utils/meta');

const TOPICS = ['javascript', 'python', 'data', 'devops', 'security', 'ux', 'general'];
const YEARS = [new Date().getFullYear(), new Date().getFullYear() + 1];
const BRANCHES = ['main', 'master'];
const BASE = 'https://raw.githubusercontent.com/tech-conferences/conference-data';

const keyOf = (title, deadline) => `${title.toLowerCase().replace(/[^a-z0-9]/g, '')}|${deadline || ''}`;

async function getJson(year, topic) {
  for (const branch of BRANCHES) {
    try {
      const res = await fetch(`${BASE}/${branch}/conferences/${year}/${topic}.json`);
      if (res.ok) return await res.json();
    } catch (err) { /* try next branch */ }
  }
  return [];
}

async function run() {
  const today = new Date().toISOString().slice(0, 10);
  const all = [];

  for (const year of YEARS) {
    for (const topic of TOPICS) {
      const confs = await getJson(year, topic);
      confs.forEach((c) => all.push({ ...c, topic }));
    }
  }
  console.log(`Downloaded ${all.length} conferences`);

  const existing = await db.read('opportunities');
  const seen = new Set(existing.map((o) => keyOf(o.title, o.deadline)));

  const fresh = all
    .filter((c) => c.name && c.url && /^\d{4}-\d{2}-\d{2}$/.test(c.startDate || '') && c.startDate >= today)
    .filter((c) => !seen.has(keyOf(c.name, c.startDate)))
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(0, 25);

  const metas = await Promise.all(fresh.map((c) => getMeta(c.url)));

  fresh.forEach((c, i) => {
    const place = [c.city, c.country].filter(Boolean).join(', ');
    const online = /online/i.test(c.country || '') || /online/i.test(c.city || '');
    existing.push({
      id: Date.now() + i,
      title: c.name,
      type: 'conference',
      organizer: place || 'See official website',
      description: metas[i].description || `${c.topic} conference${place ? ' in ' + place : ''}. See the official website for tickets and the programme.`,
      mode: online ? 'online' : 'offline',
      cost: 'varies',
      deadline: c.startDate,
      startDate: c.startDate,
      endDate: c.endDate || null,
      location: online ? 'Online' : place,
      link: c.url,
      tags: [c.topic],
      image: metas[i].image,
      eligibility: '',
      ageMin: null,
      ageMax: null,
      countries: c.country && !online ? [c.country] : [],
      benefits: '',
      howToApply: c.cfpUrl ? `Call for speakers: ${c.cfpUrl}` : 'Register on the official website.',
      selection: 'open',
      status: 'approved',
      submittedBy: null,
      source: 'confs.tech',
      createdAt: new Date().toISOString(),
    });
  });

  await db.write('opportunities', existing);
  console.log(`Added ${fresh.length} conferences (${metas.filter((m) => m.image).length} with images, ${metas.filter((m) => m.description).length} with real descriptions)`);
}

run();