import {
  AlignmentType,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { formatInr } from './formatInr.js';

function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugify(name = 'report') {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48) || 'report'
  );
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildPrintableHtml(report, { autoPrint = false } = {}) {
  const inc = report.includedSections || {};
  const s = report.sections || {};
  const cr = report.clarificationReport || {};
  const est = s.costEstimation;
  const rd = s.readinessScore;

  const isSafeLogo =
    typeof report.logoDataUrl === 'string' &&
    (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(report.logoDataUrl) ||
      /^https:\/\//i.test(report.logoDataUrl));
  const logoImg = isSafeLogo
    ? `<img src="${esc(report.logoDataUrl)}" alt="Logo" style="max-height:44px;max-width:140px;object-fit:contain;margin-bottom:10px;background:#fff;padding:4px 8px;border-radius:6px;" />`
    : '';

  const parts = [];

  if (inc.overview !== false) {
    parts.push(`<section><h2>1. Project Overview</h2>
      <div class="grid4">
        <div class="kpi"><small>Category</small><strong>${esc(s.overview?.category)}</strong></div>
        <div class="kpi"><small>Project Type</small><strong>${esc(s.overview?.projectType)}</strong></div>
        <div class="kpi"><small>Expected Timeline</small><strong>${esc(s.overview?.expectedTimeline)}</strong></div>
        <div class="kpi"><small>Readiness</small><strong>${s.overview?.readinessScore ?? '—'}/100</strong></div>
      </div></section>`);
  }

  parts.push(`<section><h2>Executive Summary</h2><div class="highlight">${esc(report.executiveSummary)}</div></section>`);

  if (inc.clientRequirements !== false) {
    parts.push(`<section><h2>Client Requirements (Original Request)</h2>
      <div class="quote">${esc(s.clientRequirements?.originalRequest || 'Not provided.').replace(/\n/g, '<br/>')}</div>
      ${s.clientRequirements?.additionalContext ? `<p><strong>Additional Context:</strong> ${esc(s.clientRequirements.additionalContext)}</p>` : ''}
    </section>`);
  }

  if (inc.requirementClassification !== false) {
    const { confirmed = [], unclear = [], missing = [] } = s.requirementClassification || {};
    const listHtml = (items, color, label) =>
      items.length
        ? `<h3 style="color:${color}">${label} (${items.length})</h3><ul>${items
            .map((r) => `<li><strong>${esc(r.title)}:</strong> ${esc(r.description || '')}</li>`)
            .join('')}</ul>`
        : '';
    parts.push(`<section><h2>Confirmed, Unclear &amp; Missing Requirements</h2>
      ${listHtml(confirmed, '#047857', 'Confirmed')}
      ${listHtml(unclear, '#c2410c', 'Unclear')}
      ${listHtml(missing, '#b91c1c', 'Missing')}
    </section>`);
  }

  if (inc.evidenceTracking !== false && (s.evidenceTracking || []).length > 0) {
    parts.push(`<section><h2>Evidence Tracking</h2>
      <table><thead><tr><th>Requirement</th><th>Status</th><th>Supporting Client Statement</th><th>Confidence</th></tr></thead>
      <tbody>${s.evidenceTracking
        .map(
          (e) =>
            `<tr><td><strong>${esc(e.title)}</strong></td><td>${esc(e.classification)}</td><td>${e.evidenceQuote ? `<em>"${esc(e.evidenceQuote)}"</em>` : '<span style="color:#b91c1c">No supporting statement</span>'}</td><td>${esc(e.confidenceLevel)} (${esc(e.confidenceScore)}%)</td></tr>`
        )
        .join('')}</tbody></table></section>`);
  }

  if (inc.assumptionAnalysis !== false && (s.assumptionAnalysis || []).length > 0) {
    parts.push(`<section><h2>Assumption Analysis</h2>
      <table><thead><tr><th>Assumption</th><th>Risk</th><th>Status</th><th>If Incorrect</th></tr></thead>
      <tbody>${s.assumptionAnalysis
        .map(
          (a) =>
            `<tr><td><strong>${esc(a.title)}</strong><br/><small>${esc(a.explanation)}</small></td><td>${esc(a.riskLevel)}</td><td>${esc(a.status)}</td><td>${esc(a.simulation?.ifIncorrect || '')}</td></tr>`
        )
        .join('')}</tbody></table></section>`);
  }

  if (inc.riskAssessment !== false && (s.riskAssessment || []).length > 0) {
    parts.push(`<section><h2>Risk Assessment</h2>
      <table><thead><tr><th>Risk</th><th>Severity</th><th>Category</th><th>Mitigation</th></tr></thead>
      <tbody>${s.riskAssessment
        .map(
          (r) =>
            `<tr><td><strong>${esc(r.title)}</strong></td><td>${esc(r.severity)}</td><td>${esc(r.category)}</td><td>${esc(r.mitigation)}</td></tr>`
        )
        .join('')}</tbody></table></section>`);
  }

  if (inc.costEstimation !== false && est) {
    parts.push(`<section><h2>Project Cost Estimation (INR ₹) &mdash; Indicative</h2>
      <div class="grid3">
        <div class="kpi"><small>Minimum Budget</small><strong>${esc(formatInr(est.scenarios?.minimum?.totalCostInr))}</strong></div>
        <div class="kpi" style="border-color:#059669;background:#ecfdf5;"><small>Recommended Budget</small><strong>${esc(formatInr(est.scenarios?.recommended?.totalCostInr))}</strong></div>
        <div class="kpi"><small>Premium Budget</small><strong>${esc(formatInr(est.scenarios?.premium?.totalCostInr))}</strong></div>
      </div>
      <table><thead><tr><th>Workstream</th><th style="text-align:right">Hours</th><th style="text-align:right">Share</th><th style="text-align:right">Estimated Cost</th></tr></thead>
      <tbody>${(est.costBreakdown || [])
        .map(
          (c) =>
            `<tr><td>${esc(c.label)}</td><td style="text-align:right">${esc(c.hours)}h</td><td style="text-align:right">${esc(c.percentage)}%</td><td style="text-align:right"><strong>${esc(formatInr(c.costInr))}</strong></td></tr>`
        )
        .join('')}</tbody></table></section>`);
  }

  if (inc.developmentTimeline !== false && (s.developmentTimeline || []).length > 0) {
    parts.push(`<section><h2>Development Timeline</h2>
      <table><thead><tr><th>Phase</th><th>Window</th><th>Duration</th><th>Focus</th></tr></thead>
      <tbody>${s.developmentTimeline
        .map(
          (p) =>
            `<tr><td><strong>${esc(p.label)}</strong></td><td>W${esc(p.startWeek)}–W${esc(p.endWeek)}</td><td>${esc(p.durationWeeks)}w</td><td>${esc(p.description)}</td></tr>`
        )
        .join('')}</tbody></table></section>`);
  }

  if (inc.skillsAndResources !== false) {
    parts.push(`<section><h2>Required Technical Skills &amp; Resources</h2>
      <p><strong>Roles:</strong> ${esc((s.skillsAndResources?.requiredRoles || []).join(', ') || 'TBD')}<br/>
      <strong>Skills:</strong> ${esc((s.skillsAndResources?.requiredSkills || []).join(', ') || 'TBD')}</p></section>`);
  }

  if (inc.projectRoadmap !== false && (s.projectRoadmap || []).length > 0) {
    parts.push(`<section><h2>Project Roadmap</h2>
      <table><thead><tr><th>Phase</th><th>Priority</th><th>Duration</th><th>Dependencies</th><th>Expected Outcome</th></tr></thead>
      <tbody>${s.projectRoadmap
        .map(
          (p) =>
            `<tr><td><strong>${esc(p.name)}</strong></td><td>${esc(p.priority)}</td><td>${esc(p.estimatedDurationLabel)}</td><td>${esc((p.dependencies || []).join(', ') || 'None')}</td><td>${esc(p.expectedOutcome)}</td></tr>`
        )
        .join('')}</tbody></table></section>`);
  }

  if (inc.taskPlanning !== false && (s.taskPlanning?.tasks || []).length > 0) {
    parts.push(`<section><h2>Task Planning</h2>
      <table><thead><tr><th>Task</th><th>Phase</th><th>Assignee</th><th>Deadline</th><th>Status</th></tr></thead>
      <tbody>${s.taskPlanning.tasks
        .map(
          (t) =>
            `<tr><td>${esc(t.title)}</td><td>${esc(t.phaseName)}</td><td>${esc(t.assignee)}</td><td>${esc(t.deadline || '—')}</td><td>${esc(t.status)}</td></tr>`
        )
        .join('')}</tbody></table></section>`);
  }

  if (inc.readinessScore !== false && rd) {
    parts.push(`<section><h2>Project Readiness Score</h2>
      <div class="highlight"><strong>${esc(rd.score)} / 100 &mdash; ${esc(rd.level)}</strong><br/>${esc(rd.summary)}</div></section>`);
  }

  if (inc.clientClarification !== false) {
    parts.push(`<section class="clarify"><h2>Client Clarification Report</h2>
      ${(cr.questions || []).length > 0 ? `<h3>Questions to Ask the Client</h3><ol>${cr.questions.map((q) => `<li>${esc(q)}</li>`).join('')}</ol>` : '<p>No pending client questions.</p>'}
      ${(cr.missingItems || []).length > 0 ? `<h3>Missing Project Information</h3><ul>${cr.missingItems.map((m) => `<li><strong>${esc(m.title)}:</strong> ${esc(m.description)}</li>`).join('')}</ul>` : ''}
      ${(cr.unresolvedAssumptions || []).length > 0 ? `<h3>Unresolved Assumptions</h3><ul>${cr.unresolvedAssumptions.map((a) => `<li><strong>${esc(a.title)} (${esc(a.riskLevel)} Risk):</strong> ${esc(a.explanation)}</li>`).join('')}</ul>` : ''}
    </section>`);
  }

  if (inc.finalRecommendations !== false && (s.finalRecommendations || []).length > 0) {
    parts.push(`<section><h2>Final Recommendations</h2><ul>${s.finalRecommendations
      .map((r) => `<li><strong>${esc(r.title)} (${esc(r.impact)}):</strong> ${esc(r.action)}</li>`)
      .join('')}</ul></section>`);
  }

  if (inc.nextSteps !== false) {
    parts.push(`<section><h2>Recommended Next Steps</h2>
      <ol>${(report.recommendedNextSteps || [])
        .map((n) => `<li><strong>${esc(n.action)}</strong> <em>(${esc(n.owner)} &middot; ${esc(n.priority)} priority)</em></li>`)
        .join('')}</ol>
      ${report.editedSections?.nextStepsNote ? `<p>${esc(report.editedSections.nextStepsNote)}</p>` : ''}
    </section>`);
  }

  if (report.editedSections?.customNotes) {
    parts.push(`<section><h2>Additional Notes</h2><p>${esc(report.editedSections.customNotes)}</p></section>`);
  }

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: https:; style-src 'unsafe-inline'; script-src 'unsafe-inline';" />
  <title>${esc(report.title)} – BriefReady AI Report</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #171c19; background: #fff; margin: 0; padding: 28px; font-size: 12.5px; line-height: 1.55; }
    .cover { background: #0b2e22; color: #fff; padding: 28px 32px; border-radius: 14px; margin-bottom: 22px; }
    .cover small { color: #a7f3d0; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; font-weight: 700; display: block; }
    .cover h1 { margin: 8px 0 6px; font-size: 24px; }
    .cover p { margin: 0; font-size: 12px; color: rgba(255,255,255,0.78); }
    .status-pill { display: inline-block; margin-top: 12px; background: rgba(16,185,129,0.22); border: 1px solid rgba(167,243,208,0.45); color: #ecfdf5; padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; }
    section { margin-bottom: 22px; page-break-inside: avoid; }
    h2 { font-size: 15px; color: #0b2e22; border-bottom: 1px solid #e5e2d9; padding-bottom: 5px; margin: 0 0 10px; }
    h3 { font-size: 12.5px; margin: 10px 0 5px; }
    .highlight { background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; padding: 12px 16px; }
    .quote { background: #faf8f4; border-left: 3px solid #059669; padding: 12px 16px; font-style: italic; border-radius: 0 8px 8px 0; }
    .clarify { background: #fff7ed; border: 1px solid #fed7aa; border-radius: 12px; padding: 16px 18px; }
    .grid4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
    .grid3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 12px; }
    .kpi { border: 1px solid #e5e2d9; border-radius: 8px; padding: 10px 12px; background: #faf8f4; }
    .kpi small { display: block; font-size: 10px; color: #6c736e; text-transform: uppercase; font-weight: 700; }
    .kpi strong { font-size: 14px; color: #0b2e22; }
    table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
    th, td { padding: 7px 9px; border-bottom: 1px solid #eeeae0; text-align: left; vertical-align: top; }
    th { font-size: 10px; text-transform: uppercase; color: #6c736e; background: #faf8f4; }
    ul, ol { margin: 4px 0 8px; padding-left: 18px; }
    li { margin-bottom: 4px; }
    .bar { display: flex; justify-content: flex-end; margin-bottom: 12px; }
    .bar button { background: #0b2e22; color: #fff; border: none; padding: 8px 16px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; }
    @media print { .bar { display: none; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="bar"><button onclick="window.print()">Print / Save as PDF</button></div>
  <div class="cover">
    ${logoImg}
    <small>${esc(report.companyName || 'BriefReady AI')} &middot; Final Project Report</small>
    <h1>${esc(report.title)}</h1>
    <p>Prepared for <strong>${esc(report.clientName)}</strong> &middot; Date: ${esc(report.reportDate)}</p>
    <span class="status-pill">${esc(report.projectStatus)}</span>
  </div>
  ${parts.join('\n')}
  ${autoPrint ? '<script>window.addEventListener("load",()=>setTimeout(()=>window.print(),300));</script>' : ''}
</body>
</html>`;
}

export function exportReportAsPdf(report) {
  if (!report) return;
  const html = buildPrintableHtml(report, { autoPrint: true });
  const win = window.open('', '_blank', 'width=1024,height=780');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    return;
  }
  // Fallback if popups blocked
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  triggerDownload(blob, `briefready-report-${slugify(report.title)}.html`);
}

export function printReport(report) {
  exportReportAsPdf(report);
}

export function exportProjectSummary(report) {
  if (!report) return;
  const est = report.sections?.costEstimation;
  const rd = report.sections?.readinessScore;
  const cr = report.clarificationReport || {};
  const lines = [
    `BRIEFREADY AI — PROJECT SUMMARY`,
    `================================`,
    `Project: ${report.title}`,
    `Prepared by: ${report.companyName}`,
    `Client: ${report.clientName}`,
    `Date: ${report.reportDate}`,
    `Status: ${report.projectStatus}`,
    '',
    `EXECUTIVE SUMMARY`,
    report.executiveSummary,
    '',
    `KEY SNAPSHOT`,
    `- Readiness Score: ${rd ? `${rd.score}/100 (${rd.level})` : 'Not evaluated'}`,
    `- Confirmed / Unclear / Missing: ${report.sections?.requirementClassification?.confirmed?.length ?? 0} / ${report.sections?.requirementClassification?.unclear?.length ?? 0} / ${report.sections?.requirementClassification?.missing?.length ?? 0}`,
    `- Indicative Cost (INR): ${est ? `${formatInr(est.totalCostInr)} (${est.durationWeeks} weeks, ${est.teamSize} member${est.teamSize === 1 ? '' : 's'})` : 'Not estimated'}`,
    '',
    `CLIENT CLARIFICATION QUESTIONS`,
    ...((cr.questions || []).length > 0
      ? cr.questions.map((q, i) => `${i + 1}. ${q}`)
      : ['None pending.']),
    '',
    `RECOMMENDED NEXT STEPS`,
    ...(report.recommendedNextSteps || []).map(
      (n) => `${n.step}. [${n.priority}] ${n.action} (${n.owner})`
    ),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `briefready-summary-${slugify(report.title)}.txt`);
}

export async function exportReportAsDocx(report) {
  if (!report) return;
  const inc = report.includedSections || {};
  const s = report.sections || {};
  const est = s.costEstimation;
  const rd = s.readinessScore;
  const cr = report.clarificationReport || {};

  const children = [
    new Paragraph({
      text: report.title,
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.LEFT,
    }),
    new Paragraph({
      children: [
        new TextRun({ text: `${report.companyName}  •  Prepared for ${report.clientName}  •  ${report.reportDate}`, color: '4A524D' }),
      ],
    }),
    new Paragraph({
      children: [new TextRun({ text: `Project Status: ${report.projectStatus}`, bold: true, color: '047857' })],
      spacing: { after: 240 },
    }),
    new Paragraph({ text: 'Executive Summary', heading: HeadingLevel.HEADING_1 }),
    new Paragraph({ text: report.executiveSummary || '', spacing: { after: 200 } }),
  ];

  if (inc.overview !== false && s.overview) {
    children.push(new Paragraph({ text: 'Project Overview', heading: HeadingLevel.HEADING_1 }));
    children.push(
      new Paragraph({
        text: `Category: ${s.overview.category || 'Unspecified'}  |  Type: ${s.overview.projectType || 'TBD'}  |  Expected Timeline: ${s.overview.expectedTimeline || 'TBD'}  |  Readiness: ${s.overview.readinessScore ?? '—'}/100`,
        spacing: { after: 120 },
      })
    );
  }

  if (inc.clientRequirements !== false && s.clientRequirements?.originalRequest) {
    children.push(new Paragraph({ text: 'Client Requirements (Original Request)', heading: HeadingLevel.HEADING_1 }));
    children.push(
      new Paragraph({
        children: [new TextRun({ text: s.clientRequirements.originalRequest, italics: true })],
        spacing: { after: 100 },
      })
    );
    if (s.clientRequirements.additionalContext) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: 'Additional Context: ', bold: true }),
            new TextRun({ text: s.clientRequirements.additionalContext }),
          ],
          spacing: { after: 120 },
        })
      );
    }
  }

  if (inc.requirementClassification !== false) {
    children.push(new Paragraph({ text: 'Requirements Classification', heading: HeadingLevel.HEADING_1 }));
    for (const [label, list] of [
      ['Confirmed', s.requirementClassification?.confirmed || []],
      ['Unclear', s.requirementClassification?.unclear || []],
      ['Missing', s.requirementClassification?.missing || []],
    ]) {
      children.push(new Paragraph({ text: `${label} (${list.length})`, heading: HeadingLevel.HEADING_2 }));
      for (const item of list) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            children: [
              new TextRun({ text: `${item.title}: `, bold: true }),
              new TextRun({ text: item.description || '' }),
            ],
          })
        );
      }
    }
  }

  if (inc.evidenceTracking !== false && (s.evidenceTracking || []).length > 0) {
    children.push(new Paragraph({ text: 'Evidence Tracking', heading: HeadingLevel.HEADING_1 }));
    const evRows = [
      new TableRow({
        children: ['Requirement', 'Status', 'Supporting Evidence', 'Confidence'].map(
          (h) => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: h, bold: true })] })] })
        ),
      }),
      ...s.evidenceTracking.map(
        (e) =>
          new TableRow({
            children: [
              e.title || '',
              e.classification || '',
              e.evidenceQuote ? `"${e.evidenceQuote}"` : 'No supporting statement',
              `${e.confidenceLevel || ''} (${e.confidenceScore ?? 0}%)`,
            ].map((val) => new TableCell({ children: [new Paragraph(String(val))] })),
          })
      ),
    ];
    children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: evRows }));
  }

  if (inc.assumptionAnalysis !== false && (s.assumptionAnalysis || []).length > 0) {
    children.push(new Paragraph({ text: 'Assumption Analysis', heading: HeadingLevel.HEADING_1 }));
    const asRows = [
      new TableRow({
        children: ['Assumption', 'Risk', 'Status', 'If Incorrect'].map(
          (h) => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: h, bold: true })] })] })
        ),
      }),
      ...s.assumptionAnalysis.map(
        (a) =>
          new TableRow({
            children: [
              a.title || '',
              a.riskLevel || '',
              a.status || '',
              a.simulation?.ifIncorrect || '',
            ].map((val) => new TableCell({ children: [new Paragraph(String(val))] })),
          })
      ),
    ];
    children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: asRows }));
  }

  if (inc.riskAssessment !== false && (s.riskAssessment || []).length > 0) {
    children.push(new Paragraph({ text: 'Risk Assessment', heading: HeadingLevel.HEADING_1 }));
    const rkRows = [
      new TableRow({
        children: ['Risk', 'Severity', 'Category', 'Mitigation'].map(
          (h) => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: h, bold: true })] })] })
        ),
      }),
      ...s.riskAssessment.map(
        (r) =>
          new TableRow({
            children: [r.title || '', r.severity || '', r.category || '', r.mitigation || ''].map(
              (val) => new TableCell({ children: [new Paragraph(String(val))] })
            ),
          })
      ),
    ];
    children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: rkRows }));
  }

  if (inc.costEstimation !== false && est) {
    children.push(new Paragraph({ text: 'Cost Estimation (INR ₹ — Indicative)', heading: HeadingLevel.HEADING_1 }));
    children.push(
      new Paragraph({
        text: `Total: ${formatInr(est.totalCostInr)}  |  Duration: ${est.durationWeeks} weeks  |  Team: ${est.teamSize}  |  Complexity: ${est.complexity}`,
        spacing: { after: 120 },
      })
    );
    const rows = [
      new TableRow({
        children: ['Workstream', 'Hours', 'Share', 'Cost (INR)'].map(
          (h) => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: h, bold: true })] })] })
        ),
      }),
      ...(est.costBreakdown || []).map(
        (c) =>
          new TableRow({
            children: [c.label, `${c.hours} hrs`, `${c.percentage}%`, formatInr(c.costInr)].map(
              (val) => new TableCell({ children: [new Paragraph(val)] })
            ),
          })
      ),
    ];
    children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }));
  }

  if (inc.developmentTimeline !== false && (s.developmentTimeline || []).length > 0) {
    children.push(new Paragraph({ text: 'Development Timeline', heading: HeadingLevel.HEADING_1 }));
    const tlRows = [
      new TableRow({
        children: ['Phase', 'Window', 'Duration', 'Focus'].map(
          (h) => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: h, bold: true })] })] })
        ),
      }),
      ...s.developmentTimeline.map(
        (p) =>
          new TableRow({
            children: [p.label || '', `W${p.startWeek}-W${p.endWeek}`, `${p.durationWeeks}w`, p.description || ''].map(
              (val) => new TableCell({ children: [new Paragraph(String(val))] })
            ),
          })
      ),
    ];
    children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: tlRows }));
  }

  if (inc.skillsAndResources !== false && s.skillsAndResources) {
    children.push(new Paragraph({ text: 'Required Technical Skills & Resources', heading: HeadingLevel.HEADING_1 }));
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: 'Roles: ', bold: true }),
          new TextRun({ text: (s.skillsAndResources.requiredRoles || []).join(', ') || 'TBD' }),
        ],
      })
    );
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: 'Skills: ', bold: true }),
          new TextRun({ text: (s.skillsAndResources.requiredSkills || []).join(', ') || 'TBD' }),
        ],
      })
    );
  }

  if (inc.projectRoadmap !== false && (s.projectRoadmap || []).length > 0) {
    children.push(new Paragraph({ text: 'Project Roadmap', heading: HeadingLevel.HEADING_1 }));
    const rmRows = [
      new TableRow({
        children: ['Phase', 'Priority', 'Duration', 'Dependencies', 'Expected Outcome'].map(
          (h) => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: h, bold: true })] })] })
        ),
      }),
      ...s.projectRoadmap.map(
        (p) =>
          new TableRow({
            children: [
              p.name || '',
              p.priority || '',
              p.estimatedDurationLabel || '',
              (p.dependencies || []).join(', ') || 'None',
              p.expectedOutcome || '',
            ].map((val) => new TableCell({ children: [new Paragraph(String(val))] })),
          })
      ),
    ];
    children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: rmRows }));
  }

  if (inc.taskPlanning !== false && (s.taskPlanning?.tasks || []).length > 0) {
    children.push(new Paragraph({ text: 'Task Planning', heading: HeadingLevel.HEADING_1 }));
    const tkRows = [
      new TableRow({
        children: ['Task', 'Phase', 'Assignee', 'Deadline', 'Status'].map(
          (h) => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: h, bold: true })] })] })
        ),
      }),
      ...s.taskPlanning.tasks.map(
        (t) =>
          new TableRow({
            children: [t.title || '', t.phaseName || '', t.assignee || '', t.deadline || '—', t.status || ''].map(
              (val) => new TableCell({ children: [new Paragraph(String(val))] })
            ),
          })
      ),
    ];
    children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: tkRows }));
  }

  if (inc.readinessScore !== false && rd) {
    children.push(new Paragraph({ text: 'Project Readiness Score', heading: HeadingLevel.HEADING_1 }));
    children.push(new Paragraph({ text: `${rd.score}/100 — ${rd.level}. ${rd.summary}` }));
  }

  if (inc.clientClarification !== false) {
    children.push(new Paragraph({ text: 'Client Clarification Report', heading: HeadingLevel.HEADING_1 }));
    if ((cr.questions || []).length > 0) {
      children.push(new Paragraph({ text: 'Questions to Ask the Client', heading: HeadingLevel.HEADING_2 }));
      for (const q of cr.questions) {
        children.push(new Paragraph({ text: q, bullet: { level: 0 } }));
      }
    } else {
      children.push(new Paragraph({ text: 'No pending client questions.' }));
    }
    if ((cr.missingItems || []).length > 0) {
      children.push(new Paragraph({ text: 'Missing Project Information', heading: HeadingLevel.HEADING_2 }));
      for (const m of cr.missingItems) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            children: [
              new TextRun({ text: `${m.title}: `, bold: true }),
              new TextRun({ text: m.description || '' }),
            ],
          })
        );
      }
    }
    if ((cr.unresolvedAssumptions || []).length > 0) {
      children.push(new Paragraph({ text: 'Unresolved Assumptions', heading: HeadingLevel.HEADING_2 }));
      for (const a of cr.unresolvedAssumptions) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            children: [
              new TextRun({ text: `${a.title} (${a.riskLevel} Risk): `, bold: true }),
              new TextRun({ text: a.explanation || '' }),
            ],
          })
        );
      }
    }
  }

  if (inc.finalRecommendations !== false && (s.finalRecommendations || []).length > 0) {
    children.push(new Paragraph({ text: 'Final Recommendations', heading: HeadingLevel.HEADING_1 }));
    for (const r of s.finalRecommendations) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: `${r.title} (${r.impact}): `, bold: true }),
            new TextRun({ text: r.action || '' }),
          ],
        })
      );
    }
  }

  if (inc.nextSteps !== false) {
    children.push(new Paragraph({ text: 'Recommended Next Steps', heading: HeadingLevel.HEADING_1 }));
    for (const step of report.recommendedNextSteps || []) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          children: [
            new TextRun({ text: `${step.action} `, bold: true }),
            new TextRun({ text: `(${step.owner} • ${step.priority})` }),
          ],
        })
      );
    }
    if (report.editedSections?.nextStepsNote) {
      children.push(new Paragraph({ text: report.editedSections.nextStepsNote }));
    }
  }

  if (report.editedSections?.customNotes) {
    children.push(new Paragraph({ text: 'Additional Notes', heading: HeadingLevel.HEADING_1 }));
    children.push(new Paragraph({ text: report.editedSections.customNotes }));
  }

  const doc = new Document({
    sections: [{ properties: {}, children }],
  });

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, `briefready-report-${slugify(report.title)}.docx`);
}
