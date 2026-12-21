import { ArrowLeft, PlusCircle } from 'lucide-react';
import { Button, Card, StatusBadge } from '../../components/common/index.js';
import { DashboardLayout } from '../../layouts/index.js';

export function NewProjectPlaceholderPage() {
  return (
    <DashboardLayout>
      <div className="mx-auto max-w-3xl">
        <Button to="/dashboard" variant="ghost" size="sm" className="mb-4 -ml-3">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Button>

        <Card className="p-8 sm:p-10">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-border bg-emerald-soft text-emerald-hover">
            <PlusCircle className="h-6 w-6" />
          </div>

          <div className="mt-5">
            <StatusBadge tone="amber">Next Development Step</StatusBadge>
          </div>

          <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
            New Project Analysis
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
            The client request submission form and AI analysis workflow will be implemented in the
            next step. You&rsquo;ll be able to paste raw emails, chat threads, or notes and turn
            them into structured requirements, risk signals, and actionable project briefs.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Button to="/dashboard" variant="primary" size="md">
              Back to Dashboard
            </Button>
            <Button to="/profile-setup" variant="secondary" size="md">
              Review Your Profile
            </Button>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
