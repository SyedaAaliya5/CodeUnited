import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  Lightbulb,
  Loader2,
  Save,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AuthAlert, AuthInput } from '../../components/auth/index.js';
import { Button, Card } from '../../components/common/index.js';
import { AnalysisSteps } from '../../components/projects/index.js';
import {
  countWords,
  createIdempotencyKey,
  EXPECTED_TIMELINES,
  MAX_CONTEXT_CHARS,
  MAX_REQUEST_CHARS,
  MAX_REQUEST_WORDS,
  MIN_REQUEST_WORDS,
  PROJECT_CATEGORIES,
  PROJECT_TYPES,
  SUBMISSION_GUIDANCE,
} from '../../data/projectOptions.js';
import { DashboardLayout } from '../../layouts/index.js';
import { dashboardService } from '../../services/dashboardService.js';
import { extractFieldErrors } from '../../utils/passwordStrength.js';

export function NewProjectPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const draftId = searchParams.get('draftId') || '';

  // Stable key prevents duplicate records on double-click / accidental retry
  const idempotencyKeyRef = useRef(createIdempotencyKey());
  const inFlightRef = useRef(false);

  const [loadingDraft, setLoadingDraft] = useState(Boolean(draftId));
  const [draftError, setDraftError] = useState('');
  const [form, setForm] = useState({
    name: '',
    originalRequest: '',
    category: '',
    projectType: 'Not Decided',
    expectedTimeline: 'Not Decided',
    additionalContext: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submittingMode, setSubmittingMode] = useState(null); // 'draft' | 'submit' | null

  useEffect(() => {
    if (!draftId) {
      setLoadingDraft(false);
      return undefined;
    }

    let active = true;
    setLoadingDraft(true);
    setDraftError('');

    dashboardService
      .getProjectById(draftId)
      .then((res) => {
        if (!active) return;
        const p = res.data?.project;
        if (p) {
          setForm({
            name: p.name || '',
            originalRequest: p.originalRequest || '',
            category: p.category || '',
            projectType: p.projectType || 'Not Decided',
            expectedTimeline: p.expectedTimeline || 'Not Decided',
            additionalContext: p.additionalContext || '',
          });
        }
      })
      .catch((err) => {
        if (!active) return;
        setDraftError(err.message || 'Could not load the saved draft.');
      })
      .finally(() => {
        if (active) setLoadingDraft(false);
      });

    return () => {
      active = false;
    };
  }, [draftId]);

  const wordCount = useMemo(() => countWords(form.originalRequest), [form.originalRequest]);
  const isOverWords = wordCount > MAX_REQUEST_WORDS;
  const meetsMinWords = wordCount >= MIN_REQUEST_WORDS;

  const updateField = (field) => (eventOrValue) => {
    const value =
      typeof eventOrValue === 'string' ? eventOrValue : eventOrValue?.target?.value ?? '';
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
    if (formError) setFormError('');
  };

  const validate = (mode) => {
    const errors = {};
    const trimmedName = form.name.trim();
    const trimmedRequest = form.originalRequest.trim();

    if (trimmedName.length < 2) {
      errors.name = 'Please enter a project name (at least 2 characters).';
    } else if (trimmedName.length > 140) {
      errors.name = 'Project name cannot exceed 140 characters.';
    }

    if (form.originalRequest.length > MAX_REQUEST_CHARS) {
      errors.originalRequest = `Client request cannot exceed ${MAX_REQUEST_CHARS.toLocaleString()} characters.`;
    } else if (isOverWords) {
      errors.originalRequest = `Client request cannot exceed ${MAX_REQUEST_WORDS.toLocaleString()} words (currently ${wordCount.toLocaleString()}).`;
    } else if (mode === 'submit') {
      if (!trimmedRequest) {
        errors.originalRequest = "Please paste your client's original request before submitting.";
      } else if (wordCount < MIN_REQUEST_WORDS) {
        errors.originalRequest = `Please include at least ${MIN_REQUEST_WORDS} words so your request has enough context (currently ${wordCount}).`;
      }
    }

    if (form.additionalContext.length > MAX_CONTEXT_CHARS) {
      errors.additionalContext = `Additional context cannot exceed ${MAX_CONTEXT_CHARS.toLocaleString()} characters.`;
    }

    return errors;
  };

  const handleSave = async (mode) => {
    if (inFlightRef.current) return;

    const errors = validate(mode);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError(
        mode === 'draft'
          ? 'Please fix the highlighted fields to save your draft.'
          : 'Please complete the required fields highlighted below before submitting.'
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    inFlightRef.current = true;
    setSubmittingMode(mode);
    setFormError('');
    setFieldErrors({});

    const payload = {
      mode,
      name: form.name.trim(),
      originalRequest: form.originalRequest,
      category: form.category,
      projectType: form.projectType,
      expectedTimeline: form.expectedTimeline,
      additionalContext: form.additionalContext,
      ...(draftId ? {} : { idempotencyKey: idempotencyKeyRef.current }),
    };

    try {
      const response = draftId
        ? await dashboardService.updateProject(draftId, payload)
        : await dashboardService.createProject(payload);

      const savedProject = response.data?.project;
      if (savedProject?.id) {
        navigate(`/projects/${savedProject.id}`, {
          replace: true,
          state: {
            justSaved: true,
            savedMode: mode,
          },
        });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      const serverFields = extractFieldErrors(err);
      if (Object.keys(serverFields).length > 0) {
        setFieldErrors(serverFields);
      }
      setFormError(err.message || 'Could not save your project request. Please try again.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      inFlightRef.current = false;
      setSubmittingMode(null);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    handleSave('submit');
  };

  return (
    <DashboardLayout>
      <div className="space-y-7">
        {/* Top back link + Heading */}
        <div>
          <Button to="/dashboard" variant="ghost" size="sm" className="mb-3 -ml-3">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Button>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
            Start a New Project Analysis
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
            Every successful project starts with a clear understanding of what your client actually
            wants.
          </p>
        </div>

        {/* 3-Step Progress Indicator (only Step 1 active) */}
        <AnalysisSteps currentStep={1} />

        {loadingDraft ? (
          <Card className="flex flex-col items-center justify-center p-14 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-brand" />
            <p className="mt-3 text-sm font-medium text-ink-secondary">Loading saved draft...</p>
          </Card>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              {/* Left: Main Form */}
              <div className="space-y-6 lg:col-span-8">
                {draftError && <AuthAlert tone="warning">{draftError}</AuthAlert>}
                {formError && <AuthAlert tone="error">{formError}</AuthAlert>}

                <Card className="space-y-6 p-6 sm:p-8">
                  {/* Project Name */}
                  <AuthInput
                    id="project-name"
                    name="name"
                    label="Project Name"
                    icon={FileText}
                    placeholder="E-commerce Website for a Clothing Brand"
                    maxLength={140}
                    value={form.name}
                    onChange={updateField('name')}
                    error={fieldErrors.name}
                    hint="A short, recognizable title for your workspace."
                    required
                  />

                  {/* Client's Original Request */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="original-request"
                        className="block text-sm font-medium text-forest-900"
                      >
                        Client&rsquo;s Original Request <span className="text-emerald-brand">*</span>
                      </label>
                      <span
                        className={`text-xs font-medium tabular-nums ${
                          isOverWords
                            ? 'text-status-red-text'
                            : meetsMinWords
                              ? 'text-emerald-hover'
                              : 'text-ink-muted'
                        }`}
                      >
                        {wordCount.toLocaleString()} / {MAX_REQUEST_WORDS.toLocaleString()} words
                      </span>
                    </div>

                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      Preserve the client&rsquo;s exact wording—do not rewrite, clean up, or fill in
                      missing details yet.
                    </p>

                    <textarea
                      id="original-request"
                      name="originalRequest"
                      rows={9}
                      maxLength={MAX_REQUEST_CHARS}
                      placeholder="Paste your client's exact request here..."
                      value={form.originalRequest}
                      onChange={updateField('originalRequest')}
                      aria-invalid={Boolean(fieldErrors.originalRequest)}
                      className={`mt-2 w-full resize-y rounded-xl border bg-surface px-4 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-muted/75 transition-all focus:outline-none focus:ring-2 ${
                        fieldErrors.originalRequest || isOverWords
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-200'
                          : 'border-border-strong focus:border-emerald-brand focus:ring-emerald-brand/20'
                      }`}
                    />

                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                      {fieldErrors.originalRequest ? (
                        <p className="text-xs font-medium text-status-red-text">
                          {fieldErrors.originalRequest}
                        </p>
                      ) : (
                        <p className="text-xs text-ink-muted">
                          Minimum {MIN_REQUEST_WORDS} words to submit for analysis (drafts can be
                          saved earlier).
                        </p>
                      )}
                      <span className="text-[11px] tabular-nums text-ink-muted">
                        {form.originalRequest.length.toLocaleString()} /{' '}
                        {MAX_REQUEST_CHARS.toLocaleString()} chars
                      </span>
                    </div>
                  </div>
                </Card>

                {/* Project Metadata Card */}
                <Card className="space-y-6 p-6 sm:p-8">
                  <div>
                    <h2 className="font-display text-base font-semibold text-forest-900">
                      Project Details
                    </h2>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Optional context that helps organize your request before analysis.
                    </p>
                  </div>

                  {/* Category */}
                  <div>
                    <label
                      htmlFor="project-category"
                      className="block text-sm font-medium text-forest-900"
                    >
                      Project Category
                    </label>
                    <select
                      id="project-category"
                      name="category"
                      value={form.category}
                      onChange={updateField('category')}
                      className="mt-1.5 w-full rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-ink transition-all focus:border-emerald-brand focus:outline-none focus:ring-2 focus:ring-emerald-brand/20"
                    >
                      <option value="">Select a category (optional)</option>
                      {PROJECT_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Project Type */}
                  <div>
                    <p className="text-sm font-medium text-forest-900">Project Type</p>
                    <div
                      className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3"
                      role="radiogroup"
                      aria-label="Project type"
                    >
                      {PROJECT_TYPES.map((option) => {
                        const active = form.projectType === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => updateField('projectType')(option.value)}
                            className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                              active
                                ? 'border-emerald-brand bg-emerald-tint ring-1 ring-emerald-brand/30'
                                : 'border-border-subtle bg-canvas/70 hover:border-emerald-brand/40 hover:bg-surface'
                            }`}
                          >
                            <p className="font-display text-sm font-semibold text-forest-900">
                              {option.label}
                            </p>
                            <p className="mt-0.5 text-xs text-ink-muted">{option.hint}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Expected Timeline */}
                  <div>
                    <p className="text-sm font-medium text-forest-900">Expected Timeline</p>
                    <div
                      className="mt-2 flex flex-wrap gap-2"
                      role="radiogroup"
                      aria-label="Expected timeline"
                    >
                      {EXPECTED_TIMELINES.map((timeline) => {
                        const active = form.expectedTimeline === timeline;
                        return (
                          <button
                            key={timeline}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => updateField('expectedTimeline')(timeline)}
                            className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-all cursor-pointer ${
                              active
                                ? 'border-forest-900 bg-forest-900 text-white shadow-xs'
                                : 'border-border-strong bg-surface text-ink-secondary hover:border-emerald-brand/50 hover:text-forest-900'
                            }`}
                          >
                            {timeline}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Additional Context */}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="additional-context"
                        className="block text-sm font-medium text-forest-900"
                      >
                        Additional Context{' '}
                        <span className="text-xs font-normal text-ink-muted">(Optional)</span>
                      </label>
                      <span className="text-xs tabular-nums text-ink-muted">
                        {form.additionalContext.length.toLocaleString()} /{' '}
                        {MAX_CONTEXT_CHARS.toLocaleString()}
                      </span>
                    </div>
                    <textarea
                      id="additional-context"
                      name="additionalContext"
                      rows={4}
                      maxLength={MAX_CONTEXT_CHARS}
                      placeholder="Add any extra notes the client shared separately (e.g., call comments, budget hints, existing tools, or constraints)..."
                      value={form.additionalContext}
                      onChange={updateField('additionalContext')}
                      className="mt-1.5 w-full resize-y rounded-xl border border-border-strong bg-surface px-4 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-muted/75 transition-all focus:border-emerald-brand focus:outline-none focus:ring-2 focus:ring-emerald-brand/20"
                    />
                    {fieldErrors.additionalContext && (
                      <p className="mt-1 text-xs font-medium text-status-red-text">
                        {fieldErrors.additionalContext}
                      </p>
                    )}
                  </div>
                </Card>

                {/* Actions Bar */}
                <div className="flex flex-col-reverse items-stretch justify-between gap-3 rounded-2xl border border-border-subtle bg-surface p-5 shadow-[var(--shadow-card)] sm:flex-row sm:items-center">
                  <Button
                    type="button"
                    variant="secondary"
                    size="lg"
                    disabled={Boolean(submittingMode)}
                    onClick={() => handleSave('draft')}
                  >
                    {submittingMode === 'draft' ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Saving draft...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        Save as Draft
                      </>
                    )}
                  </Button>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={Boolean(submittingMode)}
                  >
                    {submittingMode === 'submit' ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Submitting request...
                      </>
                    ) : (
                      <>
                        Analyse My Request
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Right: Helpful Guidance Sidebar */}
              <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4">
                <Card className="border-emerald-border/75 bg-emerald-tint p-6">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-forest-900 text-emerald-border">
                      <Lightbulb className="h-4.5 w-4.5" />
                    </div>
                    <h2 className="font-display text-base font-semibold text-forest-900">
                      What should I submit?
                    </h2>
                  </div>

                  <ul className="mt-5 space-y-3">
                    {SUBMISSION_GUIDANCE.map((tip) => (
                      <li key={tip} className="flex items-start gap-2.5 text-sm text-ink-secondary">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-brand" />
                        <span className="leading-relaxed">{tip}</span>
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card className="p-5">
                  <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
                    What happens next?
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                    Saving as a draft keeps your progress in <strong>My Projects</strong> so you can
                    return anytime. Clicking <strong>Analyse My Request</strong> stores the original
                    request securely with a <strong>Pending Analysis</strong> status—ready for the
                    AI analysis engine in the next step.
                  </p>
                </Card>
              </aside>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
