'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  GitPullRequest,
  ShieldAlert,
  Clock,
  Zap,
  ArrowUpRight,
  FolderGit2,
  Plus,
  Github,
  Coins,
  Layers,
  Activity,
  Bug,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { Header } from '../../components/dashboard/Header';
import { InsightCharts } from '../../components/dashboard/InsightCharts';
import { MetricCard } from '../../components/dashboard/MetricCard';
import { DashboardPanel } from '../../components/dashboard/DashboardPanel';
import { ReviewStatusBadge } from '../../components/reviews/ReviewStatusBadge';
import { LoadingSkeleton } from '../../components/ui/LoadingSkeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorState } from '../../components/ui/ErrorState';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

type SyncState = 'connecting' | 'live' | 'partial' | 'error';

export default function DashboardOverviewPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [analytics, setAnalytics] = useState<any>(null);
  const [pullRequests, setPullRequests] = useState<any[]>([]);
  const [repositories, setRepositories] = useState<any[]>([]);
  const [installations, setInstallations] = useState<any[]>([]);
  const [syncState, setSyncState] = useState<SyncState>('connecting');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const inFlightRef = useRef(false);

  const fetchData = useCallback(async () => {
    if (inFlightRef.current) return;
    const token = typeof window !== 'undefined' ? localStorage.getItem('reviewflow_token') : null;
    if (!token) {
      router.push('/login');
      return;
    }

    inFlightRef.current = true;
    try {
      const results = await Promise.allSettled([
        fetch(`${API_URL}/analytics/overview`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/pull-requests?limit=5`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/repositories/installations`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/repositories`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      const responses = results.map((r) => (r.status === 'fulfilled' ? r.value : null));
      if (responses.some((res) => res?.status === 401)) {
        localStorage.removeItem('reviewflow_token');
        router.push('/login');
        return;
      }

      const [analyticsRes, prsRes, instRes, reposRes] = responses;
      let okCount = 0;

      if (analyticsRes?.ok) {
        const json = await analyticsRes.json();
        setAnalytics(json.data);
        okCount++;
      }
      if (prsRes?.ok) {
        const json = await prsRes.json();
        setPullRequests(json.data || []);
        okCount++;
      }
      if (instRes?.ok) {
        const json = await instRes.json();
        setInstallations(json.data || []);
        okCount++;
      }
      if (reposRes?.ok) {
        const json = await reposRes.json();
        setRepositories(json.data || []);
        okCount++;
      }

      if (okCount === 4) {
        setSyncState('live');
        setSyncMessage(null);
        setLastSyncTime(new Date().toLocaleTimeString());
      } else if (okCount > 0) {
        setSyncState('partial');
        setSyncMessage('Some telemetry endpoints returned an error. Displaying last available data.');
        setLastSyncTime(new Date().toLocaleTimeString());
      } else {
        setSyncState('error');
        setSyncMessage('Unable to reach ReviewFlow API. Retrying automatically...');
      }
    } catch {
      setSyncState('error');
      setSyncMessage('Network error while synchronizing dashboard telemetry.');
    } finally {
      inFlightRef.current = false;
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const totalReviews = analytics?.totalReviews ?? 0;
  const totalFindings = analytics?.totalFindings ?? 0;
  const criticalDetected = analytics?.criticalFindingsDetected ?? analytics?.criticalIssuesPrevented ?? 0;
  const avgDuration =
    typeof analytics?.averageReviewDurationSeconds === 'number'
      ? `${analytics.averageReviewDurationSeconds}s`
      : '—';
  const hoursSaved =
    typeof analytics?.timeSavedHours === 'number' ? `${analytics.timeSavedHours} hrs` : '0.0 hrs';
  const totalTokens = analytics?.totalTokensUsed ?? 0;
  const totalCostUsd =
    typeof analytics?.totalEstimatedCostUsd === 'number' ? analytics.totalEstimatedCostUsd : 0;
  const recentOperations = analytics?.recentOperations || [];

  const isGitHubConnected = installations.length > 0;

  return (
    <div className="flex-1 pb-16 bg-[#04070A]">
      <Header
        title="Dashboard Overview"
        description="Automated code review telemetry, pull request security posture, and engineering velocity."
        isConnected={isGitHubConnected}
        action={
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-[11px] font-mono ${
              syncState === 'live'
                ? 'bg-[rgba(52,229,165,0.08)] border-[rgba(52,229,165,0.28)] text-[#34E5A5]'
                : syncState === 'partial'
                ? 'bg-[rgba(255,180,84,0.10)] border-[rgba(255,180,84,0.28)] text-[#FFB454]'
                : syncState === 'error'
                ? 'bg-[rgba(255,107,122,0.10)] border-[rgba(255,107,122,0.28)] text-[#FF6B7A]'
                : 'bg-[#0A1115] border-[rgba(255,255,255,0.09)] text-[#9AA7A1]'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                syncState === 'live'
                  ? 'bg-[#10B981] animate-pulse'
                  : syncState === 'partial'
                  ? 'bg-[#FFB454]'
                  : syncState === 'error'
                  ? 'bg-[#FF6B7A]'
                  : 'bg-[#9AA7A1]'
              }`}
            />
            <span>
              {syncState === 'live' && lastSyncTime
                ? `Synced ${lastSyncTime}`
                : syncState === 'partial'
                ? `Partial Sync (${lastSyncTime || 'now'})`
                : syncState === 'error'
                ? 'Sync Error'
                : 'Syncing...'}
            </span>
          </div>
        }
      />

      <div className="px-6 sm:px-8 pt-7 space-y-6 max-w-7xl mx-auto">
        {syncState === 'error' && syncMessage && (
          <ErrorState title="Dashboard Synchronization Failed" message={syncMessage} onRetry={fetchData} />
        )}

        {syncState === 'partial' && syncMessage && (
          <div className="p-3.5 rounded-xl bg-[rgba(255,180,84,0.08)] border border-[rgba(255,180,84,0.28)] text-[#FFB454] text-xs font-mono flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{syncMessage}</span>
          </div>
        )}

        {/* Connect GitHub Banner when disconnected */}
        {!isLoading && !isGitHubConnected && (
          <div className="p-5 sm:p-6 rounded-2xl bg-[#0A1115] border border-[rgba(52,229,165,0.28)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div className="flex items-start sm:items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-[rgba(52,229,165,0.10)] border border-[rgba(52,229,165,0.28)] flex items-center justify-center shrink-0">
                <Github className="w-5 h-5 text-[#34E5A5]" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#F3F7F5] flex flex-wrap items-center gap-2 font-display">
                  <span>Connect Your GitHub Account or Organization</span>
                  <span className="px-2 py-0.5 rounded-full bg-[rgba(52,229,165,0.10)] text-[#34E5A5] text-[10px] font-mono border border-[rgba(52,229,165,0.28)] font-bold">
                    Action Required
                  </span>
                </h3>
                <p className="text-xs sm:text-sm text-[#9AA7A1] mt-1 max-w-2xl leading-relaxed">
                  Install the ReviewFlow AI GitHub App to enable automated pull request code reviews, security scanning, and repository indexing.
                </p>
              </div>
            </div>
            <Link
              href="/dashboard/repositories"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl btn-primary text-xs font-semibold shrink-0"
            >
              <Github className="w-4 h-4" />
              <span>Connect GitHub</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {/* Primary KPI Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <LoadingSkeleton variant="card" count={4} />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              title="Total Review Jobs"
              value={totalReviews}
              subtitle={totalReviews > 0 ? `${analytics?.completedReviews ?? 0} completed` : 'Awaiting first PR'}
              icon={GitPullRequest}
              accent="mint"
              delay={0}
            />
            <MetricCard
              title="Critical Findings Detected"
              value={criticalDetected}
              subtitle={`${totalFindings} total findings`}
              icon={ShieldAlert}
              accent={criticalDetected > 0 ? 'critical' : 'emerald'}
              delay={0.04}
            />
            <MetricCard
              title="Avg Review Duration"
              value={avgDuration}
              animateValue={avgDuration !== '—'}
              subtitle={avgDuration === '—' ? 'No completed timings' : 'Completed jobs'}
              icon={Clock}
              accent="info"
              delay={0.08}
            />
            <MetricCard
              title="Est. Engineering Hours Saved"
              value={hoursSaved}
              subtitle="Estimated from completed PRs"
              icon={Zap}
              accent="warning"
              delay={0.12}
            />
          </div>
        )}

        {/* Secondary Metering & Connected Repository Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Total Findings"
            value={totalFindings}
            footerLeft="Persisted static + AI"
            icon={Bug}
            accent="purple"
            delay={0.14}
          />
          <MetricCard
            title="Total AI Tokens Used"
            value={totalTokens.toLocaleString()}
            footerLeft={`Reviews: ${(analytics?.reviewsTokensUsed ?? 0).toLocaleString()}`}
            footerRight={`Q&A: ${(analytics?.qnATokensUsed ?? 0).toLocaleString()}`}
            icon={Layers}
            accent="mint"
            delay={0.16}
          />
          <MetricCard
            title="Est. API Cost"
            value={`$${totalCostUsd.toFixed(4)}`}
            animateValue={false}
            footerLeft="Estimated metered spend"
            icon={Coins}
            accent="warning"
            delay={0.18}
          />
          <MetricCard
            title="Connected Repositories"
            value={repositories.length}
            footerLeft={isGitHubConnected ? `${installations.length} GitHub installation(s)` : 'GitHub disconnected'}
            footerRight={
              <Link href="/dashboard/repositories" className="text-[#34E5A5] hover:underline">
                Manage →
              </Link>
            }
            icon={FolderGit2}
            accent={isGitHubConnected ? 'emerald' : 'info'}
            delay={0.2}
          />
        </div>

        {/* Charts Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2">
              <LoadingSkeleton variant="chart" />
            </div>
            <LoadingSkeleton variant="chart" />
          </div>
        ) : (
          <InsightCharts analytics={analytics} />
        )}

        {/* Recent Pull Requests & Recent AI Operations */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Recent Pull Requests */}
          <DashboardPanel
            title="Recent Pull Requests"
            description="Latest PR review jobs and risk assessments"
            className="lg:col-span-7"
            noPadding
            headerAction={
              <Link
                href="/dashboard/pull-requests"
                className="text-xs text-[#34E5A5] font-semibold hover:underline font-mono inline-flex items-center gap-1"
              >
                <span>View All</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            {isLoading ? (
              <LoadingSkeleton variant="table" count={4} className="border-0 rounded-none" />
            ) : pullRequests.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={FolderGit2}
                  title="No pull requests reviewed yet"
                  description="Connect a GitHub repository and open a pull request to trigger your first automated AI code review."
                  actionLabel="Connect Repository"
                  actionHref="/dashboard/repositories"
                />
              </div>
            ) : (
              <div className="divide-y divide-[rgba(255,255,255,0.06)]">
                {pullRequests.map((pr) => {
                  const latestJob = pr.latestReview;
                  const risk = latestJob?.overallRisk ?? null;
                  const duration =
                    typeof latestJob?.durationSeconds === 'number' ? `${latestJob.durationSeconds}s` : '—';
                  const criticalCount = latestJob?.findingCounts?.CRITICAL || 0;
                  const highCount = latestJob?.findingCounts?.HIGH || 0;

                  return (
                    <Link
                      key={pr.id}
                      href={latestJob?.id ? `/dashboard/reviews/${latestJob.id}` : '/dashboard/pull-requests'}
                      className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-[rgba(255,255,255,0.03)] transition-colors group"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        {pr.authorAvatarUrl ? (
                          <img
                            src={pr.authorAvatarUrl}
                            alt={pr.author}
                            className="w-8 h-8 rounded-full border border-[rgba(255,255,255,0.09)] mt-0.5 shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-[rgba(52,229,165,0.10)] border border-[rgba(52,229,165,0.28)] mt-0.5 flex items-center justify-center text-[10px] font-mono text-[#34E5A5] font-bold shrink-0">
                            {(pr.author || 'PR').substring(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-mono text-[#9AA7A1] truncate">
                              {pr.repoFullName || pr.repoName}#{pr.number}
                            </span>
                            <ReviewStatusBadge variant="risk" value={risk} />
                            {latestJob?.status && latestJob.status !== 'COMPLETED' && (
                              <ReviewStatusBadge variant="status" value={latestJob.status} />
                            )}
                          </div>
                          <h4 className="text-xs sm:text-sm font-semibold text-[#F3F7F5] group-hover:text-[#34E5A5] transition-colors mt-1 truncate">
                            {pr.title}
                          </h4>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#9AA7A1] mt-1 font-mono">
                            <span>@{pr.author}</span>
                            <span>•</span>
                            <span>Duration: {duration}</span>
                            <span>•</span>
                            <span>{pr.headSha?.substring(0, 7) || 'HEAD'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {criticalCount > 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-[rgba(255,107,122,0.10)] text-[#FF6B7A] border border-[rgba(255,107,122,0.28)] text-[10px] font-mono font-bold">
                            {criticalCount} Crit
                          </span>
                        ) : highCount > 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-[rgba(255,180,84,0.10)] text-[#FFB454] border border-[rgba(255,180,84,0.28)] text-[10px] font-mono font-bold">
                            {highCount} High
                          </span>
                        ) : latestJob?.status === 'COMPLETED' ? (
                          <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[rgba(52,229,165,0.10)] text-[#34E5A5] border border-[rgba(52,229,165,0.25)] text-[10px] font-mono font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Clean</span>
                          </span>
                        ) : null}
                        <ArrowUpRight className="w-4 h-4 text-[#9AA7A1] group-hover:text-[#34E5A5] transition-colors" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </DashboardPanel>

          {/* Recent AI Operations */}
          <DashboardPanel
            title="Recent AI Operations"
            description="Latest PR reviews and Codebase Q&A executions"
            className="lg:col-span-5"
            noPadding
            headerAction={
              <Link
                href="/dashboard/analytics"
                className="text-xs text-[#34E5A5] font-semibold hover:underline font-mono inline-flex items-center gap-1"
              >
                <span>Observability</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            {recentOperations.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={Activity}
                  title="No recent AI operations"
                  description="Trigger a pull request review or ask a question in Codebase Q&A to see live telemetry."
                  actionLabel="Open Codebase Q&A"
                  actionHref="/dashboard/qna"
                />
              </div>
            ) : (
              <div className="divide-y divide-[rgba(255,255,255,0.06)]">
                {recentOperations.slice(0, 6).map((op: any) => (
                  <div key={op.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                            op.operationType === 'PULL_REQUEST_REVIEW'
                              ? 'bg-[rgba(52,229,165,0.10)] text-[#34E5A5] border-[rgba(52,229,165,0.28)]'
                              : 'bg-[rgba(77,163,255,0.10)] text-[#4DA3FF] border-[rgba(77,163,255,0.28)]'
                          }`}
                        >
                          {op.operationType === 'PULL_REQUEST_REVIEW' ? (
                            <GitPullRequest className="w-2.5 h-2.5" />
                          ) : (
                            <Sparkles className="w-2.5 h-2.5" />
                          )}
                          <span>{op.operationType === 'PULL_REQUEST_REVIEW' ? 'REVIEW' : 'Q&A'}</span>
                        </span>
                        <span className="text-[11px] font-mono text-[#9AA7A1] truncate">{op.repoName}</span>
                      </div>
                      <p className="text-xs font-medium text-[#F3F7F5] truncate mt-1">{op.label}</p>
                    </div>
                    <div className="text-right font-mono text-[11px] shrink-0">
                      <div className="text-[#F3F7F5] font-semibold">
                        {typeof op.tokensUsed === 'number' ? `${op.tokensUsed.toLocaleString()} tok` : '—'}
                      </div>
                      <div className="text-[#9AA7A1] text-[10px]">
                        {op.durationText ?? '—'} • {op.modelUsed || 'unrecorded'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DashboardPanel>
        </div>

        {/* Connected Repositories Quick Strip */}
        {repositories.length > 0 && (
          <DashboardPanel
            title="Connected Repositories"
            description="Active repositories monitored by ReviewFlow AI"
            headerAction={
              <Link
                href="/dashboard/repositories"
                className="text-xs text-[#34E5A5] font-semibold hover:underline font-mono inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Manage Repositories</span>
              </Link>
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {repositories.slice(0, 6).map((repo: any) => (
                <Link
                  key={repo.id}
                  href={`/dashboard/repositories`}
                  className="p-3.5 rounded-xl bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.07)] hover:border-[rgba(52,229,165,0.30)] transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-bold text-[#F3F7F5] truncate">{repo.fullName}</div>
                    <div className="text-[10px] font-mono text-[#9AA7A1] mt-0.5">
                      Default: {repo.defaultBranch || 'main'} • {repo.isPrivate ? 'Private' : 'Public'}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[rgba(16,185,129,0.10)] border border-[rgba(52,229,165,0.25)] text-[#34E5A5] text-[10px] font-mono font-semibold shrink-0">
                    Active
                  </span>
                </Link>
              ))}
            </div>
          </DashboardPanel>
        )}
      </div>
    </div>
  );
}
