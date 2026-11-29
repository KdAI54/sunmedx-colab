# SunMedX Colab — Google AI Studio Build Prompt

Paste this entire prompt into Google AI Studio (Gemini 2.0 Flash or Pro).
Ask it to output a single self-contained HTML file.

---

## PROMPT START — COPY EVERYTHING BELOW

You are an expert full-stack web developer and UI/UX designer.
Build a complete, single-file HTML app called **SunMedX Colab** —
a collaborative knowledge platform for biomedical professionals.

---

## BRAND IDENTITY

- Primary color: #211D70 (deep navy indigo)
- Accent color: #F4A724 (warm amber/gold)
- Success color: #10B981 (emerald green)
- Danger color: #EF4444 (red)
- Background: #F8F9FC (very light gray-blue)
- Card background: #FFFFFF
- Font: Inter (Google Fonts)
- Logo text: SunMedX Colab
- Tagline: Where biomedical minds meet, solve, and earn.
- Favicon emoji: 🔬

---

## WHAT TO BUILD

A fully working single-page app (SPA) with these screens,
navigated by a bottom tab bar on mobile and a sidebar on desktop:

### 1. HOME FEED — "Explore Colabs"
- Header: SunMedX Colab logo + notification bell + avatar
- Hero banner: "Start a Colab. Solve together. Earn bounties." with a
  "+ New Colab" primary button in brand color
- Filter chips: All | Open | In Progress | Closed | My Colabs
- Colab cards (show 4 sample cards) each containing:
  - Domain badge (e.g. "Biomedical Maintenance", "Clinical Workflow",
    "Device Calibration", "Hospital Ops") in accent color
  - Colab title (bold, 16px)
  - Short problem description (2 lines, muted)
  - Bounty amount badge in green (e.g. ₹2,500 | ₹5,000)
  - Deadline chip (e.g. "3 days left")
  - Contributor avatars (3 initials circles) + "X contributors"
  - "Open Colab" button (outline style)
  - Status indicator dot (green = open, amber = in progress)

### 2. CREATE COLAB — "+ New Colab" screen
A clean multi-step form (3 steps shown as a progress bar):

Step 1 — Problem Statement
- Title input: "Name your Colab"
- Domain dropdown: Biomedical Maintenance / Clinical Workflow /
  Device Calibration / Hospital Ops / Medical Devices / AI in Health
- Problem description textarea: "Describe the problem in detail"
- Attach file button

Step 2 — Bounty & Deadline
- Bounty amount input (₹ with number pad style)
- Deadline date picker
- Deliverable criteria textarea: "What does a good solution look like?"
- Toggle: Allow team collaboration (yes/no)

Step 3 — Review & Publish
- Summary card of all inputs
- "Publish Colab" primary button (brand color)
- "Save as Draft" secondary button

### 3. COLAB WORKSPACE — single Colab detail view
When a card is tapped, open the workspace:
- Header: Colab title + status badge + bounty badge
- 4 tabs: Problem | Hypotheses | Insights | Deliverables

Problem tab:
- Full problem statement in a card
- Owner info (avatar + name + role)
- Deadline and bounty prominently shown

Hypotheses tab:
- Input box: "Share your hypothesis..." with Post button
- 2 sample hypothesis cards with upvote button (thumbs up + count),
  author avatar, timestamp

Insights tab:
- Input: "Add a reference, link, or data point..."
- 2 sample insight cards with link preview style

Deliverables tab:
- Upload area: drag-and-drop zone "Submit your deliverable"
- 1 sample submitted deliverable card with
  "Accept & Release Bounty" button (green) for the owner

### 4. PROFILE screen
- Large avatar circle with initials
- Name, title (e.g. Biomedical Engineer), location
- Stats row: Colabs Created | Colabs Solved | Total Earned
- Reputation badge (e.g. "Top Solver 🏆")
- Recent Colabs list (3 items)
- Edit Profile button

### 5. NOTIFICATIONS screen
- List of 4 notification items:
  - New hypothesis on your Colab
  - Bounty released (green highlight)
  - New contributor joined
  - Deliverable submitted for review

---

## NAVIGATION

Bottom tab bar (mobile-first) with icons + labels:
- 🏠 Home | ➕ New Colab | 🔔 Alerts | 👤 Profile

Active tab highlighted in brand color #211D70.

---

## SAMPLE DATA — hardcode these into the app

### Colabs
1. Title: "Ventilator PM checklist automation"
   Domain: Biomedical Maintenance | Bounty: ₹5,000 | Status: Open
   Description: "Need a digital checklist system for preventive maintenance
   of ICU ventilators across 3 hospitals."
   Contributors: 4 | Deadline: 3 days

2. Title: "ECG calibration drift — root cause analysis"
   Domain: Device Calibration | Bounty: ₹3,500 | Status: In Progress
   Description: "12-lead ECG machines showing 0.5mV drift post-servicing.
   Need documented root cause and fix protocol."
   Contributors: 2 | Deadline: 5 days

3. Title: "OT equipment handover digital workflow"
   Domain: Clinical Workflow | Bounty: ₹2,500 | Status: Open
   Description: "Design a digital handover protocol for OT equipment
   between shifts, replacing paper logbooks."
   Contributors: 6 | Deadline: 7 days

4. Title: "AI-based fault prediction for infusion pumps"
   Domain: AI in Health | Bounty: ₹8,000 | Status: Open
   Description: "Build or propose an ML model approach to predict
   infusion pump failures before they occur in ward settings."
   Contributors: 1 | Deadline: 10 days

---

## DESIGN RULES

- Mobile-first, fully responsive
- Use CSS custom properties for all brand colors
- Smooth transitions between screens (fadeIn, 200ms)
- Cards have border-radius: 12px, subtle box-shadow
- Buttons: border-radius: 8px, font-weight: 600
- Use Google Fonts: Inter
- NO external JS libraries — pure vanilla JS only
- All screens in one HTML file, toggled by JS (no page reload)
- Dark/light aware: add a toggle button in header
- Empty states have a friendly illustration (use CSS/SVG, no images)
- Loading skeleton animation on the feed (shimmer effect)

---

## TECHNICAL REQUIREMENTS

- Single self-contained .html file
- Google Fonts via CDN link only
- LocalStorage for: dark mode preference, draft Colabs, profile name
- Form validation with inline error messages
- "+ New Colab" form saves to localStorage and appears in feed
- Fully functional tab switching, screen navigation
- No frameworks, no npm, no build step — runs by opening the file

---

## OUTPUT

Return ONLY the complete HTML file.
No explanation, no markdown code blocks.
Start directly with <!DOCTYPE html>

## PROMPT END

