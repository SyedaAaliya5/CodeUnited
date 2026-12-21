function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function exportReadinessPdf(project, readiness) {
  if (!project || !readiness) return;
  const today = new Date().toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const catRows = (readiness.categories || [])
    .map(
      (c) => `
      <tr>
        <td><strong>${esc(c.label)}</strong><br/><small style="color:#6c736e">${esc(c.explanation)}</small></td>
        <td style="text-align:right;white-space:nowrap;"><strong>${esc(c.score)} / ${esc(c.maxScore)}</strong></td>
        <td style="text-align:right;white-space:nowrap;">${esc(c.percentage)}%</td>
      </tr>`
    )
    .join('');

  const blockerRows = (readiness.blockers || [])
    .map((b) => `<li><strong>${esc(b.title)} (${esc(b.severity)}):</strong> ${esc(b.detail)}</li>`)
    .join('');

  const recRows = (readiness.recommendations || [])
    .map((r) => `<li><strong>${esc(r.title)} (${esc(r.impactPoints)}):</strong> ${esc(r.action)}</li>`)
    .join('');

  const checkRows = (readiness.checklist || [])
    .map(
      (item) => `
      <tr>
        <td style="width:28px;font-weight:700;color:${item.completed ? '#047857' : '#991b1b'};">${item.completed ? '✓' : '○'}</td>
        <td><strong>${esc(item.label)}</strong><br/><small style="color:#6c736e">${esc(item.detail)}</small></td>
        <td style="text-align:right;white-space:nowrap;">${item.completed ? 'Completed' : 'Pending'}</td>
      </tr>`
    )
    .join('');

  const deltaText =
    readiness.previousScore !== null && readiness.previousScore !== undefined
      ? `Previous: ${readiness.previousScore}/100 (${readiness.delta >= 0 ? '+' : ''}${readiness.delta})`
      : 'First recorded evaluation';

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: https:; style-src 'unsafe-inline'; script-src 'unsafe-inline';" />
  <title>BriefReady AI Readiness Assessment – ${esc(project.name)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #171c19; background: #fff; margin: 0; padding: 28px; }
    .header { background: #0b2e22; color: #fff; padding: 24px 28px; border-radius: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; gap: 20px; }
    .header small { color: #a7f3d0; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; font-weight: 700; }
    .header h1 { margin: 6px 0 4px; font-size: 22px; }
    .header p { margin: 0; font-size: 12px; color: rgba(255,255,255,0.75); }
    .score-box { background: rgba(255,255,255,0.1); border: 1px solid rgba(167,243,208,0.35); border-radius: 12px; padding: 14px 20px; text-align: center; min-width: 150px; }
    .score-box .num { font-size: 32px; font-weight: 800; color: #fff; line-height: 1; }
    .score-box .lvl { font-size: 11px; color: #a7f3d0; margin-top: 6px; font-weight: 700; }
    .summary { background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; padding: 14px 18px; font-size: 13px; line-height: 1.6; margin-bottom: 18px; }
    h2 { font-size: 14px; color: #0b2e22; border-bottom: 1px solid #e5e2d9; padding-bottom: 6px; margin: 20px 0 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 14px; }
    th, td { padding: 8px 10px; border-bottom: 1px solid #eeeae0; text-align: left; vertical-align: top; }
    th { font-size: 10px; text-transform: uppercase; color: #6c736e; background: #faf8f4; }
    ul { margin: 0; padding-left: 18px; font-size: 12px; line-height: 1.6; color: #48504b; }
    .print-bar { display: flex; justify-content: flex-end; margin-bottom: 12px; }
    .print-bar button { background: #0b2e22; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; }
    @media print { .print-bar { display: none; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="print-bar"><button onclick="window.print()">Print / Save as PDF</button></div>
  <div class="header">
    <div>
      <small>BriefReady AI &middot; Project Readiness Assessment</small>
      <h1>${esc(project.name)}</h1>
      <p>Exported ${esc(today)} &middot; ${esc(deltaText)}</p>
    </div>
    <div class="score-box">
      <div class="num">${esc(readiness.score)}<span style="font-size:15px;opacity:0.7;">/100</span></div>
      <div class="lvl">${esc(readiness.level)}</div>
    </div>
  </div>
  <div class="summary"><strong>Final Readiness Summary:</strong> ${esc(readiness.summary)}</div>
  <h2>Category Breakdown</h2>
  <table>
    <thead><tr><th>Evaluation Category</th><th style="text-align:right;">Score</th><th style="text-align:right;">Completion</th></tr></thead>
    <tbody>${catRows}</tbody>
  </table>
  ${blockerRows ? `<h2>Biggest Blockers Preventing 100%</h2><ul>${blockerRows}</ul>` : ''}
  ${recRows ? `<h2>Actionable Recommendations</h2><ul>${recRows}</ul>` : ''}
  <h2>Final Validation Checklist</h2>
  <table><tbody>${checkRows}</tbody></table>
</body>
</html>`;

  const printWin = window.open('', '_blank', 'width=980,height=740');
  if (printWin) {
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
    printWin.focus();
    window.setTimeout(() => {
      try {
        printWin.print();
      } catch {
        // User can trigger Print / Save as PDF manually
      }
    }, 350);
    return;
  }

  const slug = (project.name || 'readiness')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `briefready-readiness-${slug}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
