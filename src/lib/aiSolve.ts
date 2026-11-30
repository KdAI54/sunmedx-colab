import type {
  AIDepth,
  AIEngineId,
  AIOutputType,
  Colab,
} from '../types/colab';

export interface AIEngineDefinition {
  id: AIEngineId;
  name: string;
  modelLabel: string;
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
    provider: 'Google DeepMind',
    tagline: 'Fast. Multimodal reasoning. Google DeepMind.',
    strengths: ['Speed', 'Clinical Context', 'Reasoning'],
    color: '#4285F4',
  },
  claude: {
    id: 'claude',
    name: 'Claude Sonnet',
    modelLabel: 'Claude Sonnet 4.6',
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

export async function solveColabWithAIRequest(params: {
  colab: Colab;
  engine: AIEngineId;
  outputType: AIOutputType;
  depth: AIDepth;
  extraContext?: string;
}): Promise<{ content: string; model: string }> {
  const prompt = buildAIPrompt(
    params.colab,
    params.outputType,
    params.depth,
    params.extraContext
  );

  const response = await fetch('/api/ai-solve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      engine: params.engine,
      systemPrompt: BIOMEDICAL_SYSTEM_PROMPT,
      prompt,
      depth: params.depth,
    }),
  });

  const data = (await response.json()) as {
    ok?: boolean;
    content?: string;
    model?: string;
    error?: string;
  };

  if (!response.ok || !data.ok || !data.content) {
    throw new Error(
      data.error || 'AI generation could not be completed. Please try again.'
    );
  }

  return {
    content: data.content,
    model: data.model || AI_ENGINES[params.engine].modelLabel,
  };
}

const DEFAULT_ENGINE_KEY = 'sunmedx_default_ai_engine';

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
