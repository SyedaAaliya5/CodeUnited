import {
  Download,
  Edit3,
  FileText,
  Loader2,
  Presentation,
  Printer,
  RefreshCw,
} from 'lucide-react';
import { useState } from 'react';
import { AuthAlert } from '../auth/index.js';
import { Button, Card } from '../common/index.js';
import { dashboardService } from '../../services/dashboardService.js';
import {
  exportProjectSummary,
  exportReportAsDocx,
  exportReportAsPdf,
  printReport,
} from '../../utils/exportFinalReport.js';
import { ReportCustomizer } from './ReportCustomizer.jsx';
import { ReportDocumentPreview } from './ReportDocumentPreview.jsx';
import { ReportPresentationView } from './ReportPresentationView.jsx';
import { FINAL_STATUS_META } from './reportSections.js';

export function FinalReportModule({ project, isDemo = false, onProjectUpdated }) {
  const report = project?.finalReport || null;
  const [viewMode, setViewMode] = useState('document'); // 'document' | 'presentation'
  const [customizing, setCustomizing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    setFeedback('');
    try {
      const response = await dashboardService.generateFinalReport(project.id, {
        preserveEdits: true,
      });
      if (response.data?.project) {
        onProjectUpdated(response.data.project);
      }
      setFeedback(response.message || 'Final report refreshed from latest project data.');
    } catch (err) {
      setError(err.message || 'Could not generate final report.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveCustomizations = async (payload) => {
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      const response = await dashboardService.updateFinalReport(project.id, payload);
      if (response.data?.project) {
        onProjectUpdated(response.data.project);
      }
      setFeedback('Report customizations saved.');
      return true;
    } catch (err) {
      setError(err.message || 'Could not save customizations.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleExportDocx = async () => {
    if (!report) return;
    setExportingDocx(true);
    setError('');
    try {
      await exportReportAsDocx(report);
      setFeedback('DOCX report downloaded successfully.');
    } catch {
      setError('Failed to export DOCX report. Please try again.');
    } finally {
      setExportingDocx(false);
    }
  };

  const statusMeta = report
    ? FINAL_STATUS_META[report.projectStatus] || FINAL_STATUS_META['Requires Further Planning']
    : null;

  return (
    <section aria-labelledby="final-report-heading" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="final-report-heading"
              className="font-display text-lg font-semibold tracking-tight text-forest-900 sm:text-xl"
            >
              Final Project Report &amp; Client Presentation
            </h2>
            {isDemo && (
              <span className="rounded bg-forest-900 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-border uppercase">
                Demo Mode
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-secondary sm:text-sm">
            Centralized, client-ready report pulling live data from Requirements, Evidence,
            Assumptions, Risks, INR Estimation, Roadmap, and Readiness Score.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {report && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setCustomizing((prev) => !prev)}
            >
              <Edit3 className="h-3.5 w-3.5" />
              Customize &amp; Edit
            </Button>
          )}
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={generating}
            onClick={handleGenerate}
          >
            {generating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            {generating ? 'Compiling...' : report ? 'Regenerate (Keep Edits)' : 'Generate Final Report'}
          </Button>
        </div>
      </div>

      {error && <AuthAlert tone="error">{error}</AuthAlert>}
      {feedback && <AuthAlert tone="success">{feedback}</AuthAlert>}

      {!report ? (
        <Card className="p-8 text-center">
          <p className="text-sm font-medium text-forest-900">No final report generated yet.</p>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-ink-muted">
            Click <strong>Generate Final Report</strong> to compile all existing module outputs into
            a customizable document preview, presentation deck, and exportable PDF/DOCX report.
          </p>
        </Card>
      ) : (
        <>
          {/* Final Status Banner + View Switch + Export Toolbar */}
          <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${statusMeta.badge}`}
              >
                <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} />
                {report.projectStatus}
              </span>

              <div className="inline-flex rounded-lg border border-border-subtle bg-canvas p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('document')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    viewMode === 'document'
                      ? 'bg-forest-900 text-white'
                      : 'text-ink-secondary hover:text-forest-900'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  Document
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('presentation')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    viewMode === 'presentation'
                      ? 'bg-forest-900 text-white'
                      : 'text-ink-secondary hover:text-forest-900'
                  }`}
                >
                  <Presentation className="h-3.5 w-3.5" />
                  Presentation
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => exportReportAsPdf(report)}
              >
                <Download className="h-3.5 w-3.5" />
                PDF
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={exportingDocx}
                onClick={handleExportDocx}
              >
                {exportingDocx ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                DOCX
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => exportProjectSummary(report)}
              >
                Summary
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => printReport(report)}
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </Button>
            </div>
          </Card>

          {customizing && (
            <ReportCustomizer
              report={report}
              saving={saving}
              onSave={handleSaveCustomizations}
              onCancel={() => setCustomizing(false)}
            />
          )}

          {viewMode === 'document' ? (
            <ReportDocumentPreview report={report} />
          ) : (
            <ReportPresentationView report={report} />
          )}
        </>
      )}
    </section>
  );
}
