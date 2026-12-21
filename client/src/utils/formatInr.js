export function formatInr(amount = 0) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(num));
}

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates and downloads a self-contained, print-ready HTML estimation report
 * styled with the BriefReady AI emerald & deep forest palette.
 */
export function downloadEstimationReport(project, estimation) {
  if (!project || !estimation) return;

  const costRows = (estimation.costBreakdown || [])
    .map(
      (item) => `
      <tr>
        <td>${esc(item.label)}</td>
        <td style="text-align:right;">${esc(item.hours)} hrs</td>
        <td style="text-align:right;">${esc(item.percentage)}%</td>
        <td style="text-align:right;font-weight:600;">${esc(formatInr(item.costInr))}</td>
      </tr>`
    )
    .join('');

  const phaseRows = (estimation.timelinePhases || [])
    .map(
      (phase) => `
      <tr>
        <td style="font-weight:600;">${esc(phase.label)}</td>
        <td>Week ${esc(phase.startWeek)} – Week ${esc(phase.endWeek)}</td>
        <td style="text-align:right;">${esc(phase.durationWeeks)}w</td>
        <td>${esc(phase.description)}</td>
      </tr>`
    )
    .join('');

  const scenarioRows = ['minimum', 'recommended', 'premium']
    .map((key) => estimation.scenarios?.[key])
    .filter(Boolean)
    .map(
      (s) => `
      <div class="scenario ${estimation.selectedScenario === s.key ? 'active' : ''}">
        <div class="label">${esc(s.label)}</div>
        <div class="price">${esc(formatInr(s.totalCostInr))}</div>
        <div class="meta">${esc(s.durationWeeks)} weeks &middot; ${esc(s.bufferPct)}% buffer</div>
        <p>${esc(s.note)}</p>
      </div>`
    )
    .join('');

  const factorRows = (estimation.factors || [])
    .map(
      (f) => `
      <li><strong>${esc(f.label)} (${esc(f.impact)}):</strong> ${esc(f.detail)}</li>`
    )
    .join('');

  const generatedDate = new Date().toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>BriefReady AI Estimation Report – ${esc(project.name)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #171c19; background: #faf8f4; margin: 0; padding: 32px; }
    .sheet { max-width: 860px; margin: 0 auto; background: #fff; border: 1px solid #e5e2d9; border-radius: 16px; overflow: hidden; }
    .header { background: #0b2e22; color: #fff; padding: 28px 32px; }
    .header small { color: #a7f3d0; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; font-weight: 700; }
    .header h1 { margin: 8px 0 4px; font-size: 24px; }
    .header p { margin: 0; font-size: 13px; color: rgba(255,255,255,0.75); }
    .body { padding: 28px 32px; }
    .notice { background: #fef8eb; border: 1px solid #f0dca9; color: #8c5a0d; padding: 10px 14px; border-radius: 8px; font-size: 12px; margin-bottom: 22px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
    .kpi { border: 1px solid #e5e2d9; border-radius: 10px; padding: 14px; background: #faf8f4; }
    .kpi .k { font-size: 11px; color: #6c736e; text-transform: uppercase; font-weight: 600; }
    .kpi .v { font-size: 18px; font-weight: 700; color: #0b2e22; margin-top: 6px; }
    h2 { font-size: 15px; color: #0b2e22; border-bottom: 1px solid #e5e2d9; padding-bottom: 6px; margin: 24px 0 12px; }
    .scenarios { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
    .scenario { border: 1px solid #e5e2d9; border-radius: 10px; padding: 14px; }
    .scenario.active { border-color: #059669; background: #ecfdf5; }
    .scenario .label { font-size: 12px; font-weight: 700; color: #0b2e22; }
    .scenario .price { font-size: 20px; font-weight: 700; color: #047857; margin: 6px 0 2px; }
    .scenario .meta { font-size: 11px; color: #6c736e; }
    .scenario p { font-size: 11px; color: #48504b; margin: 8px 0 0; line-height: 1.5; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { padding: 10px 12px; border-bottom: 1px solid #e5e2d9; text-align: left; }
    th { background: #f6f3ec; color: #48504b; font-size: 11px; text-transform: uppercase; }
    ul { margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.65; color: #48504b; }
    .explanation { background: #f2fbf7; border: 1px solid #a7f3d0; border-radius: 10px; padding: 14px 16px; font-size: 13px; line-height: 1.6; color: #171c19; }
    .footer { padding: 16px 32px; background: #f6f3ec; border-top: 1px solid #e5e2d9; font-size: 11px; color: #6c736e; display: flex; justify-content: space-between; }
    @media print { body { background: #fff; padding: 0; } .sheet { border: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <small>BriefReady AI &middot; Project Estimation Report</small>
      <h1>${esc(project.name)}</h1>
      <p>Generated ${esc(generatedDate)} &middot; Currency: Indian Rupees (INR ₹) &middot; Rate: ${esc(formatInr(estimation.hourlyRateInr))}/hr</p>
    </div>
    <div class="body">
      <div class="notice"><strong>Indicative Estimate:</strong> Values below are indicative planning estimates derived from current project requirements and assumptions—not guaranteed quotes.</div>

      <div class="kpis">
        <div class="kpi"><div class="k">Total Cost</div><div class="v">${esc(formatInr(estimation.totalCostInr))}</div></div>
        <div class="kpi"><div class="k">Duration</div><div class="v">${esc(estimation.durationWeeks)} weeks</div></div>
        <div class="kpi"><div class="k">Team Size</div><div class="v">${esc(estimation.teamSize)} member${estimation.teamSize === 1 ? '' : 's'}</div></div>
        <div class="kpi"><div class="k">Complexity</div><div class="v">${esc(estimation.complexity)}</div></div>
      </div>

      <h2>Budget Scenarios</h2>
      <div class="scenarios">${scenarioRows}</div>

      <h2>Cost Breakdown (INR ₹)</h2>
      <table>
        <thead><tr><th>Workstream</th><th style="text-align:right;">Hours</th><th style="text-align:right;">Share</th><th style="text-align:right;">Estimated Cost</th></tr></thead>
        <tbody>${costRows}</tbody>
        <tfoot><tr><td style="font-weight:700;">Total</td><td style="text-align:right;font-weight:700;">${esc(estimation.totalHours)} hrs</td><td style="text-align:right;font-weight:700;">100%</td><td style="text-align:right;font-weight:700;color:#0b2e22;">${esc(formatInr(estimation.totalCostInr))}</td></tr></tfoot>
      </table>

      <h2>Development Timeline</h2>
      <table>
        <thead><tr><th>Phase</th><th>Window</th><th style="text-align:right;">Duration</th><th>Focus</th></tr></thead>
        <tbody>${phaseRows}</tbody>
      </table>

      <h2>Required Team &amp; Technical Skills</h2>
      <p style="font-size:13px;color:#48504b;line-height:1.6;"><strong>Roles:</strong> ${esc((estimation.requiredRoles || []).join(', '))}<br /><strong>Technical Skills:</strong> ${esc((estimation.requiredSkills || []).join(', '))}</p>

      <h2>Factors Influencing This Estimate</h2>
      <ul>${factorRows}</ul>

      <h2>Why This Estimate Is Reasonable</h2>
      <div class="explanation">${esc(estimation.explanation)}</div>
    </div>
    <div class="footer">
      <span>BriefReady AI &mdash; Clarify first. Build with confidence.</span>
      <span>Indicative Estimate &middot; INR (₹)</span>
    </div>
  </div>
</body>
</html>`;

  const slug = (project.name || 'project')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `briefready-estimate-${slug || 'report'}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
