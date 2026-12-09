const fmtInt = (n) => n.toLocaleString();
const fmtUsd = (n) => `$${n.toFixed(4)}`;

async function loadUsage() {
  const u = await (await fetch('/api/usage')).json();

  document.getElementById('meta').textContent = `${u.date} (UTC) · ${u.provider} · model ${u.model}`;
  document.getElementById('spent').textContent = `${fmtUsd(u.spentUsd)} spent`;
  document.getElementById('budget').textContent = `of $${u.budgetUsd.toFixed(2)} daily budget · ${fmtUsd(u.remainingUsd)} left`;
  document.getElementById('bar-fill').style.width = `${Math.min(100, (u.spentUsd / u.budgetUsd) * 100)}%`;

  const rows = document.getElementById('rows');
  const features = Object.entries(u.byFeature);
  if (features.length === 0) {
    rows.innerHTML = '<tr><td colspan="5" class="muted">No AI calls yet today.</td></tr>';
    return;
  }
  rows.replaceChildren(
    ...features.map(([name, f]) => {
      const tr = document.createElement('tr');
      [name, fmtInt(f.calls), fmtInt(f.inputTokens), fmtInt(f.outputTokens), fmtUsd(f.costUsd)].forEach((v, i) => {
        const td = document.createElement('td');
        td.textContent = v;
        if (i > 0) td.className = 'num';
        tr.append(td);
      });
      return tr;
    })
  );
}

loadUsage().catch(() => {
  document.getElementById('meta').textContent = 'Could not load usage.';
});
