const db = require('../utils/db');

const HEADERS = { 'User-Agent': 'Mozilla/5.0 (Scoodle student project)' };
const keyOf = (title, deadline) => `${title.toLowerCase().replace(/[^a-z0-9]/g, '')}|${deadline || ''}`;
const clean = (s, n) => String(s || '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').replace(/[<>]/g, '').trim().slice(0, n);
const isUrl = (u) => /^https?:\/\//i.test(u || '');

// ---------- Source 1: CTFtime (cybersecurity competitions) ----------
async function loadCtftime() {
  const now = Math.floor(Date.now() / 1000);
  const url = `https://ctftime.org/api/v1/events/?limit=30&start=${now}&finish=${now + 90 * 86400}`;
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const events = await res.json();

  return events.map((e) => {
    const desc = clean(e.description, 700);
    const org = (e.organizers && e.organizers[0] && e.organizers[0].name) || 'CTFtime';
    return {
      title: clean(e.title, 150),
      type: 'competition',
      organizer: clean(org, 100),
      description: desc || 'A cybersecurity Capture The Flag competition. See the official page for details.',
      mode: e.onsite ? 'offline' : 'online',
      cost: /\bfree\b/i.test(e.description || '') ? 'free' : 'varies',
      deadline: e.start.slice(0, 10),
      startDate: e.start.slice(0, 10),
      endDate: e.finish ? e.finish.slice(0, 10) : null,
      location: clean(e.location, 80) || (e.onsite ? 'On-site' : 'Online'),
      link: isUrl(e.url) ? e.url : e.ctftime_url,
      image: isUrl(e.logo) ? e.logo.replace('ctftime.org//media', 'ctftime.org/media') : '',
      tags: ['cybersecurity', 'ctf', (e.format || 'jeopardy').toLowerCase()],
      eligibility: e.restrictions === 'Academic' ? 'Academic teams only (students).' : e.restrictions === 'Open' ? 'Open to everyone.' : clean(e.restrictions, 120),
      benefits: clean(e.prizes, 300),
      howToApply: `Register on the official website, or see the CTFtime page: ${e.ctftime_url}`,
      source: 'ctftime',
    };
  });
}

// ---------- Source 2: Codeforces (coding contests) ----------
async function loadCodeforces() {
  const res = await fetch('https://codeforces.com/api/contest.list', { headers: HEADERS, signal: AbortSignal.timeout(10000) });
  const body = await res.json();
  if (body.status !== 'OK') throw new Error(body.comment || 'API error');

  return body.result
    .filter((c) => c.phase === 'BEFORE' && c.startTimeSeconds)
    .sort((a, b) => a.startTimeSeconds - b.startTimeSeconds)
    .slice(0, 10)
    .map((c) => {
      const start = new Date(c.startTimeSeconds * 1000).toISOString().slice(0, 10);
      const end = new Date((c.startTimeSeconds + (c.durationSeconds || 0)) * 1000).toISOString().slice(0, 10);
      const hours = Math.round(((c.durationSeconds || 0) / 3600) * 10) / 10;
      return {
        title: clean(c.name, 150),
        type: 'competition',
        organizer: 'Codeforces',
        description: `${c.type || 'Rated'} programming contest on Codeforces, lasting about ${hours} hours. Solve algorithm problems against the clock.`,
        mode: 'online',
        cost: 'free',
        deadline: start,
        startDate: start,
        endDate: end,
        location: 'Online',
        link: `https://codeforces.com/contests/${c.id}`,
        image: '',
        tags: ['coding', 'algorithms', 'contest'],
        eligibility: 'Needs a free Codeforces account.',
        benefits: 'Rating points and a place on the leaderboard.',
        howToApply: 'Log in to Codeforces and register for the contest.',
        source: 'codeforces',
      };
    });
}

async function run() {
  let items = [];
  for (const [name, loader] of [['CTFtime', loadCtftime], ['Codeforces', loadCodeforces]]) {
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
    if (!o.title || seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  fresh.forEach((o, i) => {
    existing.push({
      id: Date.now() + i,
      title: o.title, type: o.type, organizer: o.organizer, description: o.description,
      mode: o.mode, cost: o.cost, deadline: o.deadline, startDate: o.startDate, endDate: o.endDate,
      location: o.location, link: o.link, tags: o.tags, image: o.image,
      eligibility: o.eligibility, ageMin: null, ageMax: null, countries: [],
      benefits: o.benefits, howToApply: o.howToApply, selection: 'open',
      status: 'approved', submittedBy: null, source: o.source, createdAt: new Date().toISOString(),
    });
  });

  await db.write('opportunities', existing);
  console.log(`Added ${fresh.length} new competitions (${fresh.filter((o) => o.image).length} with logos)`);
}

run();