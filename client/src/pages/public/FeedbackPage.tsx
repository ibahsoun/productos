import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Boxes, CheckCircle2, Link2Off, Loader2, Send, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { cn } from '@/lib/utils';

interface PublicWave {
  projectName: string;
  waveName: string;
  phase: string;
  status: string;
  features: { id: string; title: string; description?: string }[];
}

interface DraftEntry {
  rating?: number;
  comment: string;
}

/**
 * Public beta-tester feedback form (no sign-in): /feedback/:token. Testers rate and
 * comment on each core feature of the wave; entries with a comment are submitted.
 */
export function FeedbackPage() {
  const { token = '' } = useParams<{ token: string }>();
  const [testerName, setTesterName] = useState('');
  const [drafts, setDrafts] = useState<Record<string, DraftEntry>>({});
  const [submitted, setSubmitted] = useState(false);

  const wave = useQuery({
    queryKey: ['public-feedback', token],
    queryFn: async () => {
      const { data } = await apiClient.get<PublicWave>(`/public/feedback/${token}`);
      return data;
    },
    enabled: Boolean(token),
    retry: false,
  });

  const submit = useMutation({
    mutationFn: async () => {
      const entries = Object.entries(drafts)
        .filter(([, d]) => d.comment.trim().length > 0)
        .map(([featureId, d]) => ({
          featureId,
          rating: d.rating,
          comment: d.comment.trim(),
        }));
      const { data } = await apiClient.post<{ submitted: number }>(`/public/feedback/${token}`, {
        testerName: testerName.trim() || undefined,
        entries,
      });
      return data;
    },
    onSuccess: () => setSubmitted(true),
  });

  const setDraft = (featureId: string, patch: Partial<DraftEntry>) =>
    setDrafts((prev) => {
      const current = prev[featureId] ?? { comment: '' };
      return { ...prev, [featureId]: { ...current, ...patch } };
    });

  const readyCount = Object.values(drafts).filter((d) => d.comment.trim()).length;

  return (
    <div className="relative min-h-screen overflow-hidden bg-background px-4 py-10 text-foreground">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[60vh] bg-ai-glow" aria-hidden />

      <div className="relative mx-auto w-full max-w-2xl">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="mb-3 inline-flex size-11 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Boxes className="size-6" />
          </span>
          <h1 className="text-xl font-semibold tracking-[-0.01em]">
            {wave.data ? `${wave.data.projectName} — beta feedback` : 'Beta feedback'}
          </h1>
          {wave.data && (
            <p className="mt-1 text-sm text-muted-foreground">
              {wave.data.waveName} · You’re testing {wave.data.features.length} core{' '}
              {wave.data.features.length === 1 ? 'feature' : 'features'}. Your notes go straight to
              the team.
            </p>
          )}
        </div>

        {wave.isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-40 w-full" />
            ))}
          </div>
        ) : wave.isError ? (
          <StateCard
            icon={<Link2Off className="size-8 text-muted-foreground" />}
            title="This feedback link is no longer valid"
            body="The wave may have ended or the link was revoked. Ask the team for a fresh one."
          />
        ) : submitted ? (
          <StateCard
            icon={<CheckCircle2 className="size-8 text-primary" />}
            title="Thank you!"
            body="Your feedback was sent to the team — it directly shapes what ships next."
          />
        ) : wave.data ? (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (readyCount > 0) submit.mutate();
            }}
          >
            <div className="rounded-lg border border-border bg-card p-4">
              <label className="block">
                <span className="mb-1.5 block font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground">
                  Your name (optional)
                </span>
                <Input
                  value={testerName}
                  onChange={(e) => setTesterName(e.target.value)}
                  placeholder="So the team knows who to thank"
                  maxLength={120}
                />
              </label>
            </div>

            {wave.data.features.map((feature) => {
              const draft = drafts[feature.id] ?? { comment: '' };
              return (
                <div key={feature.id} className="rounded-lg border border-border bg-card p-4">
                  <h2 className="text-sm font-semibold">{feature.title}</h2>
                  {feature.description && (
                    <p className="mt-0.5 text-xs text-muted-foreground">{feature.description}</p>
                  )}

                  <div
                    className="mt-3 flex items-center gap-1"
                    role="radiogroup"
                    aria-label={`Rating for ${feature.title}`}
                  >
                    {[1, 2, 3, 4, 5].map((n) => {
                      const active = (draft.rating ?? 0) >= n;
                      return (
                        <button
                          key={n}
                          type="button"
                          role="radio"
                          aria-checked={draft.rating === n}
                          aria-label={`${n} star${n > 1 ? 's' : ''}`}
                          onClick={() =>
                            setDraft(feature.id, { rating: draft.rating === n ? undefined : n })
                          }
                          className="rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Star
                            className={cn(
                              'size-5 transition-colors',
                              active
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-muted-foreground/40 hover:text-muted-foreground',
                            )}
                          />
                        </button>
                      );
                    })}
                    {draft.rating && (
                      <span className="ml-1 text-xs text-muted-foreground">{draft.rating}/5</span>
                    )}
                  </div>

                  <textarea
                    value={draft.comment}
                    onChange={(e) => setDraft(feature.id, { comment: e.target.value })}
                    rows={3}
                    maxLength={5000}
                    placeholder="What worked? What broke? What’s missing?"
                    aria-label={`Feedback for ${feature.title}`}
                    className="mt-3 flex w-full rounded border border-input bg-transparent px-3 py-2 text-sm text-foreground transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ring)_30%,transparent)]"
                  />
                </div>
              );
            })}

            {submit.isError && (
              <p role="alert" className="text-sm text-destructive">
                Couldn’t submit: {getApiErrorMessage(submit.error)}
              </p>
            )}

            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                {readyCount === 0
                  ? 'Write a comment on at least one feature to submit.'
                  : `${readyCount} of ${wave.data.features.length} features have feedback.`}
              </p>
              <Button type="submit" disabled={readyCount === 0 || submit.isPending}>
                {submit.isPending ? <Loader2 className="animate-spin" /> : <Send />}
                {submit.isPending ? 'Sending…' : 'Send feedback'}
              </Button>
            </div>
          </form>
        ) : null}
      </div>
    </div>
  );
}

function StateCard({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-border bg-card px-6 py-12 text-center">
      {icon}
      <h2 className="mt-3 text-base font-semibold">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
