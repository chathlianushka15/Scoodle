const db = require('../utils/db');

const HEADERS = { 'User-Agent': 'Mozilla/5.0 (Scoodle student project)' };
const REGIONS = ['Africa', 'America', 'Asia', 'Australia and Oceania', 'Europe'];
const API = 'https://opportunitydesk.org/wp-json/wp/v2/posts';

const keyOf = (title, deadline) => `${title.toLowerCase().replace(/[^a-z0-9]/g, '')}|${deadline || ''}`;
const isUrl = (u) => /^https?:\/\//i.test(u || '');

const decode = (s) => String(s || '')
  .replace(/&#8217;|&#8216;|&rsquo;|&lsquo;/g, "'")
  .replace(/&#8220;|&#8221;|&ldquo;|&rdquo;/g, '"')
  .replace(/&#8211;|&#8212;|&ndash;|&mdash;/g, '-')
  .replace(/&#038;|&amp;/g, '&')
  .replace(/&nbsp;|&#160;/g, ' ')
  .replace(/&hellip;|&#8230;/g, '...')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n));

// Turns HTML into plain text
const text = (html) =>
  decode(String(html || '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<[^>]+>/g, ' '))
    .replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();

const cut = (s, n) => (s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, '') + '...');

// Map the site's categories to Scoodle's 7 types. Returns null for jobs, blogs, etc.
function pickType(cats) {
  const has = (...names) => names.some((n) => cats.includes(n));
  if (has('Conferences')) return 'conference';
  if (has('Contests', 'Awards')) return 'competition';
  if (has('Scholarships', 'Undergraduate', 'Masters/Postgraduate', 'PhD', 'Postdoctoral', 'Fellowships', 'Study Abroad')) return 'scholarship';
  if (has('Grants', 'Funding', 'Grants and Funding')) return 'funding';
  return null;
}

// "Deadline: December 31, 2026" -> "2026-12-31" (null if unspecified)
function parseDeadline(str) {
  const m = str.match(/Deadline:\s*([A-Za-z]+\s+\d{1,2},?\s*\d{4}|\d{1,2}\s+[A-Za-z]+,?\s*\d{4})/i);
  if (!m) return null;
  const d = new Date(m[1].replace(',', '') + ' UTC');
  return isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

// Reads the text under a bold heading such as "Eligibility" or "Benefits"
function section(html, name) {
  const re = new RegExp(`<strong>\\s*${name}\\s*<\\/strong>([\\s\\S]*?)(?=<p>\\s*<strong>|$)`, 'i');
  const m = html.match(re);
  return m ? text(m[1]) : '';
}

async function getPage(page) {
  const url = `${API}?per_page=50&page=${page}&_embed=wp:featuredmedia,wp:term`;
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(15000) });
  if (!res.ok) return [];
  return res.json();
}

function mapPost(p) {
  const cats = ((p._embedded && p._embedded['wp:term'] && p._embedded['wp:term'][0]) || []).map((t) => decode(t.name));
  const type = pickType(cats);
  if (!type) return null;

  // Keep posts open to Asia (or with no region listed)
  const regions = cats.filter((c) => REGIONS.includes(c));
  if (regions.length && !regions.includes('Asia')) return null;

  const html = (p.content && p.content.rendered) || '';
  const deadline = parseDeadline(text(p.excerpt && p.excerpt.rendered) || text(html.slice(0, 400)));
  if (deadline && deadline < new Date().toISOString().slice(0, 10)) return null; // expired

  const paras = (html.match(/<p>[\s\S]*?<\/p>/g) || []).map(text).filter((t) => t.length > 60 && !/^Deadline:/i.test(t));
  const description = cut(paras.slice(0, 2).join(' ') || text(p.excerpt && p.excerpt.rendered), 450);

  const am = html.match(/<a[^>]+href="([^"]+)"[^>]*>\s*(?:Click here to apply|Apply[^<]*)\s*<\/a>/i);
  const applyUrl = am && isUrl(am[1]) ? am[1] : '';

  const media = p._embedded && p._embedded['wp:featuredmedia'] && p._embedded['wp:featuredmedia'][0];
  const image = media && isUrl(media.source_url) ? media.source_url : '';

  const title = cut(text(p.title && p.title.rendered), 150);
  const tags = cats.filter((c) => !REGIONS.includes(c)).map((c) => c.toLowerCase()).slice(0, 4);

  return {
    title, type,
    organizer: 'Opportunity Desk listing',
    description: description || 'See the official page for details.',
    mode: /online|virtual|remote/i.test(description) ? 'online' : 'offline',
    cost: 'varies',
    deadline,
    link: applyUrl || p.link,
    image,
    tags: ['global', ...tags],
    eligibility: cut(section(html, 'Eligibility'), 400),
    benefits: cut(section(html, 'Benefits'), 300),
    howToApply: `${applyUrl ? 'Apply on the official page. ' : ''}Full listing: ${p.link}`,
    source: 'opportunitydesk',
  };
}

async function run() {
  let posts = [];
  for (let page = 1; page <= 3; page++) {
    try {
      const batch = await getPage(page);
      if (!batch.length) break;
      posts = posts.concat(batch);
    } catch (err) {
      console.error(`Page ${page} failed: ${err.message}`);
      break;
    }
  }
  console.log(`Downloaded ${posts.length} posts`);

  const items = posts.map(mapPost).filter((o) => o && o.title);
  console.log(`${items.length} are relevant and still open`);

  const existing = await db.read('opportunities');
  const seen = new Set(existing.map((o) => keyOf(o.title, o.deadline)));
  const fresh = items.filter((o) => {
    const k = keyOf(o.title, o.deadline);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  fresh.forEach((o, i) => {
    existing.push({
      id: Date.now() + i,
      title: o.title, type: o.type, organizer: o.organizer, description: o.description,
      mode: o.mode, cost: o.cost, deadline: o.deadline, startDate: null, endDate: null,
      location: '', link: o.link, tags: o.tags, image: o.image,
      eligibility: o.eligibility, ageMin: null, ageMax: null, countries: [],
      benefits: o.benefits, howToApply: o.howToApply, selection: 'application-based',
      status: 'approved', submittedBy: null, source: o.source, createdAt: new Date().toISOString(),
    });
  });

  await db.write('opportunities', existing);
  const byType = fresh.reduce((a, o) => ((a[o.type] = (a[o.type] || 0) + 1), a), {});
  console.log(`Added ${fresh.length} new opportunities`, byType);
}

run();