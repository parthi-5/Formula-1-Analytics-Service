'use client';

import { FormEvent, useState } from 'react';
import { AlertCircle, Brain, Loader2, Send, Sparkles } from 'lucide-react';
import { ApiChatMessage, ApiError, sendChatMessage } from '@/lib/api';

interface ChatWidgetProps {
  year?: number;
  roundNum?: string;
  driver1?: string;
  driver2?: string;
  eventLabel?: string;
}

interface DisplayMessage extends ApiChatMessage {
  mode?: string;
  sourcesUsed?: string[];
}

const SUGGESTIONS = [
  'Summarize the podium battle and key race strategy.',
  'Compare the two selected drivers on pace and grid delta.',
  'Who gained the most positions in this Grand Prix?',
];

export function ChatWidget({
  year,
  roundNum,
  driver1,
  driver2,
  eventLabel,
}: ChatWidgetProps) {
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setError(null);
    const nextHistory: ApiChatMessage[] = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setInput('');
    setLoading(true);

    try {
      const response = await sendChatMessage({
        message: trimmed,
        history: nextHistory,
        context: {
          year,
          round_num: roundNum,
          driver1: driver1 || undefined,
          driver2: driver2 || undefined,
        },
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: response.reply,
          mode: response.mode,
          sourcesUsed: response.sources_used,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to reach AI Race Strategist.'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void submitPrompt(input);
  }

  return (
    <section
      aria-labelledby="ai-strategist-heading"
      className="bg-surface border border-primary rounded-lg p-5 flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
          <h2
            id="ai-strategist-heading"
            className="font-headline text-headline-sm text-text-primary"
          >
            AI Race Strategist
          </h2>
        </div>
        <span className="font-mono text-mono-sm text-text-secondary">
          {eventLabel || (year && roundNum ? `${year} R${roundNum}` : '1950–2026')}
        </span>
      </div>

      {/* Quick Prompts */}
      {messages.length === 0 ? (
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => void submitPrompt(prompt)}
              className="px-3 py-1.5 rounded-full bg-surface-elevated border border-border-subtle hover:border-primary font-label text-label-sm text-text-secondary hover:text-text-primary transition-colors duration-state-change text-left"
            >
              {prompt}
            </button>
          ))}
        </div>
      ) : null}

      {/* Transcript */}
      <div className="flex flex-col gap-3 max-h-72 overflow-y-auto pr-1">
        {messages.map((msg, idx) => (
          <div
            key={`${msg.role}-${idx}`}
            className={
              msg.role === 'user'
                ? 'self-end max-w-[90%] bg-surface-elevated border border-border-subtle rounded-lg px-3.5 py-2.5'
                : 'self-start max-w-[95%] bg-background border border-border-subtle rounded-lg px-3.5 py-2.5 flex flex-col gap-1.5'
            }
          >
            <p className="font-body text-body-sm text-text-primary whitespace-pre-wrap">
              {msg.content}
            </p>
            {msg.role === 'assistant' ? (
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border-subtle/70">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-text-muted uppercase">
                  <Sparkles className="w-3 h-3 text-primary" aria-hidden="true" />
                  {msg.mode === 'gemini' ? 'Gemini Live' : 'Offline Fallback'}
                </span>
                {msg.sourcesUsed && msg.sourcesUsed.length > 0 ? (
                  <span className="font-mono text-[10px] text-text-secondary">
                    Tools: {msg.sourcesUsed.join(', ')}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        ))}

        {loading ? (
          <div className="self-start inline-flex items-center gap-2 bg-background border border-border-subtle rounded-lg px-3.5 py-2.5 font-mono text-mono-sm text-text-secondary">
            <Loader2 className="w-4 h-4 animate-spin text-primary" aria-hidden="true" />
            Analyzing race telemetry &amp; standings...
          </div>
        ) : null}
      </div>

      {error ? (
        <div className="bg-background border border-status-negative/40 rounded-lg px-3 py-2 flex items-start gap-2">
          <AlertCircle
            className="w-4 h-4 text-status-negative shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="font-body text-body-sm text-text-secondary">{error}</p>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about strategy, lap deltas, standings, or history (1950–2026)..."
          aria-label="Ask AI Race Strategist"
          className="flex-1 bg-surface-elevated border border-border-subtle rounded px-3 py-2 font-body text-body-sm text-text-primary placeholder:text-text-muted focus:border-primary focus:ring-0"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-sm hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity duration-state-change shrink-0"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          <span>Ask</span>
        </button>
      </form>
    </section>
  );
}
