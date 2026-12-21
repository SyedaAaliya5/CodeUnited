import { ImagePlus, Loader2, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { Button, Card } from '../common/index.js';
import { REPORT_SECTION_OPTIONS } from './reportSections.js';

export function ReportCustomizer({ report, onSave, onCancel, saving }) {
  const [title, setTitle] = useState(report.title || '');
  const [companyName, setCompanyName] = useState(report.companyName || '');
  const [clientName, setClientName] = useState(report.clientName || '');
  const [reportDate, setReportDate] = useState(report.reportDate || '');
  const [logoDataUrl, setLogoDataUrl] = useState(report.logoDataUrl || '');
  const [includedSections, setIncludedSections] = useState({
    ...(report.includedSections || {}),
  });
  const [executiveSummary, setExecutiveSummary] = useState(
    report.editedSections?.executiveSummary || report.executiveSummary || ''
  );
  const [customNotes, setCustomNotes] = useState(report.editedSections?.customNotes || '');
  const [logoError, setLogoError] = useState('');

  const ALLOWED_LOGO_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
  const ALLOWED_LOGO_EXTS = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];

  const hasValidImageSignature = (bytes, mime) => {
    if (mime === 'image/png') {
      return bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    }
    if (mime === 'image/jpeg') {
      return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    }
    if (mime === 'image/gif') {
      return bytes.length >= 4 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38;
    }
    if (mime === 'image/webp') {
      return (
        bytes.length >= 12 &&
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
      );
    }
    return false;
  };

  const handleLogoUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const lowerName = (file.name || '').toLowerCase();
    const hasAllowedExt = ALLOWED_LOGO_EXTS.some((ext) => lowerName.endsWith(ext));
    if (!ALLOWED_LOGO_TYPES.includes(file.type) || !hasAllowedExt) {
      setLogoError('Please choose a PNG, JPG, GIF, or WebP image (SVGs and executables are blocked).');
      event.target.value = '';
      return;
    }
    if (file.size === 0 || file.size > 800 * 1024) {
      setLogoError('Logo image must be under 800 KB.');
      event.target.value = '';
      return;
    }

    const headerReader = new FileReader();
    headerReader.onload = () => {
      const bytes = new Uint8Array(headerReader.result || new ArrayBuffer(0));
      if (!hasValidImageSignature(bytes, file.type)) {
        setLogoError('File content does not match a valid PNG, JPG, GIF, or WebP image.');
        event.target.value = '';
        return;
      }
      setLogoError('');
      const dataReader = new FileReader();
      dataReader.onload = () => setLogoDataUrl(String(dataReader.result || ''));
      dataReader.readAsDataURL(file);
    };
    headerReader.readAsArrayBuffer(file.slice(0, 16));
  };

  const handleToggleSection = (key) => {
    setIncludedSections((prev) => ({
      ...prev,
      [key]: prev[key] === false,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await onSave({
      title: title.trim() || report.title,
      companyName: companyName.trim(),
      clientName: clientName.trim(),
      reportDate,
      logoDataUrl,
      includedSections,
      editedSections: {
        executiveSummary:
          executiveSummary.trim() === (report.autoExecutiveSummary || '').trim()
            ? ''
            : executiveSummary.trim(),
        customNotes: customNotes.trim(),
      },
    });
    if (ok) onCancel();
  };

  return (
    <Card className="border-emerald-border bg-surface-ivory/80 p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="font-display text-base font-semibold text-forest-900">
          Customize Report &amp; Edit Content
        </h3>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close report customizer"
          className="rounded-lg p-1.5 text-ink-muted hover:bg-surface hover:text-forest-900 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-forest-900">Project Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs text-ink focus:border-emerald-brand focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-forest-900">Company Name</label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs text-ink focus:border-emerald-brand focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-forest-900">Client Name</label>
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs text-ink focus:border-emerald-brand focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-forest-900">Report Date</label>
            <input
              type="date"
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs text-ink focus:border-emerald-brand focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-forest-900">Brand Logo (Optional)</label>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs font-medium text-forest-900 hover:bg-surface-muted cursor-pointer">
                <ImagePlus className="h-3.5 w-3.5 text-emerald-brand" />
                Upload Logo
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.gif,.webp,image/png,image/jpeg,image/gif,image/webp"
                  onChange={handleLogoUpload}
                  className="sr-only"
                />
              </label>
              {logoDataUrl && (
                <>
                  <img
                    src={logoDataUrl}
                    alt="Report logo preview"
                    className="h-8 max-w-[100px] rounded border border-border-subtle bg-surface object-contain px-1"
                  />
                  <button
                    type="button"
                    onClick={() => setLogoDataUrl('')}
                    className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" /> Remove
                  </button>
                </>
              )}
            </div>
            {logoError && <p className="mt-1 text-[11px] text-status-red-text">{logoError}</p>}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-forest-900">
            Executive Summary (edits preserved on regenerate)
          </label>
          <textarea
            rows={3}
            value={executiveSummary}
            onChange={(e) => setExecutiveSummary(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs leading-relaxed text-ink focus:border-emerald-brand focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-forest-900">
            Custom Closing Notes (Optional)
          </label>
          <textarea
            rows={2}
            placeholder="Add any custom sign-off, payment terms, or meeting notes..."
            value={customNotes}
            onChange={(e) => setCustomNotes(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border-strong bg-surface px-3 py-2 text-xs text-ink focus:border-emerald-brand focus:outline-none"
          />
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-forest-900">Include Sections in Report &amp; Exports</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {REPORT_SECTION_OPTIONS.map((sec) => {
              const checked = includedSections[sec.key] !== false;
              return (
                <label
                  key={sec.key}
                  className="flex items-center gap-2 rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs text-ink-secondary cursor-pointer hover:border-emerald-brand/40"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleSection(sec.key)}
                    className="h-3.5 w-3.5 accent-emerald-600 cursor-pointer"
                  />
                  <span className="truncate">{sec.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-border-subtle pt-4">
          <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" disabled={saving}>
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save Customizations
          </Button>
        </div>
      </form>
    </Card>
  );
}
