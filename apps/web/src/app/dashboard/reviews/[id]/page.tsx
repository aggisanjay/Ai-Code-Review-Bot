'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  ShieldAlert,
  CheckCircle2,
  GitBranch,
  RefreshCw,
  ExternalLink,
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  Sparkles,
  Clock,
  AlertCircle,
  ThumbsUp,
  ThumbsDown,
  Copy,
} from 'lucide-react';
import { Header } from '../../../../components/dashboard/Header';
import { DashboardPanel } from '../../../../components/dashboard/DashboardPanel';
import { ReviewStatusBadge } from '../../../../components/reviews/ReviewStatusBadge';
import { SegmentedFilter } from '../../../../components/ui/SegmentedFilter';
import { LoadingSkeleton } from '../../../../components/ui/LoadingSkeleton';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { ErrorState } from '../../../../components/ui/ErrorState';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

const CATEGORY_TABS = [
  'ALL',
  'SECURITY',
  'CORRECTNESS',
  'PERFORMANCE',
  'TESTING',
  'MAINTAINABILITY',
  'ARCHITECTURE',
] as const;

type CategoryFilter = (typeof CATEGORY_TABS)[number];

export default function ReviewDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [job, setJob] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryMessage, setRetryMessage] = useState<string | null>(null);
  const [sseConnected, setSseConnected] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('ALL');
  const [collapsedFindings, setCollapsedFindings] = useState<Record<string, boolean>>({});
  const [submittingFeedback, setSubmittingFeedback] = useState<Record<string, string>>({});
  const [feedbackSuccess, setFeedbackSuccess] = useState<Record<string, string>>({});

  useEffect(() => {
    let isMounted = true;
    const token = typeof window !== 'undefined' ? localStorage.getItem('reviewflow_token') : null;

    if (!token) {
      router.push('/login');
      return;
    }

    const fetchJob = async () => {
      try {
        const res = await fetch(`${API_URL}/reviews/${params.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.status === 401) {
          localStorage.removeItem('reviewflow_token');
          router.push('/login');
          return;
        }

        if (res.status === 404) {
          if (isMounted) {
            setNotFound(true);
            setIsLoading(false);
          }
          return;
        }

        if (res.ok && isMounted) {
          const json = await res.json();
          setJob(json.data);
          setIsLoading(false);
        }
      } catch {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchJob();

    // Authenticated SSE stream for live updates (flagged for separate token-header security review)
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource(`${API_URL}/reviews/${params.id}/stream?token=${encodeURIComponent(token)}`);
      eventSource.onopen = () => {
        if (isMounted) setSseConnected(true);
      };

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data && data.id && isMounted) {
            setJob(data);
            if (data.status === 'COMPLETED' || data.status === 'FAILED' || data.status === 'SUPERSEDED') {
              setIsRetrying(false);
            }
          }
        } catch {}
      };

      eventSource.onerror = () => {
        if (isMounted) setSseConnected(false);
      };
    } catch {}

    return () => {
      isMounted = false;
      if (eventSource) eventSource.close();
    };
  }, [params.id, router]);

  const handleRetryReview = async () => {
    setIsRetrying(true);
    setActionError(null);
    setRetryMessage('Re-queuing review job...');

    const token = typeof window !== 'undefined' ? localStorage.getItem('reviewflow_token') : null;
    if (!token) return;

    try {
      const res = await fetch(`${API_URL}/reviews/${params.id}/retry`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        setRetryMessage('Job re-queued successfully. Waiting for worker updates...');
      } else {
        const errJson = await res.json().catch(() => ({}));
        setRetryMessage(null);
        setActionError(errJson.error?.message || 'Failed to re-queue review job.');
        setIsRetrying(false);
      }
    } catch (err: any) {
      setRetryMessage(null);
      setActionError(`Failed to contact API server: ${err.message}`);
      setIsRetrying(false);
    }
  };

  const handleDismissFinding = async (findingId: string, reason: string) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('reviewflow_token') : null;
    if (!token) return;

    setActionError(null);
    try {
      const res = await fetch(`${API_URL}/reviews/findings/${findingId}/dismiss`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error?.message || 'Failed to dismiss finding.');
      }

      setJob((prev: any) => {
        if (!prev || !prev.result) return prev;
        return {
          ...prev,
          result: {
            ...prev.result,
            findings: prev.result.findings.map((f: any) =>
              f.id === findingId ? { ...f, dismissed: true, dismissReason: reason } : f
            ),
          },
        };
      });
    } catch (err: any) {
      setActionError(err?.message || 'Unable to dismiss finding.');
    }
  };

  const handleFeedback = async (findingId: string, feedbackType: string, comment?: string) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('reviewflow_token') : null;
    if (!token) return;

    setActionError(null);
    setSubmittingFeedback((prev) => ({ ...prev, [findingId]: feedbackType }));
    try {
      const res = await fetch(`${API_URL}/reviews/findings/${findingId}/feedback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ feedbackType, comment: comment || undefined }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error?.message || 'Failed to submit feedback.');
      }

      const json = await res.json();
      setFeedbackSuccess((prev) => ({ ...prev, [findingId]: feedbackType }));
      setJob((prev: any) => {
        if (!prev?.result) return prev;
        return {
          ...prev,
          result: {
            ...prev.result,
            findings: prev.result.findings.map((f: any) =>
              f.id === findingId
                ? {
                    ...f,
                    feedbacks: [...(f.feedbacks || []), json.data],
                  }
                : f
            ),
          },
        };
      });
    } catch (err: any) {
      setActionError(err?.message || 'Unable to record finding feedback.');
    } finally {
      setSubmittingFeedback((prev) => {
        const next = { ...prev };
        delete next[findingId];
        return next;
      });
    }
  };

  const toggleFindingCollapse = (id: string) => {
    setCollapsedFindings((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const pr = job?.pullRequest || {};
  const repo = pr.repository || {};
  const result = job?.result || null;
  const findings: any[] = result?.findings || [];
  const status: string = job?.status || 'QUEUED';

  // Only show exact numeric progress if backend provides it; otherwise render indeterminate progress
  const hasNumericProgress = typeof job?.progressPercent === 'number' && job.progressPercent >= 0;
  const progressPercent = hasNumericProgress ? Math.min(100, Math.max(0, job.progressPercent)) : null;
  const statusMessage = job?.statusMessage || 'Waiting for worker status update...';
  const overallRisk = result?.overallRisk ?? null;

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: findings.length };
    for (const tab of CATEGORY_TABS) {
      if (tab !== 'ALL') {
        counts[tab] = findings.filter((f) => f.category === tab).length;
      }
    }
    return counts;
  }, [findings]);

  const filteredFindings = useMemo(() => {
    if (selectedCategory === 'ALL') return findings;
    return findings.filter((f) => f.category === selectedCategory);
  }, [findings, selectedCategory]);

  if (isLoading) {
    return (
      <div className="flex-1 pb-16 bg-[#04070A]">
        <Header title="Review Workspace" />
        <div className="px-6 sm:px-8 pt-7 space-y-6 max-w-7xl mx-auto">
          <LoadingSkeleton variant="card" count={1} />
          <LoadingSkeleton variant="table" count={4} />
        </div>
      </div>
    );
  }

  if (notFound || !job) {
    return (
      <div className="flex-1 pb-16 bg-[#04070A]">
        <Header title="Review Details" />
        <div className="max-w-2xl mx-auto mt-16 px-6">
          <EmptyState
            icon={AlertCircle}
            title="Review Job Not Found"
            description="The requested review ID does not exist or belongs to another tenant organization."
            actionLabel="Return to Pull Requests"
            actionHref="/dashboard/pull-requests"
          />
        </div>
      </div>
    );
  }

  let keyStrengths: string[] = [];
  let blockers: string[] = [];
  try {
    keyStrengths = result?.keyStrengths ? JSON.parse(result.keyStrengths) : [];
  } catch {}
  try {
    blockers = result?.blockers ? JSON.parse(result.blockers) : [];
  } catch {}

  const githubPrUrl = `https://github.com/${repo.fullName || repo.name}/pull/${pr.number}`;

  return (
    <div className="flex-1 pb-16 bg-[#04070A]">
      <Header
        title={`Review: ${repo.fullName || repo.name}#${pr.number}`}
        description="AI code review workspace with live SSE telemetry, findings, and feedback."
        isConnected={sseConnected}
        action={
          <button
            onClick={handleRetryReview}
            disabled={isRetrying || status === 'QUEUED'}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl btn-secondary text-xs font-semibold disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? 'animate-spin text-[#34E5A5]' : ''}`} />
            <span>{isRetrying ? 'Re-Queueing...' : 'Re-Run Review'}</span>
          </button>
        }
      />

      <div className="px-6 sm:px-8 pt-6 space-y-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/dashboard/pull-requests"
            className="text-xs text-[#9AA7A1] hover:text-[#34E5A5] flex items-center gap-1 font-mono transition-colors font-medium"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to Pull Requests</span>
          </Link>

          <a
            href={githubPrUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-[#34E5A5] hover:underline font-mono flex items-center gap-1.5 font-semibold"
          >
            <span>View on GitHub (#{pr.number})</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {actionError && <ErrorState message={actionError} />}

        {/* Real-Time Review Pipeline Status & Progress Bar */}
        <DashboardPanel
          title="Review Pipeline Execution"
          description={statusMessage}
          badge={<ReviewStatusBadge variant="status" value={status} />}
          headerAction={
            <div className="flex items-center gap-2.5 text-xs font-mono">
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-[rgba(52,229,165,0.10)] text-[#34E5A5] border border-[rgba(52,229,165,0.28)] font-semibold">
                {sseConnected ? 'SSE Live' : 'SSE Standby'}
              </span>
              <span className="font-bold text-[#34E5A5]">
                {progressPercent !== null ? `${progressPercent}%` : 'In Progress'}
              </span>
            </div>
          }
        >
          <div className="space-y-3">
            <div className="w-full h-2 rounded-full bg-[#04070A] overflow-hidden border border-[rgba(255,255,255,0.09)]">
              {progressPercent !== null ? (
                <div
                  className={`h-full transition-all duration-500 rounded-full ${
                    status === 'FAILED' ? 'bg-[#FF6B7A]' : 'bg-[#10B981]'
                  }`}
                  style={{ width: `${progressPercent}%` }}
                />
              ) : (
                <div className="h-full w-1/3 bg-[#10B981] rounded-full animate-pulse" />
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#9AA7A1]">
              <span>
                Commit: <strong className="text-[#F3F7F5]">{job.commitSha?.substring(0, 7) || 'HEAD'}</strong>
              </span>
              <span>Job ID: {job.id}</span>
            </div>
          </div>
        </DashboardPanel>

        {job.errorMessage && (
          <ErrorState title="Review Pipeline Failed" message={job.errorMessage} />
        )}

        {retryMessage && (
          <div className="p-4 rounded-xl bg-[rgba(52,229,165,0.10)] border border-[rgba(52,229,165,0.28)] text-[#34E5A5] text-xs flex items-center gap-2.5 font-mono font-medium">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{retryMessage}</span>
          </div>
        )}

        {/* PR Header Card */}
        <div className="p-6 rounded-2xl bg-[#0A1115] border border-[rgba(255,255,255,0.09)]">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5 mb-2">
                <span className="text-xs font-mono text-[#9AA7A1] font-medium">
                  {repo.fullName || repo.name}#{pr.number}
                </span>
                <ReviewStatusBadge variant="risk" value={overallRisk} prefix="RISK" />
                {job.publishedToGitHub && (
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-[rgba(52,229,165,0.10)] text-[#34E5A5] font-mono font-bold border border-[rgba(52,229,165,0.28)]">
                    GitHub Checks Published
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-[#F3F7F5] tracking-tight font-display">
                {pr.title}
              </h2>
            </div>

            <div className="flex items-center gap-3">
              {pr.authorAvatarUrl ? (
                <img
                  src={pr.authorAvatarUrl}
                  alt={pr.author}
                  className="w-8 h-8 rounded-full border border-[rgba(255,255,255,0.09)]"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-[rgba(52,229,165,0.10)] text-[#34E5A5] flex items-center justify-center text-[11px] font-mono font-bold">
                  {(pr.author || 'U').substring(0, 2).toUpperCase()}
                </div>
              )}
              <div className="text-xs">
                <span className="text-[#F3F7F5] font-bold block">@{pr.author}</span>
                <span className="text-[#9AA7A1] font-mono text-[10px]">Author</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#9AA7A1] font-mono pt-4 border-t border-[rgba(255,255,255,0.06)]">
            <div className="flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5 text-[#34E5A5]" />
              <span className="font-semibold text-[#34E5A5]">{pr.headBranch}</span>
              <span>→</span>
              <span className="text-[#F3F7F5] font-medium">{pr.baseBranch}</span>
            </div>
            {typeof job.durationSeconds === 'number' && (
              <>
                <span>•</span>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Processed in {job.durationSeconds}s</span>
                </div>
              </>
            )}
            {typeof job.tokensUsed === 'number' && job.tokensUsed > 0 && (
              <>
                <span>•</span>
                <span>{job.tokensUsed.toLocaleString()} tokens used</span>
              </>
            )}
          </div>
        </div>

        {/* Assessment Summary */}
        {result && (
          <DashboardPanel
            title="Assessment Summary"
            description={result.riskRationale || 'Automated static + AI code review assessment'}
            headerAction={
              typeof result.estimatedReviewTimeSavedMinutes === 'number' && (
                <span className="text-[11px] font-mono text-[#9AA7A1]">
                  Est. ~{result.estimatedReviewTimeSavedMinutes} mins saved
                </span>
              )
            }
          >
            <div className="space-y-4">
              <p className="text-xs sm:text-sm text-[#F3F7F5] leading-relaxed bg-[#04070A] p-4 rounded-xl border border-[rgba(255,255,255,0.08)]">
                {result.summary}
              </p>

              {(blockers.length > 0 || keyStrengths.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {blockers.length > 0 && (
                    <div className="p-4 rounded-xl bg-[rgba(255,107,122,0.08)] border border-[rgba(255,107,122,0.28)]">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#FF6B7A] mb-2 flex items-center gap-1.5 font-mono">
                        <ShieldAlert className="w-4 h-4" />
                        <span>Blocking Findings ({blockers.length})</span>
                      </h4>
                      <ul className="space-y-1.5 text-xs text-[#F3F7F5]">
                        {blockers.map((b, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-[#FF6B7A] font-bold">•</span>
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {keyStrengths.length > 0 && (
                    <div className="p-4 rounded-xl bg-[rgba(52,229,165,0.08)] border border-[rgba(52,229,165,0.25)]">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#34E5A5] mb-2 flex items-center gap-1.5 font-mono">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Key Strengths ({keyStrengths.length})</span>
                      </h4>
                      <ul className="space-y-1.5 text-xs text-[#F3F7F5]">
                        {keyStrengths.map((s, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-[#34E5A5] font-bold">•</span>
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </DashboardPanel>
        )}

        {/* Findings Section with Category Filter & Collapsible Cards */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-xs font-mono uppercase tracking-wider font-bold text-[#F3F7F5]">
              Review Findings ({filteredFindings.length})
            </h3>

            <SegmentedFilter<CategoryFilter>
              layoutId="review-category-filter"
              ariaLabel="Filter findings by engineering category"
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={CATEGORY_TABS.map((cat) => ({
                value: cat,
                label: cat === 'ALL' ? 'All' : cat.charAt(0) + cat.slice(1).toLowerCase(),
                count: categoryCounts[cat] || 0,
              }))}
            />
          </div>

          {filteredFindings.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No findings in this view"
              description={
                findings.length === 0
                  ? 'The pull request changes passed all deterministic scanners and review policies.'
                  : 'No findings match the selected category filter.'
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredFindings.map((f: any) => {
                const isCollapsed = Boolean(collapsedFindings[f.id]);

                return (
                  <div
                    key={f.id}
                    className={`rounded-2xl bg-[#0A1115] border transition-colors overflow-hidden ${
                      f.dismissed
                        ? 'opacity-65 border-[rgba(255,255,255,0.08)]'
                        : f.severity === 'CRITICAL'
                        ? 'border-[rgba(255,107,122,0.35)]'
                        : f.severity === 'HIGH'
                        ? 'border-[rgba(255,180,84,0.35)]'
                        : 'border-[rgba(255,255,255,0.09)]'
                    }`}
                  >
                    {/* Collapsible Header */}
                    <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => toggleFindingCollapse(f.id)}
                        aria-expanded={!isCollapsed}
                        className="flex items-center gap-2.5 text-left flex-1 min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#34E5A5] rounded-lg"
                      >
                        {isCollapsed ? (
                          <ChevronRight className="w-4 h-4 text-[#9AA7A1] shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[#9AA7A1] shrink-0" />
                        )}
                        <ReviewStatusBadge variant="risk" value={f.severity} />
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.09)] text-[#9AA7A1]">
                          {f.category}
                        </span>
                        <span className="text-sm font-bold text-[#F3F7F5] font-display truncate">
                          {f.title}
                        </span>
                      </button>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-[11px] font-mono text-[#9AA7A1]">
                          {f.filePath}:{f.startLine}
                        </span>
                        {!f.dismissed ? (
                          <button
                            type="button"
                            onClick={() => handleDismissFinding(f.id, 'Dismissed by reviewer')}
                            className="text-[11px] text-[#9AA7A1] hover:text-[#FF6B7A] font-mono font-medium hover:underline"
                          >
                            Dismiss
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#9AA7A1] font-mono italic">
                            Dismissed ({f.dismissReason || 'Reviewed'})
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Collapsible Body */}
                    <AnimatePresence initial={false}>
                      {!isCollapsed && (
                        <motion.div
                          initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="px-4 sm:px-5 pb-5 space-y-3 border-t border-[rgba(255,255,255,0.06)] pt-4"
                        >
                          <p className="text-xs sm:text-sm text-[#F3F7F5] leading-relaxed">{f.explanation}</p>

                          <div className="bg-[#04070A] p-3.5 rounded-xl border border-[rgba(255,255,255,0.08)] font-mono text-[11px] space-y-1">
                            <div className="text-[#9AA7A1]">
                              Location: <strong className="text-[#F3F7F5]">{f.filePath}:{f.startLine}-{f.endLine || f.startLine}</strong>
                            </div>
                            {f.evidence && (
                              <pre className="text-[#FF6B7A] overflow-x-auto whitespace-pre-wrap pt-1.5 font-mono">
                                {f.evidence}
                              </pre>
                            )}
                          </div>

                          <div className="text-xs text-[#F3F7F5] font-mono bg-[rgba(52,229,165,0.08)] p-3.5 rounded-xl border border-[rgba(52,229,165,0.25)] space-y-2">
                            <span className="font-bold text-[#34E5A5] block">Remediation Guidance:</span>
                            <p className="font-sans text-xs text-[#F3F7F5]">{f.remediation}</p>
                            {f.suggestedPatch && (
                              <pre className="text-[#F3F7F5] bg-[#04070A] p-3 rounded-lg border border-[rgba(52,229,165,0.25)] overflow-x-auto whitespace-pre-wrap font-mono text-[11px]">
                                {f.suggestedPatch}
                              </pre>
                            )}
                          </div>

                          {/* Developer Feedback Toolbar */}
                          <div className="pt-3 border-t border-[rgba(255,255,255,0.06)] flex flex-wrap items-center justify-between gap-2.5 text-xs">
                            <div className="flex items-center gap-2 text-[11px] font-mono text-[#9AA7A1]">
                              <span>Finding Feedback:</span>
                              {((f.feedbacks && f.feedbacks.length > 0) || feedbackSuccess[f.id]) && (
                                <span className="font-semibold text-[#34E5A5] bg-[rgba(52,229,165,0.10)] px-2 py-0.5 rounded-full border border-[rgba(52,229,165,0.28)]">
                                  ✓ {(feedbackSuccess[f.id] || f.feedbacks[f.feedbacks.length - 1].feedbackType).replace(/_/g, ' ')}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center flex-wrap gap-1.5">
                              {[
                                { type: 'HELPFUL', label: 'Useful', icon: ThumbsUp },
                                { type: 'FALSE_POSITIVE', label: 'Incorrect', icon: ThumbsDown },
                                { type: 'DUPLICATE', label: 'Duplicate', icon: Copy },
                                { type: 'NOT_APPLICABLE', label: 'Not Applicable', icon: AlertCircle },
                                { type: 'ALREADY_KNOWN', label: 'Already Known', icon: Clock },
                              ].map((item) => {
                                const Icon = item.icon;
                                const isSubmitting = submittingFeedback[f.id] === item.type;
                                const isSelected =
                                  (f.feedbacks && f.feedbacks.some((fb: any) => fb.feedbackType === item.type)) ||
                                  feedbackSuccess[f.id] === item.type;

                                return (
                                  <button
                                    key={item.type}
                                    type="button"
                                    disabled={Boolean(submittingFeedback[f.id])}
                                    onClick={() => handleFeedback(f.id, item.type)}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-mono font-medium transition-colors ${
                                      isSelected
                                        ? 'bg-[#126B50] text-white border-[rgba(52,229,165,0.45)] font-semibold'
                                        : 'bg-[#04070A] border-[rgba(255,255,255,0.09)] text-[#9AA7A1] hover:text-[#F3F7F5] hover:border-[rgba(52,229,165,0.28)]'
                                    }`}
                                  >
                                    <Icon className={`w-3 h-3 ${isSubmitting ? 'animate-spin' : ''}`} />
                                    <span>{item.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
