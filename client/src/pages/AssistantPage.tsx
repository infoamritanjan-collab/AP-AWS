import type { ChatMessageRecord } from '@shared/schemas/index';
import { MessageSquareText, Send, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../app/ToastContext';
import { useWorkspace } from '../app/WorkspaceContext';
import { PageHeader } from '../components/PageHeader';
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
} from '../components/StatusComponents';
import { apiClient } from '../services/apiClient';

const STARTER_PROMPTS = [
  'What should I learn this week?',
  'Explain my biggest skill gaps',
  'Review my career roadmap',
  'Suggest a project based on my current experience',
  'Help me prepare for an internship interview',
];

export function AssistantPage() {
  const { profile, loading: workspaceLoading } = useWorkspace();
  const { notify } = useToast();

  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.getAssistantHistory();
      setMessages(res.messages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load chat history.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function submitQuestion(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError(null);
    setInput('');
    try {
      const res = await apiClient.sendAssistantMessage(trimmed);
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Assistant request failed.';
      setError(msg);
      setInput(trimmed);
      notify(msg, 'error');
    } finally {
      setSending(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void submitQuestion(input);
  }

  if (workspaceLoading || loading) return <LoadingSkeleton rows={3} />;

  if (!profile) {
    return (
      <div className="stack-lg">
        <PageHeader
          eyebrow="Stage 8 · Career Assistant"
          title="AI Career Assistant"
          subtitle="Ask questions grounded in your profile, assessment, skill gaps, and 90-day roadmap."
        />
        <EmptyState
          title="Profile required"
          description="Create or load your student profile first so the Career Assistant has your real context."
          action={
            <Link to="/onboarding" className="btn btn-primary">
              Start Onboarding
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="Stage 8 · Contextual Career Coach"
        title="AI Career Assistant"
        subtitle={`Grounded in ${profile.name}'s saved profile, latest assessment, skill gaps, and 90-day roadmap for ${profile.primaryTargetRole}.`}
      />

      <ErrorBanner message={error} />

      <div className="card stack-md">
        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <strong style={{ fontSize: '0.875rem' }}>Suggested contextual questions:</strong>
          <span className="badge badge--info">
            <Sparkles size={12} aria-hidden="true" />
            Uses live DB context
          </span>
        </div>
        <div className="chip-list">
          {STARTER_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={sending}
              onClick={() => submitQuestion(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Thread */}
      <section
        className="card stack-md"
        aria-label="Conversation history"
        style={{ minBlockSize: '320px', maxBlockSize: '560px', overflowY: 'auto' }}
      >
        {messages.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '2.5rem 1rem',
              color: 'var(--ink-secondary)',
            }}
          >
            <MessageSquareText
              size={28}
              style={{ marginInline: 'auto', marginBottom: '0.75rem', color: 'var(--accent-pine)' }}
              aria-hidden="true"
            />
            <p>
              Ask anything about your <strong>{profile.primaryTargetRole}</strong> skill gaps, weekly
              roadmap tasks, or internship preparation.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <article
              key={msg.id}
              style={{
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxInlineSize: 'min(680px, 92%)',
                padding: '0.95rem 1.125rem',
                borderRadius: 'var(--radius-lg)',
                background:
                  msg.role === 'user' ? 'var(--bg-rail)' : 'var(--bg-subtle)',
                color: msg.role === 'user' ? 'var(--ink-on-rail)' : 'var(--ink-primary)',
                border:
                  msg.role === 'user' ? 'none' : '1px solid var(--border-subtle)',
              }}
            >
              <div
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  opacity: 0.78,
                  marginBottom: '0.35rem',
                }}
              >
                {msg.role === 'user' ? profile.name : 'CareerPilot Assistant'}
              </div>
              <p style={{ whiteSpace: 'pre-wrap', fontSize: '0.94rem', lineHeight: 1.58 }}>
                {msg.content}
              </p>

              {msg.role === 'assistant' &&
                (msg.referencedSkills.length > 0 ||
                  msg.referencedTasks.length > 0 ||
                  msg.guidanceDistinction) && (
                  <div
                    style={{
                      marginTop: '0.75rem',
                      paddingTop: '0.625rem',
                      borderTop: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.45rem',
                      fontSize: '0.8rem',
                    }}
                  >
                    {msg.referencedSkills.length > 0 && (
                      <div className="chip-list">
                        <span style={{ fontWeight: 700, color: 'var(--ink-secondary)' }}>
                          Referenced skills:
                        </span>
                        {msg.referencedSkills.map((sk) => (
                          <span key={sk} className="badge badge--info">
                            {sk}
                          </span>
                        ))}
                      </div>
                    )}
                    {msg.referencedTasks.length > 0 && (
                      <div className="chip-list">
                        <span style={{ fontWeight: 700, color: 'var(--ink-secondary)' }}>
                          Referenced tasks:
                        </span>
                        {msg.referencedTasks.map((tk) => (
                          <span key={tk} className="badge badge--pine">
                            {tk}
                          </span>
                        ))}
                      </div>
                    )}
                    {msg.guidanceDistinction && (
                      <p style={{ color: 'var(--ink-muted)', marginTop: '0.15rem' }}>
                        <strong>Fact vs. Guidance:</strong> {msg.guidanceDistinction}
                      </p>
                    )}
                  </div>
                )}
            </article>
          ))
        )}
        <div ref={bottomRef} />
      </section>

      {/* Composer */}
      <form onSubmit={handleFormSubmit} className="card stack-sm">
        <label htmlFor="assistant-input" className="field-label">
          Ask CareerPilot Assistant
        </label>
        <div className="row-wrap" style={{ alignItems: 'stretch' }}>
          <textarea
            id="assistant-input"
            className="textarea"
            style={{ flex: '1 1 300px', minBlockSize: '56px' }}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (!e.nativeEvent.isComposing && e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void submitQuestion(input);
              }
            }}
            placeholder="Ask about your skill gaps, next roadmap task, or interview prep..."
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={sending || !input.trim()}
            style={{ alignSelf: 'flex-end' }}
          >
            <Send size={16} aria-hidden="true" />
            {sending ? 'Thinking...' : 'Send'}
          </button>
        </div>
      </form>
    </div>
  );
}
