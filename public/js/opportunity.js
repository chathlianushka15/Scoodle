const id = new URLSearchParams(location.search).get('id');

const SOURCE_LABELS = {
  'confs.tech': 'confs.tech (open-source conference dataset)',
  gitnation: 'GitNation public API',
  hackclub: 'Hack Club events API',
  ctftime: 'CTFtime.org (open API)',
  codeforces: 'Codeforces API',
  opportunitydesk: 'Opportunity Desk (public feed)',
  curated: 'Curated sample data',
  'unstop-sample': 'Sample data',
  'youth-forum-sample': 'Sample data',
  manual: 'Community submission',
};

const fact = (label, value) =>
  value ? `<div class="fact"><div class="lbl">${esc(label)}</div><div>${esc(value)}</div></div>` : '';

async function saveOpp(btn, oppId) {
  if (!getToken()) return (location.href = '/login.html');
  try {
    await api('/applications', { method: 'POST', body: JSON.stringify({ opportunityId: Number(oppId) }) });
    btn.textContent = 'Saved ✓';
  } catch (err) {
    btn.textContent = err.message === 'Already in your tracker' ? 'Saved ✓' : 'Error';
  }
}

// Builds the application form from the questions stored in the opportunity
function formHtml(o, alreadyApplied) {
  const questions = (o.form && o.form.questions) || [];
  if (!questions.length) return '';

  if (!getToken()) {
    return `<div class="apply-box"><h2>Apply on Scoodle</h2><p>This opportunity has an application form. <a href="/login.html"><strong>Log in</strong></a> to fill it.</p></div>`;
  }
  if (alreadyApplied) {
    return `<div class="apply-box"><h2>Apply on Scoodle</h2><p class="success">You have already applied. Track it in <a href="/tracker.html"><strong>My Tracker</strong></a>.</p></div>`;
  }

  const fields = questions.map((q) => {
    const label = `<label for="${esc(q.id)}">${esc(q.label)}${q.required ? ' <span class="req">*</span>' : ''}</label>`;
    if (q.type === 'textarea') return `${label}<textarea id="${esc(q.id)}" rows="4" ${q.required ? 'required' : ''}></textarea>`;
    if (q.type === 'select') {
      return `${label}<select id="${esc(q.id)}" ${q.required ? 'required' : ''}><option value="">Choose...</option>${q.options.map((op) => `<option>${esc(op)}</option>`).join('')}</select>`;
    }
    return `${label}<input id="${esc(q.id)}" type="text" ${q.required ? 'required' : ''} />`;
  }).join('');

  return `
    <div class="apply-box">
      <h2>Apply on Scoodle</h2>
      <form id="applyForm">${fields}<button class="btn" type="submit">Submit application</button></form>
      <div class="auth-error" id="applyError"></div>
      <div class="success" id="applyOk"></div>
    </div>`;
}

async function load() {
  const box = document.getElementById('detail');
  try {
    const o = await api('/opportunities/' + id);
    const img = o.poster || o.image;
    const age = o.ageMin || o.ageMax ? `${o.ageMin || 'Any'} to ${o.ageMax || 'Any'} years` : 'No age limit stated';
    const when = o.startDate
      ? (o.endDate && o.endDate !== o.startDate ? `${o.startDate} to ${o.endDate}` : o.startDate)
      : null;
    const left = daysLeft(o.deadline);
    const source = SOURCE_LABELS[o.source] || o.source || 'Unknown';
    document.title = o.title + ' | Scoodle';

    // Has this student already applied through the form?
    let alreadyApplied = false;
    if (getToken() && o.form && o.form.questions && o.form.questions.length) {
      try {
        const mine = await api('/responses/mine');
        alreadyApplied = mine.some((r) => r.opportunityId === o.id);
      } catch (e) { /* ignore: the form still shows */ }
    }

    box.innerHTML = `
      <a class="back" href="/category.html?type=${esc(o.type)}">← Back to ${esc(o.type)}s</a>
      <div class="detail-box">
        <div class="detail-img t-${esc(o.type)}">${coverHtml(o)}${img ? `<img src="${esc(img)}" alt="" onerror="this.remove()" />` : ''}</div>
        <div class="detail-main">
          <div class="badges">
            <span class="badge">${esc(o.type)}</span>
            <span class="badge ${o.cost === 'free' ? 'free' : ''}">${esc(o.cost)}</span>
            <span class="badge">${esc(o.mode)}</span>
            ${left !== null ? `<span class="badge ${left <= 7 ? 'urgent' : ''}">${left < 0 ? 'Closed' : left + ' days left'}</span>` : ''}
          </div>
          <h1>${esc(o.title)}</h1>
          <p class="muted">by ${esc(o.organizer)}</p>

          <div class="facts">
            ${fact(o.startDate ? 'Event date' : 'Deadline', when || o.deadline || 'Not announced')}
            ${fact('Location', o.location || (o.mode === 'online' ? 'Online' : ''))}
            ${fact('Format', o.mode)}
            ${fact('Cost', o.cost === 'varies' ? 'Varies. Check the official site' : o.cost)}
            ${fact('Age', age)}
            ${fact('Countries', (o.countries || []).join(', ') || 'Open internationally or not stated')}
            ${fact('Selection', o.selection || 'open')}
            ${fact('Listed from', source)}
          </div>

          <h2>About</h2>
          <p>${esc(o.description || 'Details are on the official website.')}</p>
          ${o.eligibility ? `<h2>Eligibility</h2><p>${esc(o.eligibility)}</p>` : ''}
          ${o.benefits ? `<h2>What you get</h2><p>${esc(o.benefits)}</p>` : ''}
          ${o.howToApply ? `<h2>How to apply</h2><p>${esc(o.howToApply)}</p>` : ''}
          ${(o.tags || []).length ? `<div class="badges" style="margin-top:14px">${o.tags.map((t) => `<span class="badge">${esc(t)}</span>`).join('')}</div>` : ''}

          ${formHtml(o, alreadyApplied)}

          <div class="note">Details can change. Always confirm dates, prices and eligibility on the official website before you register.</div>

          <div class="actions" style="margin-top:20px">
            ${o.link ? `<a class="btn ${o.form && o.form.questions && o.form.questions.length ? 'ghost' : ''}" href="${safeUrl(o.link)}" target="_blank" rel="noopener">${o.form && o.form.questions && o.form.questions.length ? 'Organizer website ↗' : 'Go to official website ↗'}</a>` : ''}            <button class="btn ghost" id="saveBtn">Save</button>
          </div>
        </div>
      </div>

      <h2 class="section">More ${esc(o.type)}s</h2>
      <div class="grid" id="related"></div>
      <div style="height:60px"></div>`;

    document.getElementById('saveBtn').onclick = (e) => saveOpp(e.target, o.id);

    // Submit the application form
    const form = document.getElementById('applyForm');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        document.getElementById('applyError').textContent = '';
        const answers = {};
        o.form.questions.forEach((q) => { answers[q.id] = document.getElementById(q.id).value.trim(); });
        try {
          await api('/responses', { method: 'POST', body: JSON.stringify({ opportunityId: o.id, answers }) });
          form.remove();
          document.getElementById('applyOk').textContent = 'Application submitted! It is now marked as applied in your tracker.';
        } catch (err) {
          document.getElementById('applyError').textContent = err.message;
        }
      });
    }

    const rel = await api(`/opportunities?type=${encodeURIComponent(o.type)}&limit=6`);
    showCards(document.getElementById('related'), rel.results.filter((r) => r.id !== o.id).slice(0, 3), 'No related opportunities yet.');
  } catch (e) {
    box.innerHTML = `<div class="msg">${esc(e.message)}</div>`;
  }
}

// Save buttons on the related cards
document.addEventListener('click', (e) => {
  const save = e.target.closest('[data-save]');
  if (save) saveOpp(save, save.dataset.save);
});

load();
