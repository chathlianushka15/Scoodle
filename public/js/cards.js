const ICONS = { hackathon: '💻', competition: '🏆', webinar: '🎥', conference: '🎤', government: '🏛️', funding: '💰', scholarship: '🎓' };

// Days left until the deadline (null if no deadline)
const daysLeft = (d) => (d ? Math.ceil((new Date(d) - Date.now()) / 86400000) : null);

// Designed cover used when an opportunity has no image: initials + type label
function coverHtml(o) {
  const initials = String(o.title || '')
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || 'S';
  return `<div class="cover"><div class="cover-initials">${esc(initials)}</div><div class="cover-type">${esc(o.type)}</div></div>`;
}

function cardHtml(o) {
  const left = daysLeft(o.deadline);
  const deadlineBadge = o.deadline
    ? `<span class="badge ${left <= 7 ? 'urgent' : ''}">${left < 0 ? 'Closed' : left + ' days left'}</span>`
    : '';
  const img = o.poster || o.image;
  return `
    <div class="card">
      <a href="/opportunity.html?id=${o.id}" class="thumb t-${esc(o.type)}">${coverHtml(o)}${img ? `<img src="${esc(img)}" alt="" loading="lazy" onerror="this.remove()" />` : ''}</a>
      <div class="card-body">
        <div class="badges">
          <span class="badge">${esc(o.type)}</span>
          <span class="badge ${o.cost === 'free' ? 'free' : ''}">${esc(o.cost)}</span>
          <span class="badge">${esc(o.mode)}</span>
          ${deadlineBadge}
        </div>
        <h3><a href="/opportunity.html?id=${o.id}">${esc(o.title)}</a></h3>
        <div class="org">${esc(o.organizer)}${o.deadline ? ' · ' + esc(o.deadline) : ''}</div>
        ${o.matchedInterests && o.matchedInterests.length ? `<div class="org">Matches: ${o.matchedInterests.map(esc).join(', ')}</div>` : ''}
        <div class="actions">
          <a class="btn" href="/opportunity.html?id=${o.id}">Details</a>
          <button class="btn ghost" data-save="${o.id}">Save</button>
        </div>
      </div>
    </div>`;
}

function showCards(el, items, emptyText) {
  el.innerHTML = items.length ? items.map(cardHtml).join('') : `<div class="msg">${emptyText}</div>`;
}