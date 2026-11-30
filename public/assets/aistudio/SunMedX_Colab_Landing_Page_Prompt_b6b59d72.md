# SunMedX Colab — Landing Page + International Payment Prompt
# Paste into Google AI Studio (Gemini 2.5 Pro)
# Output: Single self-contained HTML file

---

## PROMPT START

You are a senior UI/UX designer and full-stack developer.
Build a stunning single-file HTML landing page for **SunMedX Colab**
— a professional biomedical collaboration platform from India.

---

## BRAND IDENTITY

Primary: #0F172A (deep slate)
Accent: #06B6D4 (cyan)
Gold: #F4A724 (amber)
Success: #10B981 (green)
Danger: #EF4444 (red)
Font: Inter (Google Fonts)
Platform name: SunMedX Colab
Tagline: Where biomedical expertise meets recognition.
Symbol: ⊕ Colab (green, win/earned) · ⊖ Colab (red, not won)
Currency symbol: ₹ for India · $ for international
Contact: krishnadigitalai@gmail.com

---

## PAGE LAYOUT — SPLIT SCREEN HERO

### Desktop (side by side, full viewport height):

LEFT HALF (55%) — Immersive Visual Background:
- Full height, rich dark gradient background:
  linear-gradient(135deg, #0F172A 0%, #0C4A6E 50%, #164E63 100%)
- Floating animated medical/tech elements (pure CSS):
  · Soft glowing circles (cyan, low opacity, slow pulse animation)
  · Subtle grid lines (like a medical monitor)
  · 3 floating stat cards that gently bob up and down:
    Card 1: "⊕ Colab · ₹19,000 · Active Pool" (green glow)
    Card 2: "14 Open Colabs · Biomedical Network"
    Card 3: "⊕ Colab Awarded · Dr. Priya K. · ₹5,000"
- Large bold left-aligned text overlay:
  Superlabel (cyan, 13px, uppercase, letter-spacing): 
    "SUNMEDX BIOMEDICAL NETWORK"
  H1 (white, 48px, 700, line-height 1.2):
    "Where Biomedical
     Expertise Meets
     Recognition."
  Subtext (white/70%, 16px, line-height 1.7):
    "Post clinical challenges. Collaborate with peers.
     Earn ⊕ Colab recognition for your expertise."
  3 feature pills (small, cyan outline, inline):
    🔬 Biomedical Colabs  ·  💡 Peer Hypotheses  ·  ⊕ Earn Recognition
- Bottom left: 3 social proof stats in a row:
    "500+ Engineers" · "₹2.4L+ Awarded" · "12 Domains"

RIGHT HALF (45%) — Login/Register Panel:
- Clean white background (or #F8FAFC very light)
- Vertically centered content
- SunMedX Colab logo + icon at top (small, centered)
- Heading (24px, 700): "Join the Network"
- Subtext (14px, muted): 
  "Sign in to explore Colabs, post challenges,
   and earn recognition for your expertise."

- PRIMARY: "Continue with Google" button
  (full width, white bg, Google G icon, dark border, 
   hover: cyan border glow)

- Divider: ── OR WITH EMAIL ──

- Toggle tabs: [ Sign In ] [ Create Account ]
  (pill toggle, active = cyan background)

- Email input: placeholder "engineer@hospital.org"
- Password input: placeholder "Minimum 6 characters" + show/hide eye
- For Create Account also show: Full Name + Professional Title inputs

- "Sign In with Email" / "Create Account" button
  (full width, cyan background, white text, bold)

- Forgot password link (small, below password)

- Divider line

- INTERNATIONAL PAYMENT NOTE (small info box, amber tint):
  🌍 "International professionals: USD payments coming soon via Stripe"

- Footer links (tiny, centered, muted):
  Privacy Policy · Terms · Refund Policy · About

### Mobile layout:
- Stack vertically: background section (40vh) on top, login panel below
- Background section shows only tagline + 3 stat pills
- Login panel full width below

---

## BELOW THE FOLD — LANDING SECTIONS

After the split hero, add these sections for visitors who scroll:

### Section 1 — How It Works (3 steps)
Clean white background, centered, max-width 900px

Step cards side by side (stack on mobile):

Step 1 — Post a Colab
Icon: 🔬 (large, cyan circle background)
Title: "Define Your Challenge"
Text: "Post a biomedical problem statement with clear
acceptance criteria and set your ⊕ Colab recognition amount."

Step 2 — Collaborate
Icon: 💡
Title: "Gather Expert Insights"
Text: "The community shares hypotheses, clinical references,
and engineering insights. The best ideas rise to the top."

Step 3 — Award Recognition  
Icon: ⊕ (large green)
Title: "⊕ Colab Awarded"
Text: "Accept the best deliverable and release the recognition
amount. Contributors earn, validators earn, everyone grows."

### Section 2 — Live Colab Cards (3 sample cards)
Section heading: "Open Colabs · Join & Contribute"
Subheading: "Real challenges from the biomedical community"

3 cards in a row (scroll horizontally on mobile):

Card 1:
Domain badge: Biomedical Maintenance (cyan)
Title: Ventilator PM Checklist Automation
Description: Digital checklist for ICU ventilator preventive
maintenance across 3 hospitals with NABH audit logs.
⊕ Colab: ₹5,000 · 3 days left · 4 contributors
Button: "Open Colab →" (requires sign in)

Card 2:
Domain: Device Calibration
Title: ECG Calibration Drift — Root Cause Analysis
Description: 12-lead ECG showing 0.5mV drift post-servicing.
Need documented RCA and fix protocol.
⊕ Colab: ₹3,500 · 5 days left · 2 contributors

Card 3:
Domain: AI in Health
Title: AI Fault Prediction for Infusion Pumps
Description: ML model approach to predict infusion pump
failures before they occur in ward settings.
⊕ Colab: ₹8,000 · 10 days left · NDA required
International: $ equivalent shown (small, muted)

### Section 3 — ⊕ Colab Recognition System
Dark background (#0F172A), centered, white text

Heading: "The ⊕ Colab Recognition System"
Subtext: "Transparent. Fair. Dignified."

4 stat boxes in a row:
⊕ Contributor earns: 83%
✓ Validator earns: 5%
◎ Platform fee: 12%
🌍 Currencies: ₹ · $ (soon)

Below: Fee breakdown example card:
"⊕ Colab of ₹10,000"
→ Contributor receives: ₹8,300
→ Validator receives: ₹500
→ Platform fee: ₹1,200

Payment methods row (icons + labels):
🇮🇳 Razorpay — UPI · Cards · Net Banking (India)
🌍 Stripe — Cards · Apple Pay · Google Pay (International · Coming Soon)

### Section 4 — SunMedX Ecosystem
Light gray background
Heading: "Part of the SunMedX Ecosystem"

6 ecosystem cards in a grid (2 rows × 3 cols):
1. SunMedX Biomedical Services — equipment testing
2. SunMedX BME Portal — enterprise management  
3. SunMedX Funnel Autopilot — healthcare marketing
4. SunMedX Agentic Biomed — AI maintenance ops
5. SunMedX AI Clinic — clinic management
6. SunMedX Colab — community knowledge ← YOU ARE HERE
   (highlighted card, cyan border)

### Section 5 — Testimonial / Social Proof
3 quote cards:

Quote 1:
"The ⊕ Colab system respects our expertise. I solved a 
ventilator calibration challenge and received recognition
the same week."
— Dr. Priya K., Clinical Equipment Specialist, Bengaluru

Quote 2:
"Finally a platform built for biomedical engineers,
not generic freelancers. The domain knowledge here is real."
— Sandeep R., Respiratory Care Lead, Mumbai

Quote 3:
"Posted a challenge about ECG drift and had 3 expert
hypotheses within 24 hours. This is what we needed."
— Neha K., Hospital Ops Manager, Pune

### Section 6 — CTA Banner
Full width, gradient background (same as hero left panel)
Large centered text:
"Ready to contribute your expertise?"
Subtext: "Join 500+ biomedical professionals on SunMedX Colab"
Two buttons side by side:
- "Create Account →" (gold/amber, primary)
- "Explore Colabs" (white outline, secondary)

### Footer
Dark background (#0F172A)
4 columns:
Col 1: SunMedX Colab logo + tagline + social icons (placeholder)
Col 2: Platform — Home · Explore Colabs · Create Account · Pricing
Col 3: Legal — Privacy Policy · Terms · Refund Policy · About Us
Col 4: Contact — krishnadigitalai@gmail.com · Mumbai, India
       "Part of the SunMedX ecosystem by Krishna Digital AI"

Bottom bar:
"© 2026 SunMedX Colab · Krishna Digital AI · All rights reserved"
"🇮🇳 Payments: Razorpay (India) · 🌍 Stripe (International · Coming Soon)"

---

## INTERNATIONAL PAYMENT INTEGRATION

Add this JavaScript payment handler (Stripe + Razorpay dual gateway):

```javascript
// Payment Gateway Configuration
const PAYMENT_CONFIG = {
  india: {
    gateway: 'razorpay',
    key: 'rzp_live_YOUR_KEY',
    currency: 'INR',
    symbol: '₹',
    methods: ['upi', 'card', 'netbanking', 'wallet']
  },
  international: {
    gateway: 'stripe',
    key: 'pk_live_YOUR_STRIPE_KEY',
    currency: 'USD',
    symbol: '$',
    methods: ['card', 'apple_pay', 'google_pay'],
    status: 'coming_soon'  // flip to 'active' when ready
  }
};

// Auto-detect user location for gateway selection
async function detectUserRegion() {
  try {
    const res = await fetch('https://ipapi.co/json/');
    const data = await res.json();
    return data.country_code === 'IN' ? 'india' : 'international';
  } catch {
    return 'india'; // default to India
  }
}

// Smart payment initiator
async function initiateColabPayment(amount, colabTitle, userId) {
  const region = await detectUserRegion();
  const config = PAYMENT_CONFIG[region];

  if (config.status === 'coming_soon') {
    showComingSoonModal(config);
    return;
  }

  if (region === 'india') {
    initiateRazorpay(amount, colabTitle, userId, config);
  } else {
    initiateStripe(amount, colabTitle, userId, config);
  }
}

// Razorpay handler (India)
function initiateRazorpay(amount, colabTitle, userId, config) {
  const options = {
    key: config.key,
    amount: amount * 100, // paise
    currency: 'INR',
    name: 'SunMedX Colab',
    description: `⊕ Colab Recognition: ${colabTitle}`,
    image: 'https://sunmedxcolab.com/logo.png',
    prefill: { email: getCurrentUserEmail() },
    theme: { color: '#06B6D4' },
    handler: function(response) {
      onPaymentSuccess('razorpay', response, amount, colabTitle);
    },
    modal: {
      ondismiss: function() { onPaymentDismissed(); }
    }
  };
  const rzp = new Razorpay(options);
  rzp.open();
}

// Stripe handler (International — ready to activate)
async function initiateStripe(amount, colabTitle, userId, config) {
  // Stripe requires backend for PaymentIntent
  // This calls your Cloudflare Worker / Firebase Function
  try {
    const response = await fetch('/api/create-payment-intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: Math.round(amount * 100), // cents
        currency: 'usd',
        colabTitle,
        userId
      })
    });
    const { clientSecret } = await response.json();
    const stripe = Stripe(config.key);
    const { error } = await stripe.confirmCardPayment(clientSecret);
    if (error) {
      showToast('Payment failed: ' + error.message, 'error');
    } else {
      onPaymentSuccess('stripe', { clientSecret }, amount, colabTitle);
    }
  } catch (err) {
    showToast('Payment error. Please try again.', 'error');
  }
}

// Currency converter display (live rates via API)
async function showInternationalPrice(inrAmount) {
  try {
    const res = await fetch(
      'https://api.exchangerate-api.com/v4/latest/INR'
    );
    const data = await res.json();
    const usdAmount = (inrAmount * data.rates.USD).toFixed(2);
    return `$${usdAmount} USD`;
  } catch {
    return null;
  }
}

// Coming soon modal for Stripe
function showComingSoonModal(config) {
  // Show modal:
  // "🌍 International Payments Coming Soon"
  // "We are integrating Stripe for USD, EUR, GBP payments."
  // "Currently accepting: UPI · Cards · Net Banking (India)"
  // "Notify me when available" button → saves email to Firestore
  //   collection: waitlist/international_payments
  showModal({
    title: '🌍 International Payments Coming Soon',
    body: `We are integrating Stripe for global payments.
           Currently accepting ₹ via Razorpay (India).
           Leave your email and we will notify you.`,
    input: 'email',
    cta: 'Notify Me',
    onSubmit: (email) => saveToWaitlist(email)
  });
}

// Unified success handler
function onPaymentSuccess(gateway, response, amount, colabTitle) {
  // 1. Save payment record to Firestore
  // 2. Update Colab status to 'escrowed'
  // 3. Send notification to contributors
  // 4. Show success screen with ⊕ Colab animation
  showSuccessScreen({
    symbol: '⊕',
    title: 'Colab Recognition Set!',
    amount: amount,
    colab: colabTitle,
    gateway: gateway
  });
}
```

---

## NAVBAR (sticky top)

Left: SunMedX Colab logo (small icon + text)
Center (desktop only): 
  Home · Explore Colabs · How It Works · Pricing
Right:
  "Sign In" (outline button) · "Get Started →" (cyan filled button)

On mobile: hamburger menu, slides in from right

Scroll behavior: navbar gets white background + shadow after 50px scroll

---

## ANIMATIONS & POLISH

- Hero left panel: floating cards bob up/down (CSS keyframes, 3s, ease-in-out, staggered delays)
- Glowing pulse circles: scale 1→1.1→1, opacity 0.3→0.1→0.3, 4s infinite
- Stats counter animation: numbers count up when scrolled into view (IntersectionObserver)
- Section entrance: fadeInUp on scroll (IntersectionObserver + CSS)
- ⊕ symbol: subtle green glow pulse on hover
- Colab cards: lift on hover (translateY -4px, shadow deepens)
- CTA buttons: scale 1.02 on hover, 150ms transition
- Mobile menu: slide in from right, 300ms ease

---

## TECHNICAL REQUIREMENTS

- Single self-contained HTML file
- Google Fonts: Inter via CDN
- Razorpay CDN: https://checkout.razorpay.com/v1/checkout.js
- Stripe CDN: https://js.stripe.com/v3/ (load but mark coming soon)
- Firebase CDN (compat 9.23.0) for waitlist email save
- No other external libraries
- Fully responsive: mobile 375px · tablet 768px · desktop 1280px+
- Dark/light mode toggle in navbar
- CSS custom properties for all colors
- Smooth scroll for anchor links
- Meta tags: title, description, og:image placeholder, viewport
- Favicon: 🔬 emoji

## OUTPUT

Single complete HTML file only.
Start directly with <!DOCTYPE html>
No explanation. No markdown wrapping.

## PROMPT END
