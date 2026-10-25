const TYPES = ['conference', 'hackathon', 'competition', 'webinar', 'government', 'funding', 'scholarship'];
const SUBS = {
  conference: 'Free, paid and merit-based conferences.',
  hackathon: 'Build something in a weekend.',
  competition: 'Case studies, pitches and design challenges.',
  webinar: 'Free sessions you can join from home.',
  government: 'Schemes and challenges from MyGov, MY Bharat and more.',
  funding: 'Grants and seed funding.',
  scholarship: 'Money for your studies.',
};

const type = new URLSearchParams(location.search).get('type');
const current = TYPES.includes(type) ? type : 'conference';
let page = 1;

// Title and the tab bar linking to every category
document.getElementById('catTitle').textContent = current[0].toUpperCase() + current.slice(1) + 's';
document.getElementById('catSub').textContent = SUBS[current];
document.getElementById('catTabs').innerHTML = TYPES
  .map((t) => `<a class="chip ${t === current ? 'active' : ''}" href="/category.html?type=${t}">${t}</a>`)
  .join('');

async function load() {
  const list = document.getElementById('list');
  const pager = document.getElementById('pager');
  try {
    const params = new URLSearchParams({ type: current, page, limit: 9 });
    ['cost', 'selection', 'mode'].forEach((id) => {
      const v = document.getElementById(id).value;
      if (v) params.set(id, v);
    });
    const data = await api('/opportunities?' + params.toString());
    showCards(list, data.results, 'Nothing here yet. Try changing the filters.');
    pager.innerHTML = data.pages > 1
      ? `<button class="btn ghost" id="prev" ${data.page <= 1 ? 'disabled' : ''}>Prev</button>
         <span>Page ${data.page} of ${data.pages}</span>
         <button class="btn ghost" id="next" ${data.page >= data.pages ? 'disabled' : ''}>Next</button>`
      : '';
  } catch (e) {
    list.innerHTML = `<div class="msg">${esc(e.message)}</div>`;
  }
}

['cost', 'selection', 'mode'].forEach((id) => {
  document.getElementById(id).onchange = () => { page = 1; load(); };
});

document.addEventListener('click', async (e) => {
  if (e.target.id === 'prev') { page--; load(); }
  if (e.target.id === 'next') { page++; load(); }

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

load();