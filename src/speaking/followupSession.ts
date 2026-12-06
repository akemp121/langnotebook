import type { PracticeContext, ReviewerInput, Review } from './combinedFeedback';
export type FollowupTurn = { question: string; answer: string };
export type FollowupRequest = { attempt: ReviewerInput; summary: string; messages: readonly FollowupTurn[]; question: string };
export type FollowupAdapter = (request: FollowupRequest) => Promise<Review>;
export class FollowupSession {
  turns: FollowupTurn[] = [];
  busy = false;
  error?: string;
  private generation = 0;
  private attempt?: ReviewerInput;
  private summary = '';
  constructor(private adapter: FollowupAdapter) {}
  begin(attempt: ReviewerInput, summary: string) { this.reset(); this.attempt = structuredClone(attempt); this.summary = summary; }
  reset() { this.generation++; this.turns = []; this.busy = false; this.error = undefined; this.attempt = undefined; this.summary = ''; }
  dismissError() { if (!this.busy) this.error = undefined; }
  /** Clear all attempt data while retaining only a fresh copy of the original prompt. */
  retry(): PracticeContext | undefined { const context = this.attempt && structuredClone(this.attempt.context); this.reset(); return context; }
  async ask(question: string) {
    if (!this.attempt || this.busy || !question.trim() || question.length > 2000 || this.turns.length >= 12) return;
    const generation = this.generation;
    this.busy = true; this.error = undefined;
    try {
      const review = await this.adapter({ attempt: structuredClone(this.attempt), summary: this.summary, messages: structuredClone(this.turns), question: question.trim() });
      if (generation !== this.generation) return;
      if (!review.prose?.trim()) throw Error();
      this.turns = [...this.turns, { question: question.trim(), answer: review.prose }];
    } catch { if (generation === this.generation) this.error = 'Follow-up service failed. Please retry.'; }
    finally { if (generation === this.generation) this.busy = false; }
  }
}
export const followupApi: FollowupAdapter = async input => {
  const response = await fetch('/api/followup-speaking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input), signal: AbortSignal.timeout(65000) });
  if (!response.ok) throw Error('followup-failed');
  const result = await response.json();
  if (typeof result.prose !== 'string' || typeof result.misunderstanding !== 'boolean') throw Error('invalid-response');
  return result;
};
