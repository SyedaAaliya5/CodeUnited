function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Opens a clean print-optimized Project Roadmap PDF view (or downloads printable HTML
 * if popup blocking prevents opening a new window).
 */
export function exportRoadmapPdf(project, roadmap) {
  if (!project || !roadmap) return;

  const summary = roadmap.summary || {};
  const today = new Date().toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const phaseSections = (roadmap.phases || [])
    .map((phase, idx) => {
      const deps =
        phase.dependencies?.length > 0 ? phase.dependencies.join(', ') : 'None (Start phase)';
      const taskRows = (phase.tasks || [])
        .map(
          (t) => `
          <tr>
            <td><strong>${esc(t.title)}</strong>${t.description ? `<br/><small style="color:#6c736e">${esc(t.description)}</small>` : ''}</td>
            <td>${esc(t.assignee || 'Unassigned')}</td>
            <td>${esc(t.deadline || '—')}</td>
            <td>${esc(t.priority)}</td>
            <td><strong>${esc(t.status)}</strong></td>
          </tr>`
        )
        .join('');

      return `
      <div class="phase">
        <div class="phase-head">
          <div>
            <div class="phase-num">Phase ${idx + 1} &middot; ${esc(phase.priority)} Priority</div>
            <h3>${esc(phase.name)}</h3>
            <p>${esc(phase.description)}</p>
          </div>
          <div class="phase-meta">
            <strong>Week ${esc(phase.startWeek)} – ${esc(phase.endWeek)}</strong><br/>
            <span>${esc(phase.estimatedDurationLabel)}</span>
          </div>
        </div>
        <div class="phase-info">
          <span><strong>Dependencies:</strong> ${esc(deps)}</span>
          <span><strong>Expected Outcome:</strong> ${esc(phase.expectedOutcome)}</span>
        </div>
        <table>
          <thead><tr><th>Task</th><th>Assignee</th><th>Deadline</th><th>Priority</th><th>Status</th></tr></thead>
          <tbody>${taskRows || '<tr><td colspan="5" style="color:#6c736e;font-style:italic;">No tasks in this phase.</td></tr>'}</tbody>
        </table>
      </div>`;
    })
    .join('');

  const risksHtml =
    (summary.delayRisks || []).length > 0
      ? `<div class="risks">
          <h2>Delay Risks &amp; Mitigation Suggestions</h2>
          <ul>
            ${summary.delayRisks
              .map(
                (r) =>
                  `<li><strong>${esc(r.taskTitle)} (${esc(r.phaseName)}):</strong> ${esc(r.reason)} <em>Suggestion:</em> ${esc(r.suggestion)}</li>`
              )
              .join('')}
          </ul>
        </div>`
      : '';

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: https:; style-src 'unsafe-inline'; script-src 'unsafe-inline';" />
  <title>BriefReady AI Roadmap – ${esc(project.name)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #171c19; background: #fff; margin: 0; padding: 28px; }
    .header { background: #0b2e22; color: #fff; padding: 24px 28px; border-radius: 12px; margin-bottom: 20px; }
    .header small { color: #a7f3d0; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; font-weight: 700; }
    .header h1 { margin: 6px 0 4px; font-size: 22px; }
    .header p { margin: 0; font-size: 12px; color: rgba(255,255,255,0.75); }
    .kpis { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin-bottom: 20px; }
    .kpi { border: 1px solid #e5e2d9; border-radius: 10px; padding: 12px; background: #faf8f4; }
    .kpi .k { font-size: 10px; text-transform: uppercase; color: #6c736e; font-weight: 700; }
    .kpi .v { font-size: 20px; font-weight: 700; color: #0b2e22; margin-top: 4px; }
    .phase { border: 1px solid #e5e2d9; border-radius: 12px; margin-bottom: 16px; overflow: hidden; page-break-inside: avoid; }
    .phase-head { display: flex; justify-content: space-between; gap: 16px; padding: 14px 18px; background: #f6f3ec; border-bottom: 1px solid #e5e2d9; }
    .phase-num { font-size: 10px; text-transform: uppercase; font-weight: 700; color: #047857; }
    .phase-head h3 { margin: 3px 0; font-size: 15px; color: #0b2e22; }
    .phase-head p { margin: 0; font-size: 12px; color: #48504b; }
    .phase-meta { text-align: right; font-size: 12px; color: #0b2e22; white-space: nowrap; }
    .phase-meta span { color: #6c736e; font-size: 11px; }
    .phase-info { display: flex; flex-wrap: wrap; gap: 16px; padding: 8px 18px; font-size: 11px; color: #48504b; background: #faf8f4; border-bottom: 1px solid #e5e2d9; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { padding: 8px 12px; border-bottom: 1px solid #eeeae0; text-align: left; vertical-align: top; }
    th { font-size: 10px; text-transform: uppercase; color: #6c736e; background: #fff; }
    .risks { border: 1px solid #fecaca; background: #fef2f2; border-radius: 10px; padding: 14px 18px; margin-bottom: 18px; }
    .risks h2 { margin: 0 0 8px; font-size: 14px; color: #991b1b; }
    .risks ul { margin: 0; padding-left: 18px; font-size: 12px; line-height: 1.55; color: #7f1d1d; }
    .print-bar { margin-bottom: 14px; display: flex; justify-content: flex-end; gap: 8px; }
    .print-bar button { background: #0b2e22; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; }
    @media print { .print-bar { display: none; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="print-bar">
    <button onclick="window.print()">Print / Save as PDF</button>
  </div>
  <div class="header">
    <small>BriefReady AI &middot; Project Roadmap &amp; Task Plan</small>
    <h1>${esc(project.name)}</h1>
    <p>Exported ${esc(today)} &middot; ${esc(roadmap.totalWeeks)} weeks &middot; ${(roadmap.phases || []).length} development phases</p>
  </div>
  <div class="kpis">
    <div class="kpi"><div class="k">Total Tasks</div><div class="v">${esc(summary.totalTasks ?? 0)}</div></div>
    <div class="kpi"><div class="k">Completed</div><div class="v">${esc(summary.completedTasks ?? 0)}</div></div>
    <div class="kpi"><div class="k">Pending</div><div class="v">${esc(summary.pendingTasks ?? 0)}</div></div>
    <div class="kpi"><div class="k">Overdue</div><div class="v">${esc(summary.overdueTasks ?? 0)}</div></div>
    <div class="kpi"><div class="k">Completion</div><div class="v">${esc(summary.completionPercentage ?? 0)}%</div></div>
  </div>
  ${risksHtml}
  ${phaseSections}
</body>
</html>`;

  const printWin = window.open('', '_blank', 'width=1024,height=768');
  if (printWin) {
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
    printWin.focus();
    window.setTimeout(() => {
      try {
        printWin.print();
      } catch {
        // User can click the Print / Save as PDF button manually
      }
    }, 350);
    return;
  }

  // Fallback download if popups are blocked
  const slug = (project.name || 'roadmap')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `briefready-roadmap-${slug}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
