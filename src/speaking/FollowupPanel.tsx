import { useEffect, useReducer, useState } from 'react';
import { TextInput, View } from 'react-native';
import { PracticeButton as Button, PracticeText as Text, practiceStyles as styles } from './PracticeUI';
import type { PracticeContext, ReviewerInput } from './combinedFeedback';
import { FollowupSession, followupApi, type FollowupAdapter } from './followupSession';

/** Render after the complete summary; unmount on exit or attempt replacement. */
export function FollowupPanel(props: PanelProps) {
  return <AttemptFollowupPanel key={JSON.stringify([props.attempt, props.summary])} {...props} />;
}
type PanelProps = {
  attempt: ReviewerInput; summary: string; onRetry: (context: PracticeContext) => void; adapter?: FollowupAdapter;
  onViewChange?: (view: 'results' | 'follow-up-composition' | 'results-with-follow-up-history') => void;
};
function AttemptFollowupPanel({ attempt, summary, onRetry, adapter = followupApi, onViewChange }: PanelProps) {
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
    if (!active) return;
    const pending = active.ask(question); render(); await pending;
    if (active.turns.length === 0 && !active.error) return;
    if (!active.error) { setQuestion(''); setComposing(false); } render();
  }
  return <View style={{ gap: 16 }}>
    <Text accessibilityRole="header" style={styles.sectionTitle}>Keep the conversation going</Text><Text style={styles.note}>Ask about a word, a phrase, or the feedback on this attempt.</Text>
    {!composing && <Button title="Ask Question" onPress={() => setComposing(true)} />}
    {composing && <><TextInput accessibilityLabel="Follow-up question about this attempt" placeholder="Ask a follow-up question" multiline maxLength={2000} value={question} onChangeText={setQuestion} editable={!current?.busy} style={styles.input} />
    <Button title={current?.busy ? 'Asking…' : 'Ask follow-up'} disabled={!question.trim() || !current || current.busy || current.turns.length >= 12} onPress={ask} />
    <Button title="Cancel" disabled={current.busy} onPress={() => { setQuestion(''); setComposing(false); }} /></>}
    {current?.error && <Text style={styles.error} accessibilityRole="alert">{current.error}</Text>}
    <Text accessibilityLiveRegion="polite">{current?.busy ? 'Getting a follow-up answer.' : ''}</Text>
    {current.turns.map((turn, i) => <View key={i} style={styles.inset}><Text style={styles.note}>Your question</Text><Text>{turn.question}</Text><Text accessibilityLiveRegion="polite">{turn.answer}</Text></View>)}
    {current && current.turns.length >= 12 && <Text>Follow-up limit reached. Retry the original prompt for a new attempt.</Text>}
    <Button title="Retry original prompt" onPress={() => { const context = current.retry(); setQuestion(''); render(); if (context) onRetry(context); }} />
    <Text style={styles.note}>This conversation is temporary and clears when you leave or retry.</Text>
  </View>;
}
