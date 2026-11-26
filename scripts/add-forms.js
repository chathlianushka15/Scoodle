const db = require('../utils/db');

// Only the opportunities we seeded ourselves get a Scoodle form.
// Anything fetched from an API keeps its link to the official page.
const HOSTED_SOURCES = ['curated', 'unstop-sample', 'youth-forum-sample'];

const q = (label, type, required, options = []) => ({ label, type, required, options });

// A tailored form for each type of opportunity
const FORMS = {
  hackathon: [
    q('Full name', 'text', true),
    q('College', 'text', true),
    q('Year of study', 'select', true, ['1st', '2nd', '3rd', '4th']),
    q('Team name (if you have one)', 'text', false),
    q('Why do you want to join?', 'textarea', true),
  ],
  competition: [
    q('Full name', 'text', true),
    q('College', 'text', true),
    q('Year of study', 'select', true, ['1st', '2nd', '3rd', '4th']),
    q('Relevant skills or past experience', 'textarea', true),
  ],
  conference: [
    q('Full name', 'text', true),
    q('College or organisation', 'text', true),
    q('Why do you want to attend?', 'textarea', true),
  ],
  government: [
    q('Full name', 'text', true),
    q('State', 'text', true),
    q('Your age', 'text', true),
    q('Why are you applying?', 'textarea', true),
  ],
  funding: [
    q('Full name', 'text', true),
    q('Startup name', 'text', true),
    q('Stage', 'select', true, ['Idea', 'Prototype', 'Launched']),
    q('Describe your idea in a few lines', 'textarea', true),
  ],
  scholarship: [
    q('Full name', 'text', true),
    q('College and course', 'text', true),
    q('Latest percentage or CGPA', 'text', true),
    q('Why do you deserve this scholarship?', 'textarea', true),
  ],
  webinar: [
    q('Full name', 'text', true),
    q('Year of study', 'select', true, ['1st', '2nd', '3rd', '4th']),
    q('A question for the speaker (optional)', 'text', false),
  ],
};

async function run() {
  const list = await db.read('opportunities');
  let added = 0;

  list.forEach((o) => {
    if (!HOSTED_SOURCES.includes(o.source)) return;                 // API data: no form
    if (o.form && o.form.questions && o.form.questions.length) return; // already has one
    const template = FORMS[o.type];
    if (!template) return;
    o.form = { questions: template.map((x, i) => ({ id: 'q' + (i + 1), ...x })) };
    added++;
  });

  await db.write('opportunities', list);
  console.log(`Added forms to ${added} opportunities`);
}

run();