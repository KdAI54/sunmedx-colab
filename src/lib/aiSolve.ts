import type {
  AIDepth,
  AIEngineId,
  AIOutputType,
  Colab,
} from '../types/colab';

export interface AIModelOption {
  id: string;
  label: string;
  speedTag: string;
  description: string;
}

export interface AIEngineDefinition {
  id: AIEngineId;
  name: string;
  modelLabel: string;
  defaultModelId: string;
  models: AIModelOption[];
  provider: string;
  tagline: string;
  strengths: string[];
  color: string;
  badge?: string;
}

export const AI_ENGINES: Record<AIEngineId, AIEngineDefinition> = {
  gemini: {
    id: 'gemini',
    name: 'Gemini',
    modelLabel: 'Gemini 4 Hydrogen',
    defaultModelId: 'gemini-4-hydrogen',
    models: [
      {
        id: 'gemini-4-hydrogen',
        label: 'Gemini 4 Hydrogen',
        speedTag: 'Balanced Reasoning',
        description: 'Strong biomedical synthesis & structured clinical engineering analysis.',
      },
      {
        id: 'gemini-3.1-flash-lite',
        label: 'Gemini 3.1 Flash Lite',
        speedTag: 'High Availability · Fast',
        description: 'Lightweight & fast — best option during peak demand spikes.',
      },
    ],
    provider: 'Google DeepMind',
    tagline: 'Fast. Multimodal reasoning. Google DeepMind.',
    strengths: ['Speed', 'Clinical Context', 'Reasoning'],
    color: '#4285F4',
  },
  claude: {
    id: 'claude',
    name: 'Claude Sonnet',
    modelLabel: 'Claude Sonnet 4.6',
    defaultModelId: 'claude-sonnet-4-6',
    models: [
      {
        id: 'claude-sonnet-4-6',
        label: 'Claude Sonnet 4.6',
        speedTag: 'Clinical Depth',
        description: 'Deep step-by-step clinical engineering and safety reasoning.',
      },
      {
        id: 'claude-haiku-4-5',
        label: 'Claude Haiku 4.5',
        speedTag: 'Fast Draft',
        description: 'Rapid concise checklists and initial problem triage.',
      },
    ],
    provider: 'Anthropic',
    tagline: 'Deep reasoning. Nuanced. Anthropic.',
    strengths: ['Reasoning', 'Safety', 'Clinical Depth'],
    color: '#D97706',
    badge: 'Recommended for Clinical',
  },
  gpt4o: {
    id: 'gpt4o',
    name: 'GPT-4o',
    modelLabel: 'GPT-4o',
    defaultModelId: 'gpt-4o',
    models: [
      {
        id: 'gpt-4o',
        label: 'GPT-4o',
        speedTag: 'Versatile',
        description: 'Well-rounded protocol drafting, telemetry code, and SOPs.',
      },
      {
        id: 'gpt-4o-mini',
        label: 'GPT-4o mini',
        speedTag: 'Fast · Lightweight',
        description: 'Low-latency checklists and quick hypothesis brainstorming.',
      },
    ],
    provider: 'OpenAI',
    tagline: 'Versatile. Structured. OpenAI.',
    strengths: ['Versatility', 'Code', 'Protocols'],
    color: '#10A37F',
  },
};

export const AI_ENGINE_LIST: AIEngineDefinition[] = [
  AI_ENGINES.gemini,
  AI_ENGINES.claude,
  AI_ENGINES.gpt4o,
];

export function getModelOption(
  engineId: AIEngineId,
  modelId?: string
): AIModelOption {
  const engine = AI_ENGINES[engineId];
  return (
    engine.models.find((m) => m.id === modelId) ??
    engine.models.find((m) => m.id === engine.defaultModelId) ??
    engine.models[0]
  );
}

export const AI_OUTPUT_TYPES: Array<{
  id: AIOutputType;
  label: string;
  description: string;
}> = [
  {
    id: 'hypothesis',
    label: 'Hypothesis',
    description: '3 expert hypotheses with reasoning',
  },
  {
    id: 'full_solution',
    label: 'Full Solution',
    description: 'Structured deliverable-ready document',
  },
  {
    id: 'checklist',
    label: 'Checklist',
    description: 'Step-by-step actionable checklist',
  },
  {
    id: 'protocol',
    label: 'Protocol',
    description: 'Clinical & engineering SOP format',
  },
];

export const AI_DEPTH_OPTIONS: Array<{
  id: AIDepth;
  label: string;
  eta: string;
}> = [
  { id: 'quick', label: 'Quick', eta: '30sec' },
  { id: 'standard', label: 'Standard', eta: '1min' },
  { id: 'deep', label: 'Deep', eta: '3min' },
];

export const BIOMEDICAL_SYSTEM_PROMPT = `You are an expert biomedical engineer and clinical engineering consultant with 20+ years of experience across:
- ICU and critical care equipment (ventilators, monitors, infusion pumps, dialysis systems)
- Biomedical equipment preventive maintenance (NABH, JCI standards)
- Device calibration, electrical safety testing (IEC 62353, IEC 60601)
- Clinical workflow optimization in Indian hospital settings
- Medical device regulatory compliance (CDSCO, ISO 13485, ISO 80601)
- Hospital engineering and facilities management

When analyzing a Colab (problem statement), you:
1. Think like a senior biomedical engineer at a tertiary care hospital
2. Reference real standards (NABH, IEC, ISO, CDSCO) where relevant
3. Suggest practical, implementable solutions for Indian and global healthcare settings
4. Consider operational reliability, technician workflow, and patient safety constraints
5. Use precise clinical and engineering terminology

Always structure your response clearly with markdown headings (## and ###).
Be specific, practical, and evidence-based.`;

export function buildAIPrompt(
  colab: Colab,
  outputType: AIOutputType,
  depth: AIDepth,
  extraContext?: string
): string {
  const baseContext = `
COLAB DETAILS:
Title: ${colab.title}
Domain: ${colab.domain}
Problem Statement: ${colab.description}
Deliverable Criteria: ${colab.deliverableCriteria || 'Not specified'}
Tags: ${colab.tags?.join(', ') || 'Not specified'}
${extraContext?.trim() ? `Additional Context from User:\n${extraContext.trim()}` : ''}
`.trim();

  const depthInstruction: Record<AIDepth, string> = {
    quick: 'Provide a concise, high-signal response in 300-400 words.',
    standard: 'Provide a thorough response in 600-800 words.',
    deep: 'Provide a comprehensive, detailed response in 1200-1500 words with clear subsections.',
  };

  const outputInstructions: Record<AIOutputType, string> = {
    hypothesis: `
Generate exactly 3 distinct expert hypotheses for solving this problem.

For each hypothesis:
## Hypothesis [N]: [Title]
**Core Idea:** One sentence summary
**Reasoning:** Why this approach would work clinically/technically
**Implementation:** Key steps to execute this hypothesis
**Expected Outcome:** What success looks like
**Limitations:** What could challenge this approach
**Confidence:** High / Medium / Speculative

End with:
## AI Recommendation
Which hypothesis you would pursue first and why.
`,
    full_solution: `
Provide a complete solution document ready for review as a deliverable draft.

Structure:
## Executive Summary
## Problem Analysis
## Proposed Solution
## Implementation Plan (Step by Step)
## Required Resources & Equipment
## Risk Assessment
## Quality Checklist
## References & Standards
## Conclusion
`,
    checklist: `
Create a practical, actionable checklist that directly solves this problem.

Format:
## ${colab.title} — Solution Checklist

### Phase 1: Assessment
- [ ] Item
- [ ] Item

### Phase 2: Implementation
- [ ] Item with detail

### Phase 3: Verification
- [ ] Item

### Phase 4: Documentation
- [ ] Item

Include NABH/IEC/ISO regulatory checkpoints where relevant.
Mark critical safety items with ⚠️.
`,
    protocol: `
Write a formal clinical/engineering protocol document.

Format:
## Protocol: ${colab.title}
**Version:** 1.0 · **Domain:** ${colab.domain}
**Prepared by:** SunMedX Colab AI Assistant

### 1. Purpose & Scope
### 2. Applicable Standards
### 3. Required Equipment & Materials
### 4. Prerequisites & Safety
### 5. Step-by-Step Procedure
### 6. Acceptance Criteria
### 7. Documentation Requirements
### 8. References
`,
  };

  return `${baseContext}\n\n${outputInstructions[outputType].trim()}\n\n${depthInstruction[depth]}`;
}

export interface AIEngineAvailability {
  gemini: boolean;
  claude: boolean;
  gpt4o: boolean;
}

export async function fetchAvailableAIEngines(): Promise<AIEngineAvailability> {
  try {
    const res = await fetch('/api/ai-engines', { cache: 'no-store' });
    if (!res.ok) {
      return { gemini: true, claude: false, gpt4o: false };
    }
    const data = (await res.json()) as {
      engines?: Partial<AIEngineAvailability>;
    };
    return {
      gemini: Boolean(data.engines?.gemini),
      claude: Boolean(data.engines?.claude),
      gpt4o: Boolean(data.engines?.gpt4o),
    };
  } catch {
    return { gemini: true, claude: false, gpt4o: false };
  }
}

export function formatCleanAIError(rawMessage: string): string {
  const trimmed = rawMessage.trim();
  if (!trimmed) {
    return 'AI generation could not be completed. Please try again.';
  }

  // Extract readable message if an upstream SDK returned serialized JSON
  if (trimmed.startsWith('{') || trimmed.includes('"error"')) {
    try {
      const jsonStart = trimmed.indexOf('{');
      const parsed = JSON.parse(trimmed.slice(jsonStart)) as {
        error?: { code?: number; message?: string; status?: string };
        message?: string;
      };
      const code = parsed.error?.code;
      const status = parsed.error?.status;
      const msg = parsed.error?.message || parsed.message;
      if (code === 503 || status === 'UNAVAILABLE') {
        return 'The selected AI model is currently experiencing high demand (503). Switch to Gemini 3.1 Flash Lite or try again in a few moments.';
      }
      if (code === 429 || status === 'RESOURCE_EXHAUSTED') {
        return 'AI rate limit or quota reached (429). Switch to Gemini 3.1 Flash Lite or wait a moment before retrying.';
      }
      if (msg) return msg;
    } catch {
      // fall through to text checks
    }
  }

  if (
    trimmed.includes('503') ||
    trimmed.includes('UNAVAILABLE') ||
    trimmed.toLowerCase().includes('high demand')
  ) {
    return 'The selected AI model is temporarily overloaded (503). Try selecting Gemini 3.1 Flash Lite below or retry shortly.';
  }

  return trimmed;
}

export async function solveColabWithAIRequest(params: {
  colab: Colab;
  engine: AIEngineId;
  model?: string;
  autoFallback?: boolean;
  outputType: AIOutputType;
  depth: AIDepth;
  extraContext?: string;
}): Promise<{
  content: string;
  model: string;
  modelLabel: string;
  fallbackFrom?: string;
}> {
  const prompt = buildAIPrompt(
    params.colab,
    params.outputType,
    params.depth,
    params.extraContext
  );

  const selectedModel =
    params.model || AI_ENGINES[params.engine].defaultModelId;

  const response = await fetch('/api/ai-solve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      engine: params.engine,
      model: selectedModel,
      autoFallback: params.autoFallback ?? true,
      systemPrompt: BIOMEDICAL_SYSTEM_PROMPT,
      prompt,
      depth: params.depth,
    }),
  });

  const data = (await response.json()) as {
    ok?: boolean;
    content?: string;
    model?: string;
    fallbackFrom?: string;
    error?: string;
  };

  if (!response.ok || !data.ok || !data.content) {
    throw new Error(
      formatCleanAIError(
        data.error || 'AI generation could not be completed. Please try again.'
      )
    );
  }

  const resolvedModelId = data.model || selectedModel;
  const resolvedLabel = getModelOption(params.engine, resolvedModelId).label;

  return {
    content: data.content,
    model: resolvedModelId,
    modelLabel: resolvedLabel,
    fallbackFrom: data.fallbackFrom,
  };
}

const DEFAULT_ENGINE_KEY = 'sunmedx_default_ai_engine';
const DEFAULT_MODEL_KEY_PREFIX = 'sunmedx_default_ai_model_';

export function getDefaultAIEngine(): AIEngineId {
  if (typeof window === 'undefined') return 'gemini';
  try {
    const saved = window.localStorage.getItem(DEFAULT_ENGINE_KEY);
    if (saved === 'gemini' || saved === 'claude' || saved === 'gpt4o') {
      return saved;
    }
  } catch {
    // ignore storage failures
  }
  return 'gemini';
}

export function setDefaultAIEngine(engine: AIEngineId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEFAULT_ENGINE_KEY, engine);
  } catch {
    // ignore storage failures
  }
}

export function getDefaultAIModel(engine: AIEngineId): string {
  const fallback = AI_ENGINES[engine].defaultModelId;
  if (typeof window === 'undefined') return fallback;
  try {
    const saved = window.localStorage.getItem(
      `${DEFAULT_MODEL_KEY_PREFIX}${engine}`
    );
    if (saved && AI_ENGINES[engine].models.some((m) => m.id === saved)) {
      return saved;
    }
  } catch {
    // ignore storage failures
  }
  return fallback;
}

export function setDefaultAIModel(engine: AIEngineId, modelId: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (AI_ENGINES[engine].models.some((m) => m.id === modelId)) {
      window.localStorage.setItem(
        `${DEFAULT_MODEL_KEY_PREFIX}${engine}`,
        modelId
      );
    }
  } catch {
    // ignore storage failures
  }
}
