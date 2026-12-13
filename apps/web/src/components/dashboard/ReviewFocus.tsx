import Link from 'next/link';
import { GitPullRequest, MessageSquare, ShieldAlert } from 'lucide-react';

type RecentPR = {
  title: string;
  number: number;
  repoFullName?: string;
  repoName?: string;
  latestReview?: { id?: string; status?: string; overallRisk?: string } | null;
};

export function ReviewFocus({ requests }: { requests: RecentPR[] }) {
  // Never mutate the chronological list, or infer a safe result for a pending review.
  const priority = ['CRITICAL', 'HIGH'].map(risk => requests.find(pr =>
    pr.latestReview?.status === 'COMPLETED' && pr.latestReview.overallRisk === risk
  )).find(Boolean);
  const next = priority || requests.find(pr => !pr.latestReview) || requests[0];
  const review = next?.latestReview;
  const Icon = priority ? ShieldAlert : GitPullRequest;
  const href = review?.id ? '/dashboard/reviews/' + review.id : '/dashboard/pull-requests';

  return (
    <section aria-label="Review focus" className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0a1717]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_right,rgba(49,232,173,0.10),transparent_70%)]" />
      <div className="relative flex flex-col justify-between gap-5 p-5 sm:p-6 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <div className={'flex items-center gap-2 text-sm font-semibold ' + (priority ? 'text-[#ffbb76]' : 'text-[#64e9bb]')}>
            <Icon size={17} />
            {priority ? (review?.overallRisk === 'CRITICAL' ? 'Critical risk' : 'High risk') + ' · Recent reviews' :
              next && !review ? 'Awaiting review' : next ? 'Latest pull request' : 'Start a review'}
          </div>
          <h2 className="mt-2 truncate text-xl font-semibold tracking-tight sm:text-2xl" title={next?.title}>
            {next ? next.title : 'Select a pull request to review'}
          </h2>
          {next && <p className="mt-1 truncate font-mono text-sm text-[#adc1bd]">{next.repoFullName || next.repoName} #{next.number}</p>}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3 text-sm font-medium">
          <Link href={href} className="rounded-lg bg-[#50e6b1] px-4 py-3 text-[#061813] hover:bg-[#97f2d4]">
            {review?.id ? 'Open review' : 'Browse pull requests'}
          </Link>
          <Link className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-4 py-3 hover:bg-white/5" href="/dashboard/qna">
            <MessageSquare size={16} /> Ask about code
          </Link>
        </div>
      </div>
    </section>
  );
}
