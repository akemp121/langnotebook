import { useEffect, useReducer, useState, type ReactNode } from 'react';
import { TextInput, View } from 'react-native';
import { PracticeStatus, PracticeButton as Button, PracticeText as Text, practiceStyles as styles } from './PracticeUI';
import type { PracticeContext, ReviewerInput } from './combinedFeedback';
import { FollowupSession, followupApi, type FollowupAdapter } from './followupSession';

/** Render after the complete summary; unmount on exit or attempt replacement. */
export function FollowupPanel(props: PanelProps) {
  return <AttemptFollowupPanel key={JSON.stringify([props.attempt, props.summary])} {...props} />;
}
type PanelProps = {
  attempt: ReviewerInput; summary: string; onRetry: (context: PracticeContext) => void | Promise<void>; adapter?: FollowupAdapter;
  renderPanel?: (followup: ReactNode) => ReactNode;
  onViewChange?: (view: 'results' | 'follow-up-composition' | 'results-with-follow-up-history') => void;
};
function AttemptFollowupPanel({ attempt, summary, onRetry, adapter = followupApi, onViewChange, renderPanel }: PanelProps) {
  const [current] = useState(() => { const s = new FollowupSession(adapter); s.begin(attempt, summary); return s; });
  const [question, setQuestion] = useState('');
  const [composing, setComposing] = useState(false);
  const [, render] = useReducer(n => n + 1, 0);
  useEffect(() => {
    current.begin(attempt, summary);
    return () => current.reset();
  }, [current, attempt, summary]);
  const view = composing ? 'follow-up-composition' : current.turns.length ? 'results-with-follow-up-history' : 'results';
  useEffect(() => { onViewChange?.(view); }, [onViewChange, view]);
  async function ask() {
    const active = current;
    if (active.busy || !question.trim() || current.turns.length >= 12) return;
    const pending = active.ask(question); render(); await pending;
    if (active.turns.length === 0 && !active.error) return;
    if (!active.error) { setQuestion(''); setComposing(false); } render();
  }
  function cancelComposition() {
    if (current.busy) return;
    // Discard only the unsent draft/error; keep the assessment and answered turns.
    current.dismissError();
    setQuestion('');
    setComposing(false);
    render();
  }
  const content = (composing || current.turns.length > 0 || current.error) ? <View style={styles.followupContent}>
    {(composing || current.turns.length > 0) && <Text accessibilityRole="header" style={styles.sectionTitle}>Follow-Up</Text>}
    {composing && <View style={styles.followupComposer}>
      <View style={styles.followupQuestionRow}>
        <Text style={styles.followupYou}>You:</Text>
        <TextInput accessibilityLabel="Follow-up question about this attempt" placeholder="Type your question here…"
          autoFocus multiline maxLength={2000} value={question} onChangeText={setQuestion}
          editable={!current.busy} style={[styles.input, styles.followupInput]} />
      </View>
    </View>}
    {current?.error && <PracticeStatus error>{current.error}</PracticeStatus>}
    <PracticeStatus>{current?.busy ? 'Getting a follow-up answer.' : ''}</PracticeStatus>
    {current.turns.map((turn, i) => <View key={i} style={styles.followupExchange}>
      <View style={styles.followupResponseRow}>
        <Text style={styles.followupSpeaker}>You:</Text>
        <Text style={styles.followupResponse}>{turn.question}</Text>
      </View>
      <View style={styles.followupResponseRow}>
        <Text style={styles.followupSpeaker}>Agent:</Text>
        <PracticeStatus style={styles.followupResponse}>{turn.answer}</PracticeStatus>
      </View>
    </View>)}
    {current && current.turns.length >= 12 && <Text>Follow-up limit reached. Retry the original prompt for a new attempt.</Text>}
  </View> : null;
  return <View style={styles.resultsWithActions}>
    {renderPanel ? renderPanel(content) : content}
    <View style={styles.resultsActions}>
      {composing ? <>
        <Button title="Cancel" variant="secondary" disabled={current.busy} onPress={cancelComposition} />
        <Button title={current.busy ? 'Sending…' : 'Send'} disabled={!question.trim() || current.busy || current.turns.length >= 12} onPress={ask} />
      </> : <>
        <Button title="Ask Question" variant="secondary" onPress={() => setComposing(true)} />
        <Button title="Retry" onPress={async () => { const context = current.retry(); setQuestion(''); setComposing(false); render(); if (context) await onRetry(context); }} />
      </>}
    </View>
  </View>;
}
