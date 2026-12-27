import { useState, type FormEvent } from 'react';
import { Badge, Button, Card, StatusBanner } from '@arctic-ai-ry/ui';
import { generateText, resolveLlmConfig, type LlmResult } from './lib/llm';

/**
 * Starter UI demonstrating Tailwind CSS v4, `@arctic-ai-ry/tokens`,
 * `@arctic-ai-ry/ui`, and deterministic mock-mode LLM execution.
 */
export function App() {
  const config = resolveLlmConfig({ mode: 'mock' });
  const [prompt, setPrompt] = useState('Summarize how a volunteer AI pilot starts with SPEC.md.');
  const [result, setResult] = useState<LlmResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const response = await generateText(prompt, { mode: 'mock' });
      setResult(response);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Unexpected error while generating output.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="mx-auto flex max-w-[760px] flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="arcai-title m-0 text-[clamp(1.75rem,3.2vw,2.5rem)]">
              Arctic AI Starter App
            </h1>
            <p className="mt-1 mb-0 text-sm text-text-muted">
              Template powered by <code>@arctic-ai-ry/tokens</code>, <code>@arctic-ai-ry/ui</code>,
              and Tailwind CSS
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="info">tier: sandbox</Badge>
            <Badge tone="success">mode: {config.mode}</Badge>
          </div>
        </div>
        <div className="arcai-gradient-line" aria-hidden="true" />
      </header>

      <StatusBanner tone="info" title="Synthetic Data & Zero-Cost Mock Mode">
        Use synthetic or anonymized prompts only. No API key is needed locally or in PR CI; live
        OpenAI-compatible calls belong on a server endpoint using <code>LLM_BASE_URL</code>,{' '}
        <code>LLM_MODEL</code>, and <code>LLM_API_KEY</code>.
      </StatusBanner>

      <Card
        title="Model Contract Playground"
        subtitle="Verify prompt input, deterministic output, and error states."
        headerAside={<Badge tone="neutral">{config.model}</Badge>}
      >
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <label className="text-sm font-semibold" htmlFor="prompt-input">
            Synthetic prompt
          </label>
          <textarea
            id="prompt-input"
            className="min-h-24 w-full resize-y rounded-none border border-border bg-surface-muted p-3 font-sans text-base text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Enter a synthetic test prompt..."
          />
          <div className="flex items-center gap-2">
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Running…' : 'Run mock prompt'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setPrompt('');
                setResult(null);
                setError(null);
              }}
            >
              Clear
            </Button>
          </div>
        </form>
      </Card>

      {error && (
        <StatusBanner tone="danger" title="Validation error">
          {error}
        </StatusBanner>
      )}

      {result && (
        <Card
          title="Output"
          subtitle={`Returned in ${result.mode} mode by ${result.model}`}
          headerAside={<Badge tone="success">ok</Badge>}
        >
          <pre
            className="m-0 rounded-none border border-border bg-surface-muted p-4 font-mono text-sm whitespace-pre-wrap break-words"
            data-testid="llm-output"
          >
            {result.text}
          </pre>
        </Card>
      )}
    </main>
  );
}
