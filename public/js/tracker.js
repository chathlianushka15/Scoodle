// This page is only for logged-in users
if (!getToken()) location.href = '/login.html';

const STATUSES = ['saved', 'applied', 'shortlisted', 'rejected'];
const ICONS = { hackathon: '💻', competition: '🏆', webinar: '🎥', conference: '🎤', government: '🏛️', funding: '💰', scholarship: '🎓' };

let records = [];   // all tracker records of this user
let current = '';   // '' means "All"

// Draw the tabs with a count on each
function renderTabs() {
  const tabs = ['', ...STATUSES];
  document.getElementById('tabs').innerHTML = tabs
    .map((s) => {
      const count = s ? records.filter((r) => r.status === s).length : records.length;
      return `<span class="chip ${current === s ? 'active' : ''}" data-tab="${s}">${s || 'All'} (${count})</span>`;
    })
    .join('');
}

function cardHtml(r) {
  const o = r.opportunity;
  if (!o) return ''; // the opportunity was deleted by an admin

  const badge = r.daysLeft === null
    ? ''
    : `<span class="badge ${r.daysLeft <= 7 ? 'urgent' : ''}">${r.daysLeft < 0 ? 'Closed' : r.daysLeft + ' days left'}</span>`;

  const options = STATUSES
    .map((s) => `<option value="${s}" ${s === r.status ? 'selected' : ''}>${s}</option>`)
    .join('');

  return `
    <div class="card">
      <div class="thumb t-${esc(o.type)}">${o.poster ? `<img src="${esc(o.poster)}" alt="poster" />` : (ICONS[o.type] || '✨')}</div>
      <div class="card-body">
        <div class="badges">
          <span class="badge">${esc(o.type)}</span>
          <span class="badge ${o.cost === 'free' ? 'free' : ''}">${esc(o.cost)}</span>
          ${badge}
        </div>
        <h3>${esc(o.title)}</h3>
        <div class="org">${esc(o.organizer)}${o.deadline ? ' · Deadline ' + esc(o.deadline) : ''}</div>
        <select class="status-select" data-id="${r.id}">${options}</select>
        <div class="actions">
          <a class="btn" href="${safeUrl(o.link)}" target="_blank" rel="noopener">View</a>
          <button class="btn ghost" data-remove="${r.id}">Remove</button>
        </div>
      </div>
    </div>`;
}

function render() {
  renderTabs();
  const shown = current ? records.filter((r) => r.status === current) : records;
  const html = shown.map(cardHtml).join('');
  document.getElementById('list').innerHTML =
    html || '<div class="msg">Nothing here yet. Go to Explore and click Save on an opportunity.</div>';
}

async function load() {
  try {
    records = await api('/applications/me');
    // Closest deadline first, records with no deadline go last
    records.sort((a, b) => {
      if (a.daysLeft === null) return 1;
      if (b.daysLeft === null) return -1;
      return a.daysLeft - b.daysLeft;
    });
    render();
  } catch (e) {
    // An expired token means the user must log in again
    if (/token|login/i.test(e.message)) { localStorage.clear(); location.href = '/login.html'; return; }
    document.getElementById('list').innerHTML = `<div class="msg">${esc(e.message)}</div>`;
  }
}

// Event delegation: one listener for tabs, status dropdowns and remove buttons
document.addEventListener('click', async (e) => {
  const tab = e.target.closest('[data-tab]');
  if (tab) { current = tab.dataset.tab; render(); }

  const remove = e.target.closest('[data-remove]');
  if (remove) {
    try {
      await api('/applications/' + remove.dataset.remove, { method: 'DELETE' });
      records = records.filter((r) => r.id !== Number(remove.dataset.remove));
      render();
    } catch (err) { alert(err.message); }
  }
});

document.addEventListener('change', async (e) => {
  if (!e.target.classList.contains('status-select')) return;
  try {
    await api('/applications/' + e.target.dataset.id, {
      method: 'PATCH',
      body: JSON.stringify({ status: e.target.value }),
    });
    const rec = records.find((r) => r.id === Number(e.target.dataset.id));
    if (rec) rec.status = e.target.value;
    render(); // refresh the counts on the tabs
  } catch (err) { alert(err.message); }
});

load();