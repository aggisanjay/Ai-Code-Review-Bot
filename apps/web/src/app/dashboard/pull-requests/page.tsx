'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, FolderGit2, ArrowUpRight, GitBranch } from 'lucide-react';
import { Header } from '../../../components/dashboard/Header';
import { DashboardPanel } from '../../../components/dashboard/DashboardPanel';
import { SegmentedFilter } from '../../../components/ui/SegmentedFilter';
import { ReviewStatusBadge } from '../../../components/reviews/ReviewStatusBadge';
import { LoadingSkeleton } from '../../../components/ui/LoadingSkeleton';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ErrorState } from '../../../components/ui/ErrorState';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

type RiskFilter = 'ALL' | 'CRITICAL' | 'HIGH' | 'SAFE' | 'NOT_REVIEWED';

function getPrRisk(pr: any): string {
  if (!pr?.latestReview || !pr.latestReview.overallRisk) {
    return 'NOT_REVIEWED';
  }
  return pr.latestReview.overallRisk;
}

export default function PullRequestsPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [selectedRisk, setSelectedRisk] = useState<RiskFilter>('ALL');
  const [pullRequests, setPullRequests] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const inFlightRef = useRef(false);

  const fetchPrs = useCallback(async () => {
    if (inFlightRef.current) return;
    const token = typeof window !== 'undefined' ? localStorage.getItem('reviewflow_token') : null;
    if (!token) {
      router.push('/login');
      return;
    }

    inFlightRef.current = true;
    try {
      const res = await fetch(`${API_URL}/pull-requests?limit=50`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        localStorage.removeItem('reviewflow_token');
        router.push('/login');
        return;
      }

      if (!res.ok) {
        throw new Error(`Request failed (${res.status})`);
      }

      const json = await res.json();
      setPullRequests(json.data || []);
      setIsLiveConnected(true);
      setError(null);
    } catch (err: any) {
      setIsLiveConnected(false);
      setError(err?.message || 'Unable to synchronize pull requests.');
    } finally {
      inFlightRef.current = false;
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchPrs();
    const interval = setInterval(fetchPrs, 5000);
    return () => clearInterval(interval);
  }, [fetchPrs]);

  const counts = useMemo(() => {
    return {
      ALL: pullRequests.length,
      CRITICAL: pullRequests.filter((pr) => getPrRisk(pr) === 'CRITICAL').length,
      HIGH: pullRequests.filter((pr) => getPrRisk(pr) === 'HIGH').length,
      SAFE: pullRequests.filter((pr) => getPrRisk(pr) === 'SAFE').length,
      NOT_REVIEWED: pullRequests.filter((pr) => getPrRisk(pr) === 'NOT_REVIEWED').length,
    };
  }, [pullRequests]);

  const filtered = useMemo(() => {
    return pullRequests.filter((pr) => {
      const risk = getPrRisk(pr);
      if (selectedRisk !== 'ALL' && risk !== selectedRisk) return false;
      if (search) {
        const q = search.toLowerCase();
        const title = (pr.title || '').toLowerCase();
        const repo = (pr.repoFullName || pr.repoName || '').toLowerCase();
        const author = (pr.author || '').toLowerCase();
        return title.includes(q) || repo.includes(q) || author.includes(q);
      }
      return true;
    });
  }, [pullRequests, selectedRisk, search]);

  return (
    <div className="flex-1 pb-16 bg-[#04070A]">
      <Header
        title="Pull Request Review Queue"
        description="Monitor automated reviews, risk assessments, and line-level findings across all repositories."
        isConnected={isLiveConnected}
      />

      <div className="px-6 sm:px-8 pt-7 space-y-5 max-w-7xl mx-auto">
        {error && <ErrorState message={error} onRetry={fetchPrs} />}

        {/* Search & Segmented Risk Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded-2xl bg-[#0A1115] border border-[rgba(255,255,255,0.09)]">
          <div className="flex items-center gap-3 flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-[#9AA7A1] shrink-0" aria-hidden="true" />
            <input
              type="text"
              aria-label="Search pull requests"
              placeholder="Search by PR title, repository, or author..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent border-none text-xs sm:text-sm text-[#F3F7F5] placeholder-[#9AA7A1]/60 focus:outline-none w-full"
            />
          </div>

          <SegmentedFilter<RiskFilter>
            layoutId="pr-risk-filter"
            ariaLabel="Filter pull requests by risk"
            value={selectedRisk}
            onChange={setSelectedRisk}
            options={[
              { value: 'ALL', label: 'All', count: counts.ALL },
              { value: 'CRITICAL', label: 'Critical', count: counts.CRITICAL },
              { value: 'HIGH', label: 'High', count: counts.HIGH },
              { value: 'SAFE', label: 'Safe', count: counts.SAFE },
              { value: 'NOT_REVIEWED', label: 'Not Reviewed', count: counts.NOT_REVIEWED },
            ]}
          />
        </div>

        {/* PR Queue Table / Cards */}
        <DashboardPanel
          title={`${filtered.length} Pull Request${filtered.length === 1 ? '' : 's'}`}
          description="Click any pull request to inspect its full AI review workspace"
          noPadding
          headerAction={
            <div className="flex items-center gap-2 text-[11px] font-mono text-[#9AA7A1]">
              <span
                className={`w-2 h-2 rounded-full ${
                  isLiveConnected ? 'bg-[#10B981] animate-pulse' : 'bg-[#9AA7A1]'
                }`}
              />
              <span>{isLiveConnected ? 'Live Sync' : 'Standby'}</span>
            </div>
          }
        >
          {isLoading ? (
            <LoadingSkeleton variant="table" count={5} className="border-0 rounded-none" />
          ) : filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={FolderGit2}
                title="No pull requests found"
                description={
                  search || selectedRisk !== 'ALL'
                    ? 'No pull requests match your current search or risk filter.'
                    : 'Open a pull request in one of your connected repositories to trigger an automated AI review.'
                }
                actionLabel={!search && selectedRisk === 'ALL' ? 'Connect Repositories' : undefined}
                actionHref={!search && selectedRisk === 'ALL' ? '/dashboard/repositories' : undefined}
              />
            </div>
          ) : (
            <>
              {/* Desktop Compact Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[rgba(255,255,255,0.08)] bg-[#04070A]/60 text-[10px] font-mono uppercase tracking-wider text-[#9AA7A1]">
                      <th className="py-3 px-5 font-bold">Pull Request</th>
                      <th className="py-3 px-4 font-bold">Author</th>
                      <th className="py-3 px-4 font-bold">Review Status</th>
                      <th className="py-3 px-4 font-bold">Risk</th>
                      <th className="py-3 px-4 font-bold">Findings</th>
                      <th className="py-3 px-4 font-bold">Updated</th>
                      <th className="py-3 px-5 text-right font-bold">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[rgba(255,255,255,0.06)]">
                    {filtered.map((pr) => {
                      const latestJob = pr.latestReview;
                      const risk = getPrRisk(pr);
                      const totalFindings = latestJob?.totalFindings ?? null;
                      const criticalCount = latestJob?.findingCounts?.CRITICAL || 0;
                      const highCount = latestJob?.findingCounts?.HIGH || 0;
                      const timestamp = latestJob?.createdAt || pr.updatedAt;
                      const targetHref = latestJob?.id
                        ? `/dashboard/reviews/${latestJob.id}`
                        : '/dashboard/repositories';

                      return (
                        <tr
                          key={pr.id}
                          onClick={() => router.push(targetHref)}
                          className="hover:bg-[rgba(255,255,255,0.03)] transition-colors cursor-pointer group"
                        >
                          <td className="py-3.5 px-5 max-w-[340px]">
                            <div className="flex items-center gap-2 text-[11px] font-mono text-[#9AA7A1]">
                              <span className="truncate">{pr.repoFullName || pr.repoName}</span>
                              <span className="text-[#34E5A5] font-bold">#{pr.number}</span>
                            </div>
                            <div className="font-semibold text-[#F3F7F5] group-hover:text-[#34E5A5] transition-colors truncate mt-0.5">
                              {pr.title}
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] font-mono text-[#9AA7A1] mt-1">
                              <GitBranch className="w-3 h-3 text-[#34E5A5]" />
                              <span className="truncate max-w-[160px]">{pr.headBranch}</span>
                              <span>•</span>
                              <span>{pr.headSha?.substring(0, 7) || 'HEAD'}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              {pr.authorAvatarUrl ? (
                                <img
                                  src={pr.authorAvatarUrl}
                                  alt={pr.author}
                                  className="w-6 h-6 rounded-full border border-[rgba(255,255,255,0.09)]"
                                />
                              ) : (
                                <div className="w-6 h-6 rounded-full bg-[rgba(52,229,165,0.10)] border border-[rgba(52,229,165,0.28)] flex items-center justify-center text-[10px] font-mono text-[#34E5A5] font-bold">
                                  {(pr.author || 'U').substring(0, 2).toUpperCase()}
                                </div>
                              )}
                              <span className="font-mono text-xs text-[#F3F7F5]">@{pr.author}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            {latestJob?.status ? (
                              <ReviewStatusBadge variant="status" value={latestJob.status} />
                            ) : (
                              <span className="text-[11px] font-mono text-[#9AA7A1]">Not triggered</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <ReviewStatusBadge variant="risk" value={risk} />
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap font-mono text-[11px]">
                            {totalFindings === null ? (
                              <span className="text-[#9AA7A1]">—</span>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <span className="text-[#F3F7F5] font-semibold">{totalFindings}</span>
                                {criticalCount > 0 && (
                                  <span className="text-[#FF6B7A] font-bold">({criticalCount} crit)</span>
                                )}
                                {criticalCount === 0 && highCount > 0 && (
                                  <span className="text-[#FFB454] font-bold">({highCount} high)</span>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap font-mono text-[11px] text-[#9AA7A1]">
                            {timestamp ? new Date(timestamp).toLocaleDateString() : '—'}
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <Link
                              href={targetHref}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-[#34E5A5] hover:underline"
                            >
                              <span>{latestJob?.id ? 'Details' : 'Repos'}</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Responsive Cards */}
              <div className="md:hidden divide-y divide-[rgba(255,255,255,0.06)]">
                {filtered.map((pr) => {
                  const latestJob = pr.latestReview;
                  const risk = getPrRisk(pr);
                  const targetHref = latestJob?.id
                    ? `/dashboard/reviews/${latestJob.id}`
                    : '/dashboard/repositories';

                  return (
                    <Link
                      key={pr.id}
                      href={targetHref}
                      className="p-4 block hover:bg-[rgba(255,255,255,0.03)] transition-colors space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-[#9AA7A1] truncate">
                          {pr.repoFullName || pr.repoName}#{pr.number}
                        </span>
                        <ReviewStatusBadge variant="risk" value={risk} />
                      </div>
                      <h3 className="text-sm font-semibold text-[#F3F7F5]">{pr.title}</h3>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#9AA7A1]">
                        <span>@{pr.author}</span>
                        {latestJob?.status && <ReviewStatusBadge variant="status" value={latestJob.status} />}
                        <span>
                          {typeof latestJob?.totalFindings === 'number'
                            ? `${latestJob.totalFindings} findings`
                            : 'Not reviewed'}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </>
          )}
        </DashboardPanel>
      </div>
    </div>
  );
}
