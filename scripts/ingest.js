const fs = require('fs').promises;
const path = require('path');
const db = require('../utils/db');

const TYPES = ['hackathon', 'competition', 'webinar', 'conference', 'government', 'funding', 'scholarship'];
const MODES = ['online', 'offline', 'hybrid'];

// Each source has its own field names, so each gets a mapper that
// converts a raw record into OUR format (this is "normalization")
const SOURCES = [
  {
    name: 'unstop-sample',
    file: 'unstop-sample.json',
    map: (r) => ({
      title: r.name, type: r.category, organizer: r.host, deadline: r.last_date,
      cost: /free/i.test(r.fee) ? 'free' : 'paid', mode: 'online',
      link: r.url, tags: r.skills,
    }),
  },
  {
    name: 'youth-forum-sample',
    file: 'youth-forum-sample.json',
    map: (r) => ({
      title: r.title, type: r.kind, organizer: r.organiser, deadline: r.deadline,
      cost: /free/i.test(r.price) ? 'free' : 'paid', mode: r.mode,
      link: r.link, tags: r.topics,
    }),
  },
    {
    name: 'curated',
    file: 'curated.json',
    map: (r) => r, // already in our format
  },
];

// Duplicate key: title (letters and numbers only, lowercase) + deadline
const keyOf = (o) => `${o.title.toLowerCase().replace(/[^a-z0-9]/g, '')}|${o.deadline || ''}`;

async function runIngest() {
  const existing = await db.read('opportunities');
  const seen = new Set(existing.map(keyOf));   // Set = fast duplicate check
  const summary = { added: 0, duplicates: 0, invalid: 0, bySource: {} };
  let counter = 0;

  for (const source of SOURCES) {
    summary.bySource[source.name] = 0;
    try {
      const raw = await fs.readFile(path.join(__dirname, 'sources', source.file), 'utf-8');
      const records = JSON.parse(raw);

      for (const r of records) {
        const o = source.map(r);

        // Skip records with missing or unknown data
        if (!o.title || !TYPES.includes(o.type)) { summary.invalid++; continue; }

        // Skip duplicates (already in database or in an earlier source)
        if (seen.has(keyOf(o))) { summary.duplicates++; continue; }
        seen.add(keyOf(o));

        existing.push({
          id: Date.now() + counter++,
          title: o.title.trim(),
          type: o.type,
          organizer: o.organizer,
          description: o.description || '',
          image: o.image || '',
          eligibility: o.eligibility || '',
          ageMin: o.ageMin || null,
          ageMax: o.ageMax || null,
          countries: o.countries || ['India'],
          benefits: o.benefits || '',
          howToApply: o.howToApply || '',
          selection: o.selection || 'open',
          mode: MODES.includes(o.mode) ? o.mode : 'online',
          cost: o.cost,
          deadline: o.deadline || null,
          link: o.link || '',
          tags: (o.tags || []).map((t) => t.toLowerCase()),
          status: 'approved',
          submittedBy: null,
          source: source.name,
          createdAt: new Date().toISOString(),
        });
        summary.added++;
        summary.bySource[source.name]++;
      }
    } catch (err) {
      console.error(`Source "${source.name}" failed: ${err.message}`);
    }
  }

  await db.write('opportunities', existing);
  return summary;
}

module.exports = runIngest;

// If run directly with "npm run ingest", execute and print the result
if (require.main === module) {
  runIngest().then((s) => console.log('Ingestion complete:', s));
}