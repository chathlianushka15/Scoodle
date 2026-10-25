const TYPES = ['hackathon', 'competition', 'webinar', 'conference', 'government', 'funding', 'scholarship'];
const ICONS = { hackathon: '💻', competition: '🏆', webinar: '🎥', conference: '🎤', government: '🏛️', funding: '💰', scholarship: '🎓' };
const state = { type: '', page: 1, forYou: false };

// Days left until the deadline (null if no deadline)
const daysLeft = (d) => (d ? Math.ceil((new Date(d) - Date.now()) / 86400000) : null);

function cardHtml(o) {
  const left = daysLeft(o.deadline);
  const deadlineBadge = o.deadline
    ? `<span class="badge ${left <= 7 ? 'urgent' : ''}">${left < 0 ? 'Closed' : left + ' days left'}</span>`
    : '';
  return `
    <div class="card">
      <div class="thumb t-${esc(o.type)}">${o.poster ? `<img src="${esc(o.poster)}" alt="poster" />` : (ICONS[o.type] || '✨')}</div>
      <div class="card-body">
        <div class="badges">
          <span class="badge">${esc(o.type)}</span>
          <span class="badge ${o.cost === 'free' ? 'free' : ''}">${esc(o.cost)}</span>
          <span class="badge">${esc(o.mode)}</span>
          ${deadlineBadge}
        </div>
        <h3>${esc(o.title)}</h3>
        <div class="org">${esc(o.organizer)}${o.deadline ? ' · Deadline ' + esc(o.deadline) : ''}</div>
        ${o.matchedInterests && o.matchedInterests.length ? `<div class="org">Matches: ${o.matchedInterests.map(esc).join(', ')}</div>` : ''}
        <div class="actions">
          <a class="btn" href="${safeUrl(o.link)}" target="_blank" rel="noopener">View</a>
          <button class="btn ghost" data-save="${o.id}">Save</button>
        </div>
      </div>
    </div>`;
}

function showCards(el, items, emptyText) {
  el.innerHTML = items.length ? items.map(cardHtml).join('') : `<div class="msg">${emptyText}</div>`;
}

// Chips for opportunity types
function renderChips() {
  const all = ['', ...TYPES];
  document.getElementById('chips').innerHTML = all
    .map((t) => `<span class="chip ${state.type === t ? 'active' : ''}" data-type="${t}">${t || 'All'}</span>`)
    .join('');
}

async function loadClosing() {
  try {
    const items = await api('/opportunities/closing-soon');
    showCards(document.getElementById('closing'), items, 'Nothing closing this week.');
  } catch (e) {
    document.getElementById('closing').innerHTML = `<div class="msg">${esc(e.message)}</div>`;
  }
}

async function loadList() {
  const list = document.getElementById('list');
  const pager = document.getElementById('pager');
  try {
    if (state.forYou) {
      // Personalised feed (works without login too, then it is just the general feed)
      const data = await api('/feed');
      document.getElementById('listTitle').textContent = data.personalised ? 'For You' : 'Trending (log in and pick interests for a personalised feed)';
      showCards(list, data.results, 'No opportunities yet.');
      pager.innerHTML = '';
      return;
    }
    document.getElementById('listTitle').textContent = 'All opportunities';

    // Build the query string from the filters (query params)
    const params = new URLSearchParams({ page: state.page, limit: 9 });
    const q = document.getElementById('q').value.trim();
    if (q) params.set('q', q);
    if (state.type) params.set('type', state.type);
    ['cost', 'mode', 'sort'].forEach((id) => {
      const v = document.getElementById(id).value;
      if (v) params.set(id, v);
    });

    const data = await api('/opportunities?' + params.toString());
    showCards(list, data.results, 'No opportunities match your filters.');
    pager.innerHTML = data.pages > 1
      ? `<button class="btn ghost" id="prev" ${data.page <= 1 ? 'disabled' : ''}>Prev</button>
         <span>Page ${data.page} of ${data.pages}</span>
         <button class="btn ghost" id="next" ${data.page >= data.pages ? 'disabled' : ''}>Next</button>`
      : '';
  } catch (e) {
    list.innerHTML = `<div class="msg">${esc(e.message)}</div>`;
  }
}

// Events
document.getElementById('searchBtn').onclick = () => { state.forYou = false; state.page = 1; loadList(); };
document.getElementById('q').addEventListener('keydown', (e) => { if (e.key === 'Enter') document.getElementById('searchBtn').click(); });
['cost', 'mode', 'sort'].forEach((id) => {
  document.getElementById(id).onchange = () => { state.forYou = false; state.page = 1; loadList(); };
});
document.getElementById('forYouBtn').onclick = () => { state.forYou = !state.forYou; loadList(); };

// Event delegation: one listener handles all chips, pager buttons and Save buttons
document.addEventListener('click', async (e) => {
  const chip = e.target.closest('[data-type]');
  if (chip) { state.type = chip.dataset.type; state.page = 1; state.forYou = false; renderChips(); loadList(); }
  if (e.target.id === 'prev') { state.page--; loadList(); }
  if (e.target.id === 'next') { state.page++; loadList(); }

  const save = e.target.closest('[data-save]');
  if (save) {
    if (!getToken()) return (location.href = '/login.html');
    try {
      await api('/applications', { method: 'POST', body: JSON.stringify({ opportunityId: Number(save.dataset.save) }) });
      save.textContent = 'Saved ✓';
    } catch (err) {
      save.textContent = err.message === 'Already in your tracker' ? 'Saved ✓' : 'Error';
    }
  }
});

renderChips();
loadClosing();
loadList();