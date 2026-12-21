import {
  ArrowLeft,
  CheckCircle2,
  Database,
  Mail,
  RefreshCw,
  Server,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Button, Card, StatusBadge } from '../components/common/index.js';
import { clientEnv } from '../config/env.js';
import { useHealthCheck } from '../hooks/index.js';
import { AppLayout } from '../layouts/index.js';

function ServiceRow({ icon, label, detail, badgeTone, badgeLabel }) {
  const Icon = icon;
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
      <div className="flex items-center gap-3.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-surface-muted text-forest-800">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-medium text-ink">{label}</p>
          <p className="text-xs text-ink-muted">{detail}</p>
        </div>
      </div>
      <StatusBadge tone={badgeTone}>{badgeLabel}</StatusBadge>
    </div>
  );
}

export function SystemStatusPage() {
  const { status, data, error, refresh } = useHealthCheck();

  const db = data?.dependencies?.database;
  const email = data?.dependencies?.email;
  const llm = data?.dependencies?.llm;

  return (
    <AppLayout>
      <div className="space-y-8">
        <div>
          <Button to="/" variant="ghost" size="sm" className="mb-4 -ml-3">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Landing Page
          </Button>
          <div className="space-y-3">
            <StatusBadge tone="emerald">Foundation Active</StatusBadge>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-forest-900 sm:text-3xl">
              System Status
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-ink-secondary">
              Verifies live connectivity between the React + Vite frontend and Express API, along
              with MongoDB and LLM configuration flags (no secrets are exposed).
            </p>
          </div>
        </div>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-border-subtle bg-surface-muted/60 px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-forest-900">Service Connectivity</h2>
              <p className="text-xs text-ink-muted">Endpoint: {clientEnv.apiBaseUrl}/health</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={refresh}
              disabled={status === 'loading'}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${status === 'loading' ? 'animate-spin' : ''}`} />
              Recheck
            </Button>
          </div>

          <div className="divide-y divide-border-subtle">
            <ServiceRow
              icon={Server}
              label="Backend API (Node.js + Express)"
              detail={
                status === 'success'
                  ? `Online · Environment: ${data.environment} · Uptime: ${data.uptimeSeconds}s`
                  : status === 'error'
                    ? error
                    : 'Checking API health...'
              }
              badgeTone={status === 'success' ? 'emerald' : status === 'error' ? 'red' : 'neutral'}
              badgeLabel={
                status === 'success' ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" /> Connected
                  </>
                ) : status === 'error' ? (
                  <>
                    <XCircle className="h-3 w-3" /> Unreachable
                  </>
                ) : (
                  'Checking'
                )
              }
            />

            <ServiceRow
              icon={Database}
              label="Database (MongoDB + Mongoose)"
              detail={
                db
                  ? db.isConnected
                    ? 'Mongoose connection is active.'
                    : db.configured
                      ? `Configured (${db.state}). Ensure MongoDB is running.`
                      : 'Not configured yet. Set MONGODB_URI in server/.env.'
                  : 'Awaiting API response.'
              }
              badgeTone={!db ? 'neutral' : db.isConnected ? 'emerald' : 'amber'}
              badgeLabel={
                !db ? 'Pending' : db.isConnected ? 'Connected' : db.configured ? db.state : 'Awaiting URI'
              }
            />

            <ServiceRow
              icon={Mail}
              label="Email Service (Nodemailer SMTP)"
              detail={
                email
                  ? email.configured
                    ? `Configured (${email.host || 'SMTP'})`
                    : 'Not configured yet. Set SMTP_HOST, SMTP_USER, and SMTP_PASS in server/.env.'
                  : 'Awaiting API response.'
              }
              badgeTone={!email ? 'neutral' : email.configured ? 'emerald' : 'amber'}
              badgeLabel={!email ? 'Pending' : email.configured ? 'Configured' : 'Awaiting SMTP'}
            />

            <ServiceRow
              icon={Sparkles}
              label="LLM Service (Structured JSON)"
              detail={
                llm
                  ? llm.configured
                    ? `Provider: ${llm.provider} · Model: ${llm.model}`
                    : 'Not configured yet. Set LLM_API_KEY in server/.env.'
                  : 'Awaiting API response.'
              }
              badgeTone={!llm ? 'neutral' : llm.configured ? 'emerald' : 'amber'}
              badgeLabel={!llm ? 'Pending' : llm.configured ? 'Configured' : 'Awaiting Key'}
            />
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}
