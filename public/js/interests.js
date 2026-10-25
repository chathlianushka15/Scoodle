if (!getToken()) location.href = '/login.html';

const $ = (id) => document.getElementById(id);
const selected = new Set(); // the tags the user has picked
let allTags = [];

function render() {
  $('tagChips').innerHTML = allTags
    .map((t) => `<span class="chip ${selected.has(t) ? 'active' : ''}" data-tag="${esc(t)}">${esc(t)}</span>`)
    .join('') || '<div class="msg">No tags yet.</div>';
}

async function load() {
  try {
    // Two API calls at the same time: all tags, and this user's saved interests
    const [tags, me] = await Promise.all([api('/feed/tags'), api('/auth/me')]);
    allTags = tags;
    me.interests.forEach((i) => selected.add(i));
    render();
  } catch (e) {
    if (/token|login/i.test(e.message)) { localStorage.clear(); location.href = '/login.html'; return; }
    $('msg').textContent = e.message;
  }
}

// Click a chip to select or unselect it
$('tagChips').addEventListener('click', (e) => {
  const chip = e.target.closest('[data-tag]');
  if (!chip) return;
  const t = chip.dataset.tag;
  selected.has(t) ? selected.delete(t) : selected.add(t);
  render();
});

$('saveBtn').onclick = async () => {
  try {
    await api('/feed/interests', { method: 'PUT', body: JSON.stringify({ interests: [...selected] }) });
    $('msg').textContent = 'Saved! Check the For You button on Explore.';
  } catch (e) {
    $('msg').textContent = e.message;
  }
};

load();