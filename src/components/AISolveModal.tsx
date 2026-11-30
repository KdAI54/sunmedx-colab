import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Brain,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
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
  getDefaultAIModel,
  getModelOption,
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
    model: string;
    autoFallback: boolean;
    outputType: AIOutputType;
    depth: AIDepth;
    extraContext: string;
  }) => Promise<void>;
}

function EngineLogo({ engineId }: { engineId: AIEngineId }) {
  if (engineId === 'gemini') {
    return (
      <div className="w-8 h-8 rounded-lg bg-[#4285F4]/12 border border-[#4285F4]/30 flex items-center justify-center shrink-0">
        <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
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
      <div className="w-8 h-8 rounded-lg bg-[#D97706]/12 border border-[#D97706]/30 flex items-center justify-center shrink-0">
        <span
          className="w-4 h-4 rounded-full bg-[#D97706] text-white text-[11px] font-bold flex items-center justify-center"
          aria-hidden="true"
        >
          C
        </span>
      </div>
    );
  }
  return (
    <div className="w-8 h-8 rounded-lg bg-[#10A37F]/12 border border-[#10A37F]/30 flex items-center justify-center shrink-0">
      <span
        className="w-4 h-4 rounded-full bg-slate-900 dark:bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center"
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
  const [selectedModel, setSelectedModel] = useState<string>(() =>
    getDefaultAIModel(getDefaultAIEngine())
  );
  const [autoFallback, setAutoFallback] = useState<boolean>(true);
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
    const preferred = getDefaultAIEngine();
    setSelectedEngine(preferred);
    setSelectedModel(getDefaultAIModel(preferred));

    const snippet = colab.description.slice(0, 200).trim();
    setExtraContext(
      `${colab.title} (${colab.domain})${snippet ? ` — ${snippet}` : ''}`
    );

    let active = true;
    void fetchAvailableAIEngines().then((avail) => {
      if (!active) return;
      setAvailability(avail);
      if (!avail[preferred]) {
        const firstReady = AI_ENGINE_LIST.find((e) => avail[e.id])?.id;
        if (firstReady) {
          setSelectedEngine(firstReady);
          setSelectedModel(getDefaultAIModel(firstReady));
        }
      }
    });
    return () => {
      active = false;
    };
  }, [isOpen, colab.id, colab.title, colab.domain, colab.description]);

  if (!isOpen) return null;

  const activeEngine = AI_ENGINES[selectedEngine];
  const activeModel = getModelOption(selectedEngine, selectedModel);
  const isSelectedEngineAvailable = availability[selectedEngine];
  const firstAvailableEngine = AI_ENGINE_LIST.find((e) => availability[e.id]);
  const isDemandError = Boolean(
    error &&
      (error.includes('503') ||
        error.toLowerCase().includes('demand') ||
        error.toLowerCase().includes('unavailable'))
  );

  const handleEngineSelect = (engineId: AIEngineId) => {
    setSelectedEngine(engineId);
    setSelectedModel(getDefaultAIModel(engineId));
    onClearError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSelectedEngineAvailable) return;
    onClearError();
    await onGenerate({
      engine: selectedEngine,
      model: activeModel.id,
      autoFallback,
      outputType,
      depth,
      extraContext,
    });
  };

  const handleQuickSwitchLite = async () => {
    setSelectedEngine('gemini');
    setSelectedModel('gemini-3.1-flash-lite');
    onClearError();
    await onGenerate({
      engine: 'gemini',
      model: 'gemini-3.1-flash-lite',
      autoFallback: true,
      outputType,
      depth,
      extraContext,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-solve-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[92vh] rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col animate-fade-in">
        {/* Sticky Modal Header */}
        <div className="bg-[#0F172A] px-5 sm:px-6 py-4 flex items-start justify-between gap-4 border-b border-slate-800 shrink-0">
          <div className="space-y-0.5">
            <h2
              id="ai-solve-modal-title"
              className="font-display text-base sm:text-lg font-bold text-white flex items-center gap-2"
            >
              <Sparkles className="w-5 h-5 text-[#06B6D4]" />
              <span>Solve this Colab with AI</span>
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Select an available AI provider and model tailored for biomedical &amp;
              clinical engineering analysis.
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

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1"
        >
          {/* 3 Engine Cards */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                1. AI Provider
              </p>
              <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                {AI_ENGINE_LIST.filter((e) => availability[e.id]).length} of{' '}
                {AI_ENGINE_LIST.length} active on server
              </span>
            </div>
            <div
              role="radiogroup"
              aria-label="AI Engine"
              className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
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
                    onClick={() => handleEngineSelect(engine.id)}
                    style={{
                      borderColor: selected ? engine.color : undefined,
                      boxShadow: selected
                        ? `0 0 0 1px ${engine.color}, 0 8px 20px -12px ${engine.color}`
                        : undefined,
                    }}
                    className={`rounded-xl border p-3 text-left transition-all flex flex-col justify-between gap-2 cursor-pointer ${
                      selected
                        ? 'bg-slate-50 dark:bg-slate-900/90'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-[#111827]'
                    } ${!serverReady && !selected ? 'opacity-70' : ''}`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <EngineLogo engineId={engine.id} />
                        {selected ? (
                          <CheckCircle2
                            className="w-4 h-4 shrink-0"
                            style={{ color: engine.color }}
                          />
                        ) : (
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                              serverReady
                                ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {serverReady ? 'Available' : 'Not set'}
                          </span>
                        )}
                      </div>

                      <div>
                        <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                          {engine.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {engine.provider}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {engine.strengths.join(' · ')}
                      </p>
                      <span
                        className={`inline-block text-[11px] font-semibold ${
                          serverReady
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {serverReady
                          ? 'Available Now ✓'
                          : 'Needs server secret'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Model Selector for the Selected Engine */}
          <div className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-[#0891B2] dark:text-[#06B6D4]" />
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  2. Select Model ({activeEngine.name})
                </p>
              </div>
              {selectedEngine === 'gemini' && (
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoFallback}
                    onChange={(e) => setAutoFallback(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-700 text-[#06B6D4]"
                  />
                  <span>Auto-fallback if busy (503)</span>
                </label>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {activeEngine.models.map((modelOpt) => {
                const active = activeModel.id === modelOpt.id;
                return (
                  <button
                    key={modelOpt.id}
                    type="button"
                    onClick={() => {
                      setSelectedModel(modelOpt.id);
                      onClearError();
                    }}
                    className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#06B6D4] bg-white dark:bg-slate-900 ring-1 ring-[#06B6D4]/40'
                        : 'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {modelOpt.label}
                      </span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#06B6D4]/12 text-[#0891B2] dark:text-[#06B6D4]">
                        {modelOpt.speedTag}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      {modelOpt.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {!isSelectedEngineAvailable && (
              <div className="mt-1 rounded-lg border border-amber-300/70 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
                <span>
                  {activeEngine.name} is not enabled on this server yet (provider
                  API secret not configured).
                </span>
                {firstAvailableEngine && (
                  <button
                    type="button"
                    onClick={() => handleEngineSelect(firstAvailableEngine.id)}
                    className="font-bold text-[#0891B2] dark:text-[#06B6D4] hover:underline cursor-pointer"
                  >
                    Switch to {firstAvailableEngine.name} →
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Output Type Selector */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              3. Output Format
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
              4. Analysis Depth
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
                Gemini 4 Hydrogen and Gemini 3.1 Flash Lite run via the server
                environment. Optional Claude and OpenAI models activate
                automatically when their provider secrets are set in Cloudflare
                Worker Secrets.
              </p>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/30 p-3 space-y-2 text-xs text-rose-800 dark:text-rose-200"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <p className="leading-relaxed">{error}</p>
              </div>
              {isDemandError && availability.gemini && (
                <div className="pl-6">
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => void handleQuickSwitchLite()}
                    className="h-7 px-3 rounded-md bg-[#4285F4] text-white font-semibold text-xs hover:opacity-90 cursor-pointer"
                  >
                    Retry now with Gemini 3.1 Flash Lite
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="space-y-2 pt-1">
            <button
              type="submit"
              disabled={isGenerating || !isSelectedEngineAvailable}
              style={{ backgroundColor: activeEngine.color }}
              className="w-full h-11 px-5 rounded-lg text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-95 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {isGenerating
                  ? `${activeModel.label} is analyzing your Colab...`
                  : isSelectedEngineAvailable
                    ? `Generate with ${activeModel.label}`
                    : `${activeEngine.name} requires server configuration`}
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
