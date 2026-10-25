const db = require('../utils/db');
const getMeta = require('../utils/meta');

const keyOf = (title, deadline) => `${title.toLowerCase().replace(/[^a-z0-9]/g, '')}|${deadline || ''}`;

// ---------- Source 1: GitNation (tech conferences) ----------
async function loadGitNation(today) {
  const res = await fetch('https://ems.gitnation.org/api/events');
  const events = await res.json();

  return events
    .filter((e) => e.startDate && e.startDate.slice(0, 10) >= today)
    .filter((e) => e.brand && e.brand.domain)
    .filter((e) => !/\((remote|offline)\)|test event|multipass/i.test(e.name))
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .slice(0, 20)
    .map((e) => {
      const loc = e.location || 'Online';
      return {
        title: e.name,
        type: 'conference',
        organizer: 'GitNation',
        tagline: e.brand.tagline || '',
        mode: /online/i.test(loc) && /&|\+/.test(loc) ? 'hybrid' : /online/i.test(loc) ? 'online' : 'offline',
        deadline: e.startDate.slice(0, 10),
        startDate: e.startDate.slice(0, 10),
        endDate: e.endDate ? e.endDate.slice(0, 10) : null,
        location: loc,
        link: e.brand.domain,
        tags: ['tech', 'conference'],
        eligibility: '',
        howToApply: 'Register on the official website.',
        source: 'gitnation',
      };
    });
}

// ---------- Source 2: Hack Club events ----------
async function loadHackClub() {
  const res = await fetch('https://ru.hackclub.com/api/v1/events');
  const body = await res.json();

  return (body.data || [])
    .filter((e) => e.name && e.url && ['upcoming', 'ongoing'].includes(e.status))
    .slice(0, 15)
    .map((e) => {
      const place = e.inPerson && e.inPerson.location;
      return {
        title: e.name,
        type: 'hackathon',
        organizer: 'Hack Club',
        tagline: e.description || '',
        mode: e.format === 'online' ? 'online' : e.format === 'in-person' ? 'offline' : e.format === 'both' ? 'hybrid' : 'online',
        deadline: e.endDate || null,
        startDate: e.startDate || null,
        endDate: e.endDate || null,
        location: place || 'Online',
        link: e.url,
        tags: ['hackathon', 'coding', ...(e.projectTypes || []).map((p) => p.toLowerCase())],
        eligibility: e.requirements || 'Hack Club programs are aimed at teenage students. Check the official page.',
        howToApply: 'Sign up on the official page.',
        source: 'hackclub',
      };
    });
}

async function run() {
  const today = new Date().toISOString().slice(0, 10);
  let items = [];

  for (const [name, loader] of [['GitNation', () => loadGitNation(today)], ['Hack Club', loadHackClub]]) {
    try {
      const list = await loader();
      console.log(`${name}: ${list.length} candidates`);
      items = items.concat(list);
    } catch (err) {
      console.error(`${name} failed: ${err.message}`);
    }
  }

  const existing = await db.read('opportunities');
  const seen = new Set(existing.map((o) => keyOf(o.title, o.deadline)));

  const fresh = items.filter((o) => {
    const k = keyOf(o.title, o.deadline);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  // Image and real description from each event's own website
  const metas = await Promise.all(fresh.map((o) => getMeta(o.link)));

  fresh.forEach((o, i) => {
    const m = metas[i];
    const fallback = `${o.tagline ? o.tagline + '. ' : ''}Location: ${o.location}. See the official website for the programme.`;
    existing.push({
      id: Date.now() + i,
      title: o.title,
      type: o.type,
      organizer: o.organizer,
      description: m.description || fallback,
      mode: o.mode,
      cost: 'varies',
      deadline: o.deadline,
      startDate: o.startDate,
      endDate: o.endDate,
      location: o.location,
      link: o.link,
      tags: o.tags,
      image: m.image,
      eligibility: o.eligibility,
      ageMin: null,
      ageMax: null,
      countries: [],
      benefits: '',
      howToApply: o.howToApply,
      selection: 'open',
      status: 'approved',
      submittedBy: null,
      source: o.source,
      createdAt: new Date().toISOString(),
    });
  });

  await db.write('opportunities', existing);
  console.log(`Added ${fresh.length} new opportunities (${metas.filter((m) => m.image).length} with images, ${metas.filter((m) => m.description).length} with real descriptions)`);
}

run();