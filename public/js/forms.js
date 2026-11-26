// Admin only (the server enforces it too, with 401 and 403)
const me = getUser();
if (!getToken() || !me || me.role !== 'admin') location.href = '/login.html';

const $ = (id) => document.getElementById(id);

// Search opportunities and fill the dropdown
$('findBtn').onclick = async () => {
  try {
    const q = $('findQ').value.trim();
    const data = await api(`/opportunities?limit=50${q ? '&q=' + encodeURIComponent(q) : ''}`);
    $('oppSelect').innerHTML = '<option value="">Choose...</option>' +
      data.results.map((o) => `<option value="${o.id}">${esc(o.title)}${o.form && o.form.questions && o.form.questions.length ? ' (has form)' : ''}</option>`).join('');
  } catch (e) { $('formError').textContent = e.message; }
};
$('findQ').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('findBtn').click(); });

// When an opportunity is chosen, show its existing questions in the text box
$('oppSelect').onchange = async () => {
  $('formError').textContent = '';
  $('formOk').textContent = '';
  $('responses').innerHTML = '<div class="muted">Click View responses.</div>';
  if (!$('oppSelect').value) return;
  try {
    const o = await api('/opportunities/' + $('oppSelect').value);
    const qs = (o.form && o.form.questions) || [];
    $('qText').value = qs.map((q) => [q.label, q.type, q.required ? 'yes' : 'no', q.options.join(', ')].filter((x, i) => i < 3 || x).join(' | ')).join('\n');
  } catch (e) { $('formError').textContent = e.message; }
};

// Turn the typed lines into question objects
function parseQuestions(text) {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
    const p = line.split('|').map((x) => x.trim());
    return {
      label: p[0],
      type: (p[1] || 'text').toLowerCase(),
      required: /^(yes|y|true|required)$/i.test(p[2] || ''),
      options: p[3] ? p[3].split(',').map((x) => x.trim()).filter(Boolean) : [],
    };
  });
}

$('saveForm').onclick = async () => {
  $('formError').textContent = '';
  $('formOk').textContent = '';
  if (!$('oppSelect').value) return ($('formError').textContent = 'Choose an opportunity first');
  try {
    await api(`/opportunities/${$('oppSelect').value}/form`, {
      method: 'PATCH',
      body: JSON.stringify({ questions: parseQuestions($('qText').value) }),
    });
    $('formOk').textContent = 'Form saved. Open the opportunity page to see it.';
  } catch (e) { $('formError').textContent = e.message; }
};

$('viewResp').onclick = async () => {
  $('formError').textContent = '';
  if (!$('oppSelect').value) return ($('formError').textContent = 'Choose an opportunity first');
  try {
    const data = await api('/responses/opportunity/' + $('oppSelect').value);
    if (!data.responses.length) {
      $('responses').innerHTML = '<div class="muted">No responses yet.</div>';
      return;
    }
    const head = data.questions.map((q) => `<th>${esc(q.label)}</th>`).join('');
    const rows = data.responses.map((r) => `
      <tr>
        <td>${esc(r.applicant ? r.applicant.name : 'Unknown')}<br /><span class="org">${esc(r.applicant ? r.applicant.email : '')}</span></td>
        ${data.questions.map((q) => `<td>${esc(r.answers[q.id] || '')}</td>`).join('')}
        <td>${esc(r.createdAt.slice(0, 10))}</td>
      </tr>`).join('');
    $('responses').innerHTML = `<div class="table-wrap"><table class="resp-table"><thead><tr><th>Applicant</th>${head}<th>Date</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  } catch (e) { $('formError').textContent = e.message; }
};

$('findBtn').click();