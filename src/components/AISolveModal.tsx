import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Brain,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  FlaskConical,
  Info,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AIDepth,
  AIEngineId,
  AIOutputType,
  Colab,
} from '../types/colab';
import {
  AI_DEPTH_OPTIONS,
  AI_ENGINE_LIST,
  AI_ENGINES,
  AI_OUTPUT_TYPES,
  fetchAvailableAIEngines,
  getDefaultAIEngine,
  type AIEngineAvailability,
} from '../lib/aiSolve';

interface AISolveModalProps {
  isOpen: boolean;
  colab: Colab;
  isGenerating: boolean;
  error: string | null;
  onClose: () => void;
  onClearError: () => void;
  onGenerate: (params: {
    engine: AIEngineId;
    outputType: AIOutputType;
    depth: AIDepth;
    extraContext: string;
  }) => Promise<void>;
}

function EngineLogo({ engineId }: { engineId: AIEngineId }) {
  if (engineId === 'gemini') {
    return (
      <div className="w-9 h-9 rounded-lg bg-[#4285F4]/12 border border-[#4285F4]/30 flex items-center justify-center shrink-0">
        <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M12 2L14.6 9.4L22 12L14.6 14.6L12 22L9.4 14.6L2 12L9.4 9.4L12 2Z"
          />
        </svg>
      </div>
    );
  }
  if (engineId === 'claude') {
    return (
      <div className="w-9 h-9 rounded-lg bg-[#D97706]/12 border border-[#D97706]/30 flex items-center justify-center shrink-0">
        <span
          className="w-5 h-5 rounded-full bg-[#D97706] text-white text-xs font-bold flex items-center justify-center"
          aria-hidden="true"
        >
          C
        </span>
      </div>
    );
  }
  return (
    <div className="w-9 h-9 rounded-lg bg-[#10A37F]/12 border border-[#10A37F]/30 flex items-center justify-center shrink-0">
      <span
        className="w-5 h-5 rounded-full bg-slate-900 dark:bg-emerald-500 text-white text-[11px] font-bold flex items-center justify-center"
        aria-hidden="true"
      >
        G
      </span>
    </div>
  );
}

function OutputTypeIcon({ type }: { type: AIOutputType }) {
  switch (type) {
    case 'hypothesis':
      return <Brain className="w-3.5 h-3.5" />;
    case 'full_solution':
      return <FileText className="w-3.5 h-3.5" />;
    case 'checklist':
      return <ClipboardCheck className="w-3.5 h-3.5" />;
    case 'protocol':
      return <FlaskConical className="w-3.5 h-3.5" />;
  }
}

export function AISolveModal({
  isOpen,
  colab,
  isGenerating,
  error,
  onClose,
  onClearError,
  onGenerate,
}: AISolveModalProps) {
  const [selectedEngine, setSelectedEngine] = useState<AIEngineId>(() =>
    getDefaultAIEngine()
  );
  const [outputType, setOutputType] = useState<AIOutputType>('hypothesis');
  const [depth, setDepth] = useState<AIDepth>('standard');
  const [extraContext, setExtraContext] = useState('');
  const [showSessionNote, setShowSessionNote] = useState(false);
  const [availability, setAvailability] = useState<AIEngineAvailability>({
    gemini: true,
    claude: false,
    gpt4o: false,
  });

  useEffect(() => {
    if (!isOpen) return;
    setSelectedEngine(getDefaultAIEngine());
    const snippet = colab.description.slice(0, 200).trim();
    setExtraContext(
      `${colab.title} (${colab.domain})${snippet ? ` — ${snippet}` : ''}`
    );
    void fetchAvailableAIEngines().then(setAvailability);
  }, [isOpen, colab.id, colab.title, colab.domain, colab.description]);

  if (!isOpen) return null;

  const activeEngine = AI_ENGINES[selectedEngine];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    onClearError();
    await onGenerate({
      engine: selectedEngine,
      outputType,
      depth,
      extraContext,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-solve-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-fade-in my-auto">
        {/* Header */}
        <div className="bg-[#0F172A] px-6 py-5 flex items-start justify-between gap-4 border-b border-slate-800">
          <div className="space-y-1">
            <h2
              id="ai-solve-modal-title"
              className="font-display text-lg font-bold text-white flex items-center gap-2"
            >
              <Sparkles className="w-5 h-5 text-[#06B6D4]" />
              <span>Solve this Colab with AI</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Choose your AI engine. Each brings unique reasoning to biomedical
              and clinical engineering problems.
            </p>
          </div>
          <button
            type="button"
            disabled={isGenerating}
            onClick={onClose}
            aria-label="Close AI Solve dialog"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-5 sm:p-6 space-y-5">
          {/* 3 Engine Cards */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Select AI Engine
            </p>
            <div
              role="radiogroup"
              aria-label="AI Engine"
              className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              {AI_ENGINE_LIST.map((engine) => {
                const selected = selectedEngine === engine.id;
                const serverReady = availability[engine.id];
                return (
                  <button
                    key={engine.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setSelectedEngine(engine.id);
                      onClearError();
                    }}
                    style={{
                      borderColor: selected ? engine.color : undefined,
                      boxShadow: selected
                        ? `0 0 0 1px ${engine.color}, 0 8px 20px -12px ${engine.color}`
                        : undefined,
                    }}
                    className={`rounded-xl border p-3.5 text-left transition-all flex flex-col justify-between gap-2.5 cursor-pointer ${
                      selected
                        ? 'bg-slate-50 dark:bg-slate-900/90'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-[#111827]'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <EngineLogo engineId={engine.id} />
                        {selected && (
                          <CheckCircle2
                            className="w-4 h-4 shrink-0"
                            style={{ color: engine.color }}
                          />
                        )}
                      </div>

                      <div>
                        <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                          {engine.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {engine.modelLabel}
                        </p>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                        {engine.tagline}
                      </p>
                    </div>

                    <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {engine.strengths.join(' · ')}
                      </p>
                      {engine.badge ? (
                        <span className="inline-block text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                          {engine.badge}
                        </span>
                      ) : (
                        <span
                          className={`inline-block text-[11px] font-medium ${
                            serverReady
                              ? 'text-[#0891B2] dark:text-[#06B6D4]'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {serverReady
                            ? 'Ready on server'
                            : 'Requires server secret'}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Output Type Selector */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Output Format
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {AI_OUTPUT_TYPES.map((item) => {
                const active = outputType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setOutputType(item.id)}
                    className={`px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'border-[#06B6D4] bg-[#06B6D4]/12 text-[#0891B2] dark:text-[#06B6D4]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <OutputTypeIcon type={item.id} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {AI_OUTPUT_TYPES.find((o) => o.id === outputType)?.description}
            </p>
          </div>

          {/* Depth Selector */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Analysis Depth
            </p>
            <div className="grid grid-cols-3 gap-2">
              {AI_DEPTH_OPTIONS.map((opt) => {
                const active = depth === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDepth(opt.id)}
                    className={`h-9 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-slate-900 dark:border-white bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt.label} · {opt.eta}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Context Box */}
          <div className="space-y-1.5">
            <label
              htmlFor="ai-solve-context"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Add context for the AI (optional)
            </label>
            <textarea
              id="ai-solve-context"
              rows={2}
              value={extraContext}
              onChange={(e) => setExtraContext(e.target.value)}
              placeholder="Hospital setting, analyzer model, or constraints..."
              className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#06B6D4]"
            />
          </div>

          {/* Server Session Note (collapsible) */}
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <button
              type="button"
              onClick={() => setShowSessionNote((s) => !s)}
              className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <Info className="w-3.5 h-3.5" />
              <span>
                AI requests run securely through SunMedX server proxy using
                configured workspace credentials.
              </span>
            </button>
            {showSessionNote && (
              <p className="mt-1.5 pl-5 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Gemini 4 Hydrogen is connected via the server environment.
                Optional Claude Sonnet or GPT-4o engines activate automatically
                when their provider secrets are set in Cloudflare Worker
                Secrets.
              </p>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/30 p-3 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <p className="leading-relaxed">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className="space-y-2 pt-1">
            <button
              type="submit"
              disabled={isGenerating}
              style={{ backgroundColor: activeEngine.color }}
              className="w-full h-11 px-5 rounded-lg text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {isGenerating
                  ? `${activeEngine.name} is analyzing your Colab...`
                  : `Generate with ${activeEngine.name}`}
              </span>
            </button>
            <button
              type="button"
              disabled={isGenerating}
              onClick={onClose}
              className="w-full h-9 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
