// Only admins should see this page (the server also enforces it with 401/403)
const me = getUser();
if (!getToken() || !me || me.role !== 'admin') location.href = '/login.html';

const $ = (id) => document.getElementById(id);

// One stat tile
const tile = (label, value) =>
  `<div class="stat"><div class="num">${esc(value)}</div><div class="lbl">${esc(label)}</div></div>`;

async function loadStats() {
  try {
    const s = await api('/admin/stats');
    const o = s.opportunities;
    const types = Object.entries(o.byType).map(([k, v]) => `${k}: ${v}`).join(' · ');
    $('stats').innerHTML =
      tile('Users', s.users) +
      tile('Approved', o.approved) +
      tile('Pending', o.pending) +
      tile('Closing this week', o.closingSoon) +
      tile('Tracker records', s.applications.total) +
      `<div class="stat wide"><div class="lbl">By type</div><div>${esc(types) || 'No data'}</div></div>`;
  } catch (e) {
    $('stats').innerHTML = `<div class="msg">${esc(e.message)}</div>`;
  }
}

async function loadPending() {
  try {
    const list = await api('/opportunities/pending');
    $('pending').innerHTML = list.length
      ? list.map((o) => `
        <div class="row">
          <div>
            <strong>${esc(o.title)}</strong>
            <div class="org">${esc(o.type)} · ${esc(o.organizer)} · ${esc(o.cost)} · ${esc(o.mode)}${o.deadline ? ' · ' + esc(o.deadline) : ''}</div>
            ${o.link ? `<a class="org" href="${safeUrl(o.link)}" target="_blank" rel="noopener">${esc(o.link)}</a>` : ''}
          </div>
          <div class="row-actions">
            <button class="btn" data-approve="${o.id}">Approve</button>
            <button class="btn ghost" data-reject="${o.id}">Reject</button>
          </div>
        </div>`).join('')
      : '<div class="msg">No pending submissions.</div>';
  } catch (e) {
    $('pending').innerHTML = `<div class="msg">${esc(e.message)}</div>`;
  }
}

// Run the aggregation script through the API
$('ingestBtn').onclick = async () => {
  $('ingestBtn').disabled = true;
  $('ingestResult').textContent = 'Running...';
  try {
    const data = await api('/admin/ingest', { method: 'POST' });
    const s = data.summary;
    $('ingestResult').textContent = `Done: ${s.added} added, ${s.duplicates} duplicates skipped, ${s.invalid} invalid.`;
    loadStats();
  } catch (e) {
    $('ingestResult').textContent = e.message;
  }
  $('ingestBtn').disabled = false;
};

// Approve or reject (reject = delete). One listener for all buttons.
document.addEventListener('click', async (e) => {
  const approve = e.target.closest('[data-approve]');
  const reject = e.target.closest('[data-reject]');
  try {
    if (approve) await api(`/opportunities/${approve.dataset.approve}/approve`, { method: 'PATCH' });
    if (reject) {
      if (!confirm('Reject and delete this submission?')) return;
      await api(`/opportunities/${reject.dataset.reject}`, { method: 'DELETE' });
    }
    if (approve || reject) { loadPending(); loadStats(); }
  } catch (err) { alert(err.message); }
});

loadStats();
loadPending();