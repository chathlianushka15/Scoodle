// Only logged-in users can submit
if (!getToken()) location.href = '/login.html';

const $ = (id) => document.getElementById(id);

$('submitForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('error').textContent = '';
  $('success').textContent = '';

  // Turn "ai, business" into ["ai", "business"]
  const tags = $('tags').value.split(',').map((t) => t.trim()).filter(Boolean);

  const body = {
    title: $('title').value.trim(),
    organizer: $('organizer').value.trim(),
    type: $('type').value,
    cost: $('cost').value,
    mode: $('mode').value,
    deadline: $('deadline').value || undefined, // empty date is not sent
    link: $('link').value.trim(),
    description: $('description').value.trim(),
    tags,
  };

  try {
    const item = await api('/opportunities', { method: 'POST', body: JSON.stringify(body) });
    // Students get "pending", admins get "approved" straight away
    $('success').textContent = item.status === 'pending'
      ? 'Thanks! Your submission is waiting for admin approval.'
      : 'Published! (Admin submissions go live immediately.)';
    $('submitForm').reset();
  } catch (err) {
    if (/token|login/i.test(err.message)) { localStorage.clear(); location.href = '/login.html'; return; }
    $('error').textContent = err.message;
  }
});