# SunMedX Colab — AI Solve Feature + Bounty Removal Prompt
# Paste into Google AI Studio (Gemini 2.5 Pro)
# Max output tokens — this is a significant update

---

## PROMPT START

You are a senior full-stack developer updating SunMedX Colab —
a biomedical professional collaboration platform.

Make TWO major updates to the existing codebase:

UPDATE 1: Remove every instance of "bounty" language
UPDATE 2: Add "Solve with AI" multi-engine feature

---

## UPDATE 1: LANGUAGE REPLACEMENT

Replace ALL instances of bounty-related language throughout
every file (index.html, admin.html, landing.html, legal pages):

| Remove | Replace with |
|---|---|
| "Earn bounties" | "Earn ⊕ Colab Recognition" |
| "Active Bounty Pool" | "⊕ Colab Recognition Pool" |
| "Bounty Wallet" | "⊕ Colab Wallet" |
| "Bounty amount" | "Recognition amount" |
| "Set bounty" | "Set Recognition" |
| "Bounty released" | "⊕ Colab Awarded" |
| "Bounty deposited" | "Recognition escrowed" |
| "Bounty tracker" | "⊕ Colab Status" |
| "Release bounty" | "Award ⊕ Colab" |
| "Bounty dispute" | "⊕ Colab dispute" |
| "Withdraw payout" | "Withdraw Recognition" |
| "Earn the bounty" | "Earn ⊕ Colab" |
| "Escrow bounty" | "Escrow Recognition" |
| "Bounty pool" | "Recognition pool" |
| "Start a Colab. Solve together. Earn bounties." | 
  "Start a Colab. Solve together. Earn ⊕ Recognition." |

Color rules:
- ⊕ always in #10B981 (green) — won, awarded, positive
- ⊖ always in #EF4444 (red) — not won, closed without award
- Recognition amounts always in #F4A724 (amber/gold)

---

## UPDATE 2: SOLVE WITH AI FEATURE

### WHERE IT APPEARS

Add "✨ Solve with AI" button in the Colab Workspace,
prominently placed:
- In the header row of the workspace (next to Share button)
- As a floating action hint on the Hypotheses tab when empty:
  "No hypotheses yet — be first, or let AI start the thinking ✨"
- As a subtle card at the top of Hypotheses tab (always visible):
  "✨ Generate AI Hypothesis" (outline style, cyan)

---

### UI: AI ENGINE SELECTOR MODAL

When user clicks "✨ Solve with AI" open a beautiful modal:

```
Header: ✨ Solve this Colab with AI
Subtext: Choose your AI engine. Each brings unique reasoning
         to biomedical and clinical engineering problems.

3 engine cards side by side (selectable, radio-style):

Card 1 — Gemini
Icon: G (Google colors)
Label: Gemini 2.0 Flash
Tagline: "Fast. Multimodal. Google DeepMind."
Strength pills: Speed · Vision · Search
Color accent: #4285F4 (Google blue)
Border glow on select: Google blue

Card 2 — Claude  
Icon: Claude logo style (simple circle, orange)
Label: Claude Sonnet
Tagline: "Deep reasoning. Nuanced. Anthropic."
Strength pills: Reasoning · Safety · Clinical depth
Color accent: #D97706 (amber/claude)
Border glow on select: amber
Badge: "Recommended for Clinical" (small, green)

Card 3 — GPT-4o
Icon: OpenAI style (simple, dark)
Label: GPT-4o
Tagline: "Versatile. Widely trusted. OpenAI."
Strength pills: Versatility · Code · Protocols
Color accent: #10A37F (OpenAI green)
Border glow on select: OpenAI green

Below engine cards:

Output type selector (tabs):
[ 🧠 Hypothesis ] [ 📋 Full Solution ] [ ✅ Checklist ] [ 🔬 Protocol ]

Hypothesis: 3 expert hypotheses with reasoning
Full Solution: Structured deliverable-ready solution document
Checklist: Step-by-step actionable checklist
Protocol: Clinical/engineering protocol format

Depth selector (slider or 3 pills):
[ Quick · 30sec ] [ Standard · 1min ] [ Deep · 3min ]

Context box (optional, pre-filled):
"Add context for the AI (optional)"
Pre-filled with: Colab title + domain + first 200 chars of problem

API key note (small, muted, collapsible):
"ℹ️ AI features use your browser session.
 Keys are never stored on our servers."

Action button:
"✨ Generate with [selected engine]"
(full width, color matches selected engine)

Cancel link below
```

---

### AI GENERATION HANDLER (JavaScript)

```javascript
// ============================================
// SUNMEDX COLAB — AI SOLVE ENGINE
// ============================================

const AI_ENGINES = {
  gemini: {
    name: 'Gemini 2.0 Flash',
    provider: 'Google DeepMind',
    apiUrl: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
    apiKeyParam: 'key',
    color: '#4285F4',
    getApiKey: () => localStorage.getItem('sunmedx_gemini_key') || '',
    buildRequest: (prompt) => ({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2048
      }
    }),
    parseResponse: (data) => 
      data.candidates?.[0]?.content?.parts?.[0]?.text || ''
  },

  claude: {
    name: 'Claude Sonnet',
    provider: 'Anthropic',
    apiUrl: 'https://api.anthropic.com/v1/messages',
    color: '#D97706',
    getApiKey: () => localStorage.getItem('sunmedx_claude_key') || '',
    buildRequest: (prompt) => ({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }]
    }),
    buildHeaders: (apiKey) => ({
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    }),
    parseResponse: (data) => 
      data.content?.[0]?.text || ''
  },

  gpt4o: {
    name: 'GPT-4o',
    provider: 'OpenAI',
    apiUrl: 'https://api.openai.com/v1/chat/completions',
    color: '#10A37F',
    getApiKey: () => localStorage.getItem('sunmedx_openai_key') || '',
    buildRequest: (prompt) => ({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: systemPrompt()
        },
        { role: 'user', content: prompt }
      ],
      max_tokens: 2048,
      temperature: 0.7
    }),
    buildHeaders: (apiKey) => ({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    }),
    parseResponse: (data) => 
      data.choices?.[0]?.message?.content || ''
  }
};

// ============================================
// SYSTEM PROMPT — biomedical domain expert
// ============================================
function systemPrompt() {
  return `You are an expert biomedical engineer and clinical 
engineering consultant with 20+ years of experience across:
- ICU and critical care equipment (ventilators, monitors, pumps)
- Biomedical equipment preventive maintenance (NABH, JCI standards)
- Device calibration, electrical safety testing (IEC 62353)
- Clinical workflow optimization in Indian hospital settings
- Medical device regulatory compliance (CDSCO, ISO 13485)
- Hospital engineering and facilities management

When analyzing a Colab (problem statement), you:
1. Think like a senior biomedical engineer at a tertiary care hospital
2. Reference real standards (NABH, IEC, ISO, CDSCO) where relevant
3. Suggest practical, implementable solutions for Indian healthcare
4. Consider resource constraints of Indian hospitals
5. Use precise clinical and engineering terminology

Always structure your response clearly with headings.
Be specific, practical, and evidence-based.`;
}

// ============================================
// PROMPT BUILDER — by output type
// ============================================
function buildAIPrompt(colab, outputType, depth) {
  const baseContext = `
COLAB DETAILS:
Title: ${colab.title}
Domain: ${colab.domain}
Problem Statement: ${colab.description}
Deliverable Criteria: ${colab.criteria || 'Not specified'}
Tags: ${colab.tags?.join(', ') || 'Not specified'}
`;

  const depthInstruction = {
    quick: 'Provide a concise response in 300-400 words.',
    standard: 'Provide a thorough response in 600-800 words.',
    deep: 'Provide a comprehensive, detailed response in 1200-1500 words with sub-sections.'
  }[depth];

  const outputInstructions = {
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
Provide a complete solution document ready for submission as a deliverable.

Structure:
## Executive Summary
## Problem Analysis
## Proposed Solution
## Implementation Plan (step by step)
## Required Resources & Equipment
## Risk Assessment
## Quality Checklist
## References & Standards
## Conclusion
`,
    checklist: `
Create a practical, actionable checklist that directly solves this problem.

Format:
## [Colab Title] — Solution Checklist

### Phase 1: Assessment
- [ ] Item
- [ ] Item

### Phase 2: Implementation  
- [ ] Item with detail

### Phase 3: Verification
- [ ] Item

### Phase 4: Documentation
- [ ] Item

Include NABH/regulatory checkpoints where relevant.
Mark critical items with ⚠️
`,
    protocol: `
Write a formal clinical/engineering protocol document.

Format:
## Protocol: [Title]
**Version:** 1.0  **Domain:** ${colab.domain}
**Prepared by:** SunMedX Colab AI Assistant

### 1. Purpose & Scope
### 2. Applicable Standards
### 3. Required Equipment & Materials
### 4. Prerequisites & Safety
### 5. Step-by-Step Procedure
### 6. Acceptance Criteria
### 7. Documentation Requirements
### 8. References
`
  }[outputType];

  return `${baseContext}\n${outputInstructions}\n${depthInstruction}`;
}

// ============================================
// MAIN AI SOLVE FUNCTION
// ============================================
async function solveColabWithAI(colabId, engine, outputType, depth) {
  const colab = await getColab(colabId);
  const engineConfig = AI_ENGINES[engine];
  
  // Check for API key
  let apiKey = engineConfig.getApiKey();
  if (!apiKey) {
    apiKey = await promptForApiKey(engine);
    if (!apiKey) return;
    // Save to localStorage for session
    localStorage.setItem(`sunmedx_${engine}_key`, apiKey);
  }

  // Show generating state
  showAIGeneratingState(engine, outputType);

  const prompt = buildAIPrompt(colab, outputType, depth);
  const requestBody = engineConfig.buildRequest(prompt);
  
  try {
    let response;
    
    if (engine === 'gemini') {
      // Gemini uses query param for key
      response = await fetch(
        `${engineConfig.apiUrl}?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody)
        }
      );
    } else {
      // Claude and GPT use header auth
      response = await fetch(engineConfig.apiUrl, {
        method: 'POST',
        headers: engineConfig.buildHeaders(apiKey),
        body: JSON.stringify(requestBody)
      });
    }

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'AI request failed');
    }

    const data = await response.json();
    const aiResponse = engineConfig.parseResponse(data);

    // Post AI response to Colab workspace
    await postAIHypothesis(colabId, {
      content: aiResponse,
      engine: engine,
      engineName: engineConfig.name,
      outputType: outputType,
      depth: depth,
      timestamp: new Date(),
      isAI: true,
      colabTitle: colab.title
    });

    // Show success
    showAIResponseSuccess(engine, outputType);

  } catch (error) {
    showAIError(error.message, engine);
    // Clear bad API key
    if (error.message.includes('401') || 
        error.message.includes('API key')) {
      localStorage.removeItem(`sunmedx_${engine}_key`);
    }
  }
}

// ============================================
// API KEY PROMPT MODAL
// ============================================
async function promptForApiKey(engine) {
  const engineConfig = AI_ENGINES[engine];
  
  return new Promise((resolve) => {
    showModal({
      title: `🔑 ${engineConfig.name} API Key`,
      body: `
        <p>Enter your ${engineConfig.provider} API key to use 
           ${engineConfig.name} for this Colab.</p>
        <p style="color:var(--color-muted);font-size:13px">
          🔒 Your key is stored only in your browser session.<br>
          Never sent to SunMedX servers. Clears on logout.
        </p>
        <p style="font-size:12px;color:var(--color-muted)">
          Get your key from:<br>
          ${engine === 'gemini' ? 
            '→ aistudio.google.com/app/apikey' : 
            engine === 'claude' ? 
            '→ console.anthropic.com/api-keys' : 
            '→ platform.openai.com/api-keys'}
        </p>
      `,
      input: {
        type: 'password',
        placeholder: engine === 'gemini' ? 'AIza...' : 
                     engine === 'claude' ? 'sk-ant-...' : 'sk-...',
        label: 'API Key'
      },
      cta: `Connect ${engineConfig.name}`,
      ctaColor: engineConfig.color,
      onSubmit: (key) => resolve(key.trim()),
      onCancel: () => resolve(null)
    });
  });
}

// ============================================
// POST AI HYPOTHESIS TO FIRESTORE
// ============================================
async function postAIHypothesis(colabId, aiData) {
  const hypothesisData = {
    content: aiData.content,
    authorId: 'ai_assistant',
    authorName: `SunMedX AI · ${aiData.engineName}`,
    authorRole: 'AI Assistant',
    authorAvatar: getAIAvatar(aiData.engine),
    isAI: true,
    aiEngine: aiData.engine,
    aiEngineName: aiData.engineName,
    outputType: aiData.outputType,
    depth: aiData.depth,
    timestamp: firebase.firestore.FieldValue.serverTimestamp(),
    upvotes: 0,
    upvotedBy: [],
    colabTitle: aiData.colabTitle
  };

  await db.collection('colabs')
    .doc(colabId)
    .collection('hypotheses')
    .add(hypothesisData);

  // Send notification to colab owner
  await sendNotification(getCurrentColabOwnerId(), {
    title: `✨ AI generated a ${aiData.outputType} for your Colab`,
    body: `${aiData.engineName} analyzed "${aiData.colabTitle}"`,
    type: 'ai_hypothesis',
    colabId: colabId
  });
}

// ============================================
// AI HYPOTHESIS CARD UI
// ============================================
function renderAIHypothesisCard(hypothesis) {
  const engineColors = {
    gemini: '#4285F4',
    claude: '#D97706', 
    gpt4o: '#10A37F'
  };
  const color = engineColors[hypothesis.aiEngine] || '#06B6D4';
  
  return `
  <div class="hypothesis-card ai-card" 
       style="border-left: 3px solid ${color}">
    <div class="hypothesis-header">
      <div class="ai-avatar" style="background:${color}">
        ✨
      </div>
      <div class="author-info">
        <span class="author-name">
          ${hypothesis.authorName}
        </span>
        <span class="ai-badge" style="background:${color}20;
              color:${color};border:1px solid ${color}40">
          AI Generated · ${hypothesis.outputType}
        </span>
        <span class="timestamp">
          ${formatTimestamp(hypothesis.timestamp)}
        </span>
      </div>
    </div>
    <div class="hypothesis-content ai-content">
      ${renderMarkdown(hypothesis.content)}
    </div>
    <div class="hypothesis-actions">
      <button class="upvote-btn" 
              onclick="upvoteHypothesis('${hypothesis.id}')">
        👍 ${hypothesis.upvotes}
      </button>
      <span class="ai-disclaimer">
        ⚠️ AI-generated · Verify before clinical use
      </span>
      <button class="copy-btn" 
              onclick="copyToClipboard('${hypothesis.id}')">
        Copy
      </button>
    </div>
  </div>`;
}

// ============================================
// GENERATING STATE ANIMATION
// ============================================
function showAIGeneratingState(engine, outputType) {
  const engineNames = {
    gemini: 'Gemini', claude: 'Claude', gpt4o: 'GPT-4o'
  };
  
  // Show animated card in hypotheses tab
  const loadingCard = document.createElement('div');
  loadingCard.id = 'ai-generating-card';
  loadingCard.className = 'hypothesis-card ai-loading-card';
  loadingCard.innerHTML = `
    <div class="ai-loading-content">
      <div class="ai-pulse-dots">
        <span></span><span></span><span></span>
      </div>
      <p class="ai-loading-text">
        ✨ ${engineNames[engine]} is analyzing your Colab...
      </p>
      <p class="ai-loading-sub">
        Generating ${outputType} based on biomedical context
      </p>
    </div>
  `;
  
  // CSS for pulse animation
  // .ai-pulse-dots span: animate scale 0→1→0, stagger 0.2s
  
  hypothesesContainer.prepend(loadingCard);
  
  // Auto-scroll to loading card
  loadingCard.scrollIntoView({ behavior: 'smooth' });
}
```

---

### AI HYPOTHESIS CARD DISPLAY RULES

When rendering hypothesis cards in the workspace:

AI cards are visually distinct from human cards:
- Left border color = engine color (blue/amber/green)
- Avatar = ✨ emoji on engine-colored background
- Name = "SunMedX AI · Gemini 2.0 Flash" (or Claude/GPT-4o)
- Badge: "AI Generated · hypothesis" in engine color
- Small disclaimer below: "⚠️ AI-generated · Verify before clinical use"
- Background: very subtle engine color tint (5% opacity)
- Upvote still works — humans can upvote AI responses
- Copy button: copies full AI response to clipboard

AI cards appear at TOP of hypotheses list by default
with a small label above: "✨ AI Analysis" separator

Human hypotheses appear below with separator: "👥 Community Hypotheses"

---

### SETTINGS PAGE — API KEY MANAGEMENT

Add an "AI Settings" section in user Profile or Ecosystem Setup:

```
AI Engine Configuration
────────────────────────
Manage your API keys for AI-powered Colab solving.
Keys are stored in your browser only. Never on our servers.

[🔵 Gemini]    [Connected ✓] or [Connect]
[🟣 Claude]    [Connected ✓] or [Connect]  
[🟢 GPT-4o]   [Connect]

Default engine: [ Gemini ▼ ]

Clear all AI keys: [Clear]
```

---

### RAZORPAY ACCOUNT SETUP GUIDE

Add a Super Admin only section in Admin Console → Platform Config:

```
Payment Gateway Status
────────────────────────
🇮🇳 Razorpay (India) 
Status: [Test Mode] → [Activate Live]

Steps to activate:
1. Go to razorpay.com/dashboard
2. Complete KYC → Business details → Bank account
3. Submit legal pages URLs:
   · Privacy Policy: sunmedxcolab.com/legal#privacy
   · Terms: sunmedxcolab.com/legal#terms
   · Refund Policy: sunmedxcolab.com/legal#refund
4. Wait 2-3 business days for approval
5. Replace rzp_test_ key with rzp_live_ key here:
   [rzp_live_________________] [Save]

🌍 Stripe (International)
Status: [Coming Soon]
[ Activate when ready ] ← flips status to live
Stripe publishable key: [pk_live_______________] [Save]
```

---

## OUTPUT FORMAT

Output these updated/new files clearly labeled:

1. /* ===== UPDATED: index.html ===== */
   Full updated main app with:
   - All bounty language replaced with ⊕ Colab Recognition
   - AI Solve button in workspace header
   - AI engine selector modal
   - AI hypothesis cards in workspace
   - AI Settings in profile

2. /* ===== NEW: ai-solve.js ===== */
   Complete standalone JS file with all AI engine logic
   (can be included in index.html via <script> tag)

3. /* ===== UPDATED: admin.html ===== */
   Razorpay activation guide in Platform Config tab

Output ALL files completely. No truncation.
Every function fully implemented.

## PROMPT END
