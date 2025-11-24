'use client';

import { FormEvent, useCallback, useMemo, useState } from "react";

type ScrapeInstruction = {
  id: string;
  label: string;
  selector: string;
  attribute: string;
};

type ScrapeResult = {
  metadata: {
    url: string;
    fetchedAt: string;
    durationMs: number;
    contentLength: number | null;
  };
  results: Array<{
    label: string;
    selector: string;
    attribute: string;
    values: string[];
  }>;
  logs: string[];
};

const attributePresets = [
  { value: "text", label: "Text content" },
  { value: "html", label: "Inner HTML" },
  { value: "href", label: "href attribute" },
  { value: "src", label: "src attribute" },
];

const createInstruction = (partial?: Partial<ScrapeInstruction>): ScrapeInstruction => ({
  id: Math.random().toString(36).slice(2),
  label: partial?.label ?? "",
  selector: partial?.selector ?? "",
  attribute: partial?.attribute ?? "text",
});

export default function Home() {
  const [targetUrl, setTargetUrl] = useState<string>("https://example.com");
  const [instructions, setInstructions] = useState<ScrapeInstruction[]>(() => [
    createInstruction({ label: "Page title", selector: "h1", attribute: "text" }),
    createInstruction({ label: "Primary links", selector: "a", attribute: "href" }),
  ]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScrapeResult | null>(null);

  const canSubmit = useMemo(() => {
    if (!targetUrl.trim()) return false;
    return instructions.some((item) => item.selector.trim().length > 0);
  }, [targetUrl, instructions]);

  const handleInstructionChange = useCallback(
    <K extends keyof Omit<ScrapeInstruction, "id">>(id: string, key: K, value: ScrapeInstruction[K]) => {
      setInstructions((prev) =>
        prev.map((item) => (item.id === id ? { ...item, [key]: value } : item)),
      );
    },
    [],
  );

  const handleRemoveInstruction = useCallback((id: string) => {
    setInstructions((prev) => (prev.length <= 1 ? prev : prev.filter((item) => item.id !== id)));
  }, []);

  const handleAddInstruction = useCallback(() => {
    setInstructions((prev) => [...prev, createInstruction()]);
  }, []);

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!canSubmit || loading) return;

      setLoading(true);
      setError(null);
      setResult(null);

      try {
        const payload = {
          url: targetUrl.trim(),
          instructions: instructions
            .filter((item) => item.selector.trim().length > 0)
            .map((item) => ({
              label: item.label.trim() || item.selector,
              selector: item.selector.trim(),
              attribute: item.attribute.trim() || "text",
            })),
        };

        const response = await fetch("/api/scrape", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error ?? "Unexpected error while scraping.");
        }

        setResult(data.payload as ScrapeResult);
      } catch (requestError) {
        const message =
          requestError instanceof Error
            ? requestError.message
            : "Failed to execute scraping task.";
        setError(message);
      } finally {
        setLoading(false);
      }
    },
    [canSubmit, instructions, loading, targetUrl],
  );

  return (
    <div className="min-h-screen bg-slate-950 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 pb-16 pt-10 text-slate-100">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-6">
        <header>
          <div className="inline-flex items-center rounded-full border border-slate-700/60 bg-slate-800/60 px-3 py-1 text-xs uppercase tracking-wide text-slate-300">
            Agent workspace
          </div>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Web Scraping Agent
          </h1>
          <p className="mt-3 max-w-2xl text-base text-slate-300">
            Configure scraping instructions, fire the agent, and get structured data from any
            publicly accessible page. You stay in the loop with an activity log and structured
            output ready for export.
          </p>
        </header>

        <main className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
          <section className="flex flex-col gap-6 rounded-3xl border border-slate-800 bg-slate-900/40 p-6 shadow-2xl shadow-black/40 backdrop-blur">
            <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-slate-200" htmlFor="target-url">
                  Target URL
                </label>
                <input
                  id="target-url"
                  name="target-url"
                  type="url"
                  required
                  placeholder="https://example.com/articles"
                  value={targetUrl}
                  onChange={(event) => setTargetUrl(event.target.value)}
                  className="w-full rounded-xl border border-slate-700/60 bg-slate-950 px-4 py-3 text-base text-slate-100 outline-none transition hover:border-slate-500 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/25"
                />
                <p className="text-xs text-slate-500">
                  Your agent will fetch the page using a desktop-like user agent. Ensure the URL is
                  publicly reachable.
                </p>
              </div>

              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
                    Extraction Blueprint
                  </h2>
                  <button
                    type="button"
                    onClick={handleAddInstruction}
                    className="rounded-full border border-slate-700/60 px-3 py-1 text-xs font-medium text-emerald-300 transition hover:border-emerald-400 hover:text-emerald-200"
                  >
                    + Step
                  </button>
                </div>

                <div className="flex flex-col gap-4">
                  {instructions.map((instruction, index) => (
                    <div
                      key={instruction.id}
                      className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4 transition hover:border-slate-600/80"
                    >
                      <div className="flex justify-between gap-3">
                        <div className="flex flex-1 flex-col gap-1">
                          <label className="text-xs uppercase tracking-wide text-slate-400">
                            Label
                          </label>
                          <input
                            value={instruction.label}
                            placeholder={`Item ${index + 1}`}
                            onChange={(event) =>
                              handleInstructionChange(instruction.id, "label", event.target.value)
                            }
                            className="w-full rounded-lg border border-slate-700/60 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none transition hover:border-slate-500 focus:border-emerald-400"
                          />
                        </div>
                        <div className="flex flex-col justify-end">
                          <button
                            type="button"
                            onClick={() => handleRemoveInstruction(instruction.id)}
                            disabled={instructions.length <= 1}
                            className="text-xs font-medium text-slate-500 transition hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Remove
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.5fr)]">
                        <div className="flex flex-col gap-1">
                          <label className="text-xs uppercase tracking-wide text-slate-400">
                            CSS Selector
                          </label>
                          <input
                            value={instruction.selector}
                            placeholder=".article-card h2"
                            onChange={(event) =>
                              handleInstructionChange(instruction.id, "selector", event.target.value)
                            }
                            className="w-full rounded-lg border border-slate-700/60 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none transition hover:border-slate-500 focus:border-emerald-400"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-xs uppercase tracking-wide text-slate-400">
                            Attribute
                          </label>
                          {(() => {
                            const presetMatch = attributePresets.some(
                              (option) => option.value === instruction.attribute,
                            );
                            const selectValue = presetMatch ? instruction.attribute : "custom";
                            return (
                              <>
                                <select
                                  value={selectValue}
                                  onChange={(event) => {
                                    const nextValue = event.target.value;
                                    if (nextValue === "custom") {
                                      const current =
                                        instruction.attribute.startsWith("attribute:") &&
                                        instruction.attribute.length > "attribute:".length
                                          ? instruction.attribute
                                          : "attribute:data-field";
                                      handleInstructionChange(instruction.id, "attribute", current);
                                    } else {
                                      handleInstructionChange(instruction.id, "attribute", nextValue);
                                    }
                                  }}
                                  className="w-full appearance-none rounded-lg border border-slate-700/60 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none transition hover:border-slate-500 focus:border-emerald-400"
                                >
                                  {attributePresets.map((option) => (
                                    <option key={option.value} value={option.value}>
                                      {option.label}
                                    </option>
                                  ))}
                                  <option value="custom">Custom attribute…</option>
                                </select>
                                {selectValue === "custom" && (
                                  <input
                                    className="mt-2 rounded-lg border border-slate-700/60 bg-slate-900 px-3 py-2 text-sm text-emerald-100 outline-none transition hover:border-slate-500 focus:border-emerald-400"
                                    placeholder="data-custom"
                                    value={
                                      instruction.attribute.startsWith("attribute:")
                                        ? instruction.attribute.replace("attribute:", "")
                                        : instruction.attribute
                                    }
                                    onChange={(event) =>
                                      handleInstructionChange(
                                        instruction.id,
                                        "attribute",
                                        `attribute:${event.target.value.replace(/\s+/g, "")}`,
                                      )
                                    }
                                  />
                                )}
                              </>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={!canSubmit || loading}
                className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-6 py-3 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="h-2 w-2 animate-ping rounded-full bg-emerald-950/80" />
                    Scraping…
                  </>
                ) : (
                  <>Run Agent</>
                )}
              </button>

              {error && (
                <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                  {error}
                </div>
              )}
            </form>
          </section>

          <aside className="flex flex-col gap-6">
            <div className="rounded-3xl border border-slate-800 bg-slate-900/40 p-6 shadow-lg shadow-black/30">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
                Agent Activity
              </h2>
              <div className="mt-4 space-y-3 text-sm text-slate-300">
                {loading && (
                  <p className="flex items-center gap-2 text-emerald-200">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-300" />
                    Crawling target…
                  </p>
                )}
                {!loading && !result && !error && (
                  <p className="text-slate-500">Awaiting your instructions.</p>
                )}
                {result?.logs.map((logLine, index) => (
                  <p key={index} className="flex items-start gap-2">
                    <span className="mt-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    <span>{logLine}</span>
                  </p>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-slate-900/40 p-6 shadow-lg shadow-black/30">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
                Scrape Results
              </h2>
              {!result && (
                <p className="mt-4 text-sm text-slate-500">
                  Execute the agent to populate structured output. Each extraction step returns all
                  matches for your selector.
                </p>
              )}

              {result && (
                <div className="mt-4 space-y-6">
                  <div className="space-y-1 text-xs text-slate-400">
                    <p>
                      <span className="font-semibold text-slate-300">Fetched:</span>{" "}
                      {new Date(result.metadata.fetchedAt).toLocaleString()}
                    </p>
                    <p>
                      <span className="font-semibold text-slate-300">Duration:</span>{" "}
                      {result.metadata.durationMs.toLocaleString()} ms
                    </p>
                    <p>
                      <span className="font-semibold text-slate-300">Bytes received:</span>{" "}
                      {result.metadata.contentLength
                        ? result.metadata.contentLength.toLocaleString()
                        : "unknown"}
                    </p>
                  </div>

                  <div className="space-y-5">
                    {result.results.map((item) => (
                      <div key={`${item.label}-${item.selector}`} className="space-y-2">
                        <div>
                          <p className="text-sm font-semibold text-white">{item.label}</p>
                          <p className="text-xs text-slate-400">
                            {item.selector} · {item.attribute}
                          </p>
                        </div>
                        {item.values.length === 0 ? (
                          <p className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-3 text-xs text-slate-500">
                            No matches found.
                          </p>
                        ) : (
                          <ul className="space-y-2">
                            {item.values.map((value, idx) => (
                              <li
                                key={idx}
                                className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-3 text-xs text-emerald-100"
                              >
                                {value}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </main>

        <footer className="rounded-3xl border border-slate-800/60 bg-slate-900/30 p-6 text-xs text-slate-400 shadow-inner shadow-black/50">
          <p className="font-mono">
            Tip: You can target nested content with selectors like `.card:nth-child(1) h2`. For
            link harvesting, set attribute to <code className="rounded bg-slate-800 px-1 py-0.5">href</code>.
          </p>
        </footer>
      </div>
    </div>
  );
}
