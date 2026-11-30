# SunMedX Academy + WhatsApp Brevo Integration
# SUPER DUPER ADMIN EDITION 😄
# Paste into Google AI Studio (Gemini 2.5 Pro — Max tokens)

---

## PROMPT START

You are a senior full-stack developer building two powerful additions
to the SunMedX ecosystem:

1. SunMedX Academy — a fully custom course platform
2. Brevo WhatsApp integration — real-time alerts across the ecosystem

Output all files clearly labeled. No truncation. Fully implemented.

---

## BRAND SYSTEM (consistent across all SunMedX products)

--color-primary: #0F172A      /* deep slate */
--color-accent: #06B6D4       /* cyan */
--color-gold: #F4A724         /* amber — ⊕ recognition only */
--color-success: #10B981      /* green — ⊕ Colab won */
--color-danger: #EF4444       /* red — ⊖ Colab */
--color-academy: #7C3AED      /* violet — Academy brand color */
--color-academy-light: #EDE9FE /* violet tint */
Font: Inter (Google Fonts)
⊕ = won/positive (green)
⊖ = not won (red)

---

## FILE 1: academy.html
## SunMedX Academy — Full Custom Platform

### CONCEPT
SunMedX Academy is the knowledge arm of SunMedX Colab.
Real Colab solutions become precise short course modules.
Graphy hosts the videos silently in the background.
Users never see Graphy — they only see SunMedX Academy.
Single Firebase login works across Colab + Academy.

---

### NAVBAR (sticky, same style as main app)
Left: SunMedX Academy logo
  - Icon: 🎓 in violet circle
  - Text: SunMedX Academy (violet accent)
  - Sub-label: by SunMedX Colab (small, muted)

Center nav links:
  Home · Courses · Learning Paths · Community · About

Right:
  🔔 Notifications bell (links to alerts)
  Search icon
  "Sign In" outline button
  "Enroll Free →" violet filled button

Scroll behavior: white bg + shadow after 60px

---

### HERO SECTION — split screen (55% left / 45% right)

LEFT — Dark gradient background:
  linear-gradient(135deg, #0F172A 0%, #1E1B4B 50%, #2D1B69 100%)

Floating animated elements (CSS only):
  - 3 course preview cards bobbing gently:
    Card 1: "Ventilator PM Mastery · 4 modules · ⊕ Free"
    Card 2: "ECG Calibration RCA · 6 modules · ₹499"
    Card 3: "NABH Biomedical Audit · 8 modules · ₹999"
  - Soft violet glow circles pulsing slowly
  - Certificate preview floating bottom right

Text overlay:
  Superlabel (violet, 12px uppercase):
    "SUNMEDX ACADEMY · BIOMEDICAL EXCELLENCE"
  H1 (white, 44px, 700):
    "Learn from Real
     Clinical Problems.
     Earn Recognition."
  Subtext (white/70%, 15px):
    "Precise short modules built from solved Colabs.
     NABH · IEC · Clinical Engineering · AI in Health."
  3 pills (violet outline):
    🔬 Expert-led  ·  ⏱ 10–20 min modules  ·  📜 Certified

Stats row (bottom):
  "2,400+ Learners" · "48 Courses" · "12 Domains" · "94% Completion"

RIGHT — Enrollment panel (white/light bg):
  Title: "Start Learning Today"
  Subtext: "Join India's biomedical knowledge network."

  "Continue with Google" button (Google style)
  ── OR WITH EMAIL ──
  Email + Password inputs
  "Enroll Free" violet button (full width)

  Trust badges row:
    🔒 Secure · 📱 Mobile ready · 🏆 Certified · 💬 WhatsApp alerts

  Below divider:
    "Already a SunMedX Colab member? Your login works here."
    (cyan link)

MOBILE: stack hero vertically, panel below background

---

### SECTION 1 — FEATURED COURSES

Heading: "Courses Built from Real Colabs"
Subheading: "Every module comes from a solved clinical challenge"

Filter chips:
All · Free · NABH · Device Calibration · Biomedical Maintenance ·
Clinical Workflow · AI in Health · ICU Equipment · Sterilization

Course cards grid (2 col, scroll on mobile):

Each card contains:
- Thumbnail area: gradient bg (violet to slate) + domain icon
- Domain badge (violet pill)
- "NEW" or "POPULAR" ribbon where relevant
- Course title (bold 15px)
- Short description (2 lines, 13px muted)
- Instructor: avatar initials + name + credential
- Module count + total duration
- Difficulty: Beginner / Intermediate / Advanced (colored dot)
- ⊕ Colab origin tag: "Built from Colab: Ventilator PM..." (cyan, small)
- Price: Free (green) or ₹499 / ₹999 (gold)
- Rating stars + enrollment count
- "Start Learning →" (violet outline) or "Enroll ₹499" (violet filled)
- Progress bar (if enrolled, shows % complete)

SAMPLE COURSES (8 cards):

1. Ventilator Preventive Maintenance Mastery
   Domain: Biomedical Maintenance
   Modules: 4 · Duration: 52 mins · Difficulty: Intermediate
   Price: FREE
   ⊕ From Colab: "Ventilator PM checklist automation"
   Instructor: Dr. Priya Krishnan — Clinical Equipment Specialist
   Enrolled: 342 · Rating: 4.8
   Description: "Master ICU ventilator PM protocols including
   O2 cell verification, flow-sensor calibration, and NABH
   audit-ready documentation."

2. ECG Calibration Drift — Root Cause Analysis
   Domain: Device Calibration
   Modules: 6 · Duration: 78 mins · Difficulty: Advanced
   Price: ₹499
   ⊕ From Colab: "ECG calibration drift RCA"
   Instructor: Sandeep Rao — Respiratory Care Lead
   Enrolled: 187 · Rating: 4.9
   Description: "Systematic RCA methodology for 12-lead ECG
   calibration drift. Covers galvanic cell testing, firmware
   updates, and IEC 62353 compliance."

3. NABH Biomedical Audit Preparation
   Domain: NABH Compliance
   Modules: 8 · Duration: 96 mins · Difficulty: Intermediate
   Price: ₹999
   POPULAR badge
   Instructor: Dr. Neha Kulkarni — Hospital Ops Manager
   Enrolled: 521 · Rating: 4.7
   Description: "Complete NABH biomedical audit checklist,
   documentation templates, and mock audit simulation."

4. AI-Based Fault Prediction for Medical Devices
   Domain: AI in Health
   Modules: 5 · Duration: 65 mins · Difficulty: Advanced
   Price: ₹799
   NEW badge
   ⊕ From Colab: "AI fault prediction for infusion pumps"
   Instructor: Devansh Raj — Health AI Architect
   Enrolled: 94 · Rating: 4.6
   Description: "Practical ML model design for predicting
   infusion pump and ventilator failures using telemetry data."

5. OT Equipment Handover Digital Protocol
   Domain: Clinical Workflow
   Modules: 3 · Duration: 38 mins · Difficulty: Beginner
   Price: FREE
   ⊕ From Colab: "OT equipment handover digital workflow"
   Instructor: Dr. Ritu Sharma — OT Manager
   Enrolled: 268 · Rating: 4.5

6. Electrical Safety Testing — IEC 62353
   Domain: Device Calibration
   Modules: 7 · Duration: 84 mins · Difficulty: Advanced
   Price: ₹699
   Instructor: Amit Kulkarni — Biomedical Engineer
   Enrolled: 156 · Rating: 4.8

7. Dialysis Machine Maintenance & Troubleshooting
   Domain: ICU Equipment
   Modules: 5 · Duration: 60 mins · Difficulty: Intermediate
   Price: ₹499
   Instructor: Priya Krishnan
   Enrolled: 203 · Rating: 4.7

8. Hospital Biomedical Department Setup — SOP Kit
   Domain: Hospital Ops
   Modules: 6 · Duration: 72 mins · Difficulty: Beginner
   Price: ₹1,299
   POPULAR badge
   Instructor: Dr. Neha Kulkarni
   Enrolled: 389 · Rating: 4.9

---

### SECTION 2 — LEARNING PATHS

Heading: "Structured Learning Paths"
Subheading: "Go from beginner to expert in your domain"

3 path cards (full width, horizontal layout):

Path 1 — Biomedical Engineer Foundation
  Icon: 🔬 on violet bg
  Level: Beginner → Intermediate
  Courses: 6 · Duration: 7.2 hours · Price: ₹1,999 (save 40%)
  Includes: Electrical Safety · NABH Basics · PM Protocols ·
            Equipment Documentation · Calibration Fundamentals
  "Start Path →" button

Path 2 — Clinical Equipment Specialist
  Icon: 🏥 on cyan bg
  Level: Intermediate → Advanced
  Courses: 8 · Duration: 11.5 hours · Price: ₹3,499 (save 45%)
  Includes: ECG/Ventilator Deep Dive · ICU Equipment ·
            RCA Methodology · AI Fault Prediction · NABH Advanced
  "Start Path →" button

Path 3 — Hospital Biomedical Department Head
  Icon: 👑 on gold bg
  Level: Advanced · Leadership
  Courses: 10 · Duration: 15 hours · Price: ₹5,999 (save 50%)
  Includes: All Specialist courses + Department Setup ·
            Budget Planning · Team Management · Audit Leadership
  Badge: "Most Complete" (violet)
  "Start Path →" button

---

### SECTION 3 — ⊕ COLAB → ACADEMY PIPELINE

Dark background (#0F172A)
Heading (white): "Real Problems. Real Solutions. Real Courses."
Subheading (muted): "How SunMedX Academy content is created"

4-step horizontal flow with connecting arrows:

Step 1 — Hospital posts Colab
  Icon: 🏥
  "A real clinical challenge posted with ⊕ recognition"

Step 2 — Community solves it
  Icon: 💡
  "Engineers collaborate, hypothesize, and deliver solutions"

Step 3 — Best solution selected
  Icon: ⊕ (green)
  "Owner awards ⊕ Colab recognition. Solution verified."

Step 4 — Becomes a course
  Icon: 🎓
  "SunMedX Academy team converts it into a precise module"

CTA below: "Have a solved Colab? Submit it for Academy →" (cyan link)

---

### SECTION 4 — SUPER DUPER ADMIN DASHBOARD
(visible only to superadmin role — check Firebase auth on load)

Heading: "🛡️ Super Duper Admin · Academy Control Center"
Badge: "SUPERADMIN ONLY" (red pill)

Tabs: Overview · Courses · Students · Revenue · WhatsApp · Colab Pipeline

OVERVIEW TAB:
Stat cards (2×2 grid):
- Total enrolled students: live from Firebase
- Total revenue ₹: live
- Active courses: count
- WhatsApp alerts sent today: from Brevo API

COURSES TAB:
Table: Course title · Enrolled · Revenue · Rating · Status · Actions
Actions per row:
  Edit · Feature · Unpublish · Delete · View on Graphy
"+ Add New Course" button (violet)
  → Form: Title · Domain · Graphy embed URL · Price ·
          Free/Paid toggle · Link to Colab (dropdown) ·
          Instructor · Description · Thumbnail upload

STUDENTS TAB:
Table: Name · Email · Courses enrolled · Last active · ⊕ Colabs · Actions
Search + filter by course, domain, date
Export CSV button

REVENUE TAB:
Monthly revenue chart (Chart.js bar)
Course-wise revenue breakdown
Razorpay + Stripe payment history table
Platform fee vs instructor payout split

WHATSAPP TAB:
(See File 2 — Brevo integration panel)
Send broadcast button
Template management
Alert log: who was notified, when, which event

COLAB PIPELINE TAB:
Table of solved Colabs eligible to become courses:
  Colab title · Domain · Solver · Solution quality score · Status
  Status options: Under Review · Approved · In Production · Published
  "Convert to Course" button → opens course creation form
  pre-filled with Colab data

---

### SECTION 5 — COURSE DETAIL PAGE

When a course card is clicked, show full detail view:

Header: Course title + domain badge + rating + enrollment
Instructor card: avatar + name + credential + LinkedIn link
Price card (sticky right sidebar on desktop):
  Price (large, gold)
  "Enroll Now" violet button (full width)
  "Try Free Preview" outline button
  What's included list:
    ✓ X video modules
    ✓ Downloadable PDF notes
    ✓ NABH-ready templates
    ✓ Certificate on completion
    ✓ WhatsApp progress alerts
    ✓ Lifetime access
  ⊕ Colab origin card (cyan tint):
    "This course was built from a real solved Colab"
    Link to original Colab workspace

Course content accordion:
  Module 1: [title] — [duration] — Preview available / Locked
  Module 2: [title] — [duration] — Locked
  (etc.)

Each module when unlocked:
  Graphy iframe embed (video player)
  Below video: Notes download · Quiz · Mark complete
  Progress: X of Y modules complete
  Next module button

Certificate section (bottom):
  "Complete all modules to earn your certificate"
  Preview of certificate with SunMedX Academy branding
  "Share to LinkedIn" button (pre-fills LinkedIn post)

---

### SECTION 6 — MY LEARNING DASHBOARD

Accessible after login (tab in navbar: "My Learning")

Greeting: "Good morning, [Name] 🔬"
Subtext: "Continue where you left off."

In Progress courses (progress bars):
  Course thumbnail + title + X% complete + "Continue →"

Completed courses:
  Course thumbnail + title + "Download Certificate" button

⊕ Colab Unlocks section:
  "These courses are unlocked by your ⊕ Colab wins:"
  List of courses unlocked by recognition earnings

Recommended for you:
  3 AI-matched course cards based on domain profile

WhatsApp status card:
  "📱 WhatsApp alerts: Active"
  "You'll be notified when new courses drop in your domain"
  Toggle on/off

---

### SECTION 7 — ABOUT ACADEMY + FOOTER

About section:
  "SunMedX Academy was born from a simple truth:
   the best biomedical education comes from solving
   real hospital problems — not textbook theory."

  "Every course here started as a live clinical challenge
   on SunMedX Colab. Real engineers. Real hospitals.
   Real solutions turned into precise, actionable modules."

Footer: same 4-column structure as main app
  Add: "🎓 SunMedX Academy · Powered by SunMedX Colab"

---

## FILE 2: whatsapp-brevo.js
## Brevo WhatsApp Integration — Full Implementation

```javascript
// ============================================
// SUNMEDX COLAB + ACADEMY — BREVO WHATSAPP
// ============================================
// Uses Brevo (formerly Sendinblue) WhatsApp API
// Triggered by Firebase Firestore events
// Works for both Colab and Academy events

const BREVO_CONFIG = {
  apiKey: 'YOUR_BREVO_API_KEY',
  apiUrl: 'https://api.brevo.com/v3',
  whatsappUrl: 'https://api.brevo.com/v3/whatsapp/sendMessage',
  senderNumber: 'YOUR_WHATSAPP_SENDER_NUMBER'
};

// ============================================
// WHATSAPP MESSAGE TEMPLATES
// Pre-approved Brevo template names
// ============================================
const WA_TEMPLATES = {

  // COLAB EVENTS
  colab_created: {
    templateName: 'sunmedx_colab_created',
    build: (data) => ({
      phoneNumber: data.userPhone,
      templateName: 'sunmedx_colab_created',
      templateLanguage: 'en',
      headerParameters: [`${data.colabTitle}`],
      bodyParameters: [
        data.userName,
        data.colabTitle,
        data.domain,
        `₹${data.recognitionAmount}`,
        data.deadline
      ]
    }),
    preview: (d) =>
      `🔬 *SunMedX Colab*\nHi ${d.userName}! Your Colab *"${d.colabTitle}"* is now live.\nDomain: ${d.domain}\n⊕ Recognition: ₹${d.recognitionAmount}\nDeadline: ${d.deadline}\n\nView your Colab 👉 sunmedxcolab.com`
  },

  hypothesis_added: {
    templateName: 'sunmedx_hypothesis_added',
    build: (data) => ({
      phoneNumber: data.ownerPhone,
      templateName: 'sunmedx_hypothesis_added',
      bodyParameters: [
        data.ownerName,
        data.contributorName,
        data.contributorRole,
        data.colabTitle,
        data.hypothesisPreview
      ]
    }),
    preview: (d) =>
      `💡 *New Hypothesis on your Colab*\nHi ${d.ownerName}!\n${d.contributorName} (${d.contributorRole}) posted a hypothesis on *"${d.colabTitle}"*:\n\n"${d.hypothesisPreview}..."\n\nView workspace 👉 sunmedxcolab.com`
  },

  contributor_joined: {
    templateName: 'sunmedx_contributor_joined',
    build: (data) => ({
      phoneNumber: data.ownerPhone,
      bodyParameters: [
        data.ownerName,
        data.contributorName,
        data.contributorRole,
        data.colabTitle
      ]
    }),
    preview: (d) =>
      `👥 *New Contributor Joined*\nHi ${d.ownerName}!\n${d.contributorName} (${d.contributorRole}) joined your Colab *"${d.colabTitle}"*\n\nView Colab 👉 sunmedxcolab.com`
  },

  deliverable_submitted: {
    templateName: 'sunmedx_deliverable_submitted',
    build: (data) => ({
      phoneNumber: data.ownerPhone,
      bodyParameters: [
        data.ownerName,
        data.contributorName,
        data.colabTitle,
        data.fileType,
        data.recognitionAmount
      ]
    }),
    preview: (d) =>
      `📄 *Deliverable Submitted!*\nHi ${d.ownerName}!\n${d.contributorName} submitted a deliverable for *"${d.colabTitle}"*\nFile type: ${d.fileType}\n⊕ Recognition at stake: ₹${d.recognitionAmount}\n\nReview & award 👉 sunmedxcolab.com`
  },

  colab_awarded: {
    templateName: 'sunmedx_colab_awarded',
    build: (data) => ({
      phoneNumber: data.contributorPhone,
      bodyParameters: [
        data.contributorName,
        data.colabTitle,
        `₹${data.recognitionAmount}`,
        data.ownerName
      ]
    }),
    preview: (d) =>
      `🏆 *⊕ Colab Awarded!*\nCongratulations ${d.contributorName}!\nYour solution for *"${d.colabTitle}"* has been accepted by ${d.ownerName}.\n\n💰 ⊕ Recognition: ₹${d.recognitionAmount}\n\nCheck your wallet 👉 sunmedxcolab.com/profile`
  },

  payout_processed: {
    templateName: 'sunmedx_payout_processed',
    build: (data) => ({
      phoneNumber: data.userPhone,
      bodyParameters: [
        data.userName,
        `₹${data.amount}`,
        data.bankName,
        data.utr
      ]
    }),
    preview: (d) =>
      `💰 *Payout Processed*\nHi ${d.userName}!\n₹${d.amount} has been transferred to your ${d.bankName} account.\nUTR: ${d.utr}\n\nView wallet 👉 sunmedxcolab.com/profile`
  },

  ai_solve_complete: {
    templateName: 'sunmedx_ai_solve_complete',
    build: (data) => ({
      phoneNumber: data.userPhone,
      bodyParameters: [
        data.userName,
        data.aiEngine,
        data.colabTitle,
        data.outputType
      ]
    }),
    preview: (d) =>
      `✨ *AI Analysis Ready*\nHi ${d.userName}!\n${d.aiEngine} has generated a ${d.outputType} for *"${d.colabTitle}"*\n\nView AI analysis 👉 sunmedxcolab.com`
  },

  // ACADEMY EVENTS
  academy_enrolled: {
    templateName: 'sunmedx_academy_enrolled',
    build: (data) => ({
      phoneNumber: data.userPhone,
      bodyParameters: [
        data.userName,
        data.courseName,
        data.moduleCount,
        data.duration,
        data.instructorName
      ]
    }),
    preview: (d) =>
      `🎓 *Enrolled in SunMedX Academy!*\nHi ${d.userName}!\nYou are enrolled in *"${d.courseName}"*\n📚 ${d.moduleCount} modules · ⏱ ${d.duration}\n👨‍🏫 Instructor: ${d.instructorName}\n\nStart learning 👉 sunmedxacademy.com`
  },

  course_module_reminder: {
    templateName: 'sunmedx_module_reminder',
    build: (data) => ({
      phoneNumber: data.userPhone,
      bodyParameters: [
        data.userName,
        data.courseName,
        data.completedModules,
        data.totalModules,
        data.nextModuleTitle
      ]
    }),
    preview: (d) =>
      `📚 *Continue Learning*\nHi ${d.userName}!\nYou have completed ${d.completedModules}/${d.totalModules} modules in *"${d.courseName}"*\n\nNext up: *${d.nextModuleTitle}*\n\nContinue 👉 sunmedxacademy.com`
  },

  certificate_ready: {
    templateName: 'sunmedx_certificate_ready',
    build: (data) => ({
      phoneNumber: data.userPhone,
      bodyParameters: [
        data.userName,
        data.courseName,
        data.certificateId
      ]
    }),
    preview: (d) =>
      `🏆 *Certificate Ready!*\nCongratulations ${d.userName}!\nYou have completed *"${d.courseName}"*\nYour certificate is ready to download.\nCertificate ID: ${d.certificateId}\n\nDownload & share 👉 sunmedxacademy.com`
  },

  new_course_alert: {
    templateName: 'sunmedx_new_course',
    build: (data) => ({
      phoneNumber: data.userPhone,
      bodyParameters: [
        data.userName,
        data.courseName,
        data.domain,
        data.price === 0 ? 'FREE' : `₹${data.price}`,
        data.instructorName
      ]
    }),
    preview: (d) =>
      `🆕 *New Course on SunMedX Academy*\nHi ${d.userName}!\nNew course in your domain *${d.domain}*:\n\n📖 *"${d.courseName}"*\n👨‍🏫 ${d.instructorName}\n💰 ${d.price === 0 ? 'FREE' : `₹${d.price}`}\n\nEnroll now 👉 sunmedxacademy.com`
  },

  superadmin_alert: {
    templateName: 'sunmedx_admin_alert',
    build: (data) => ({
      phoneNumber: data.adminPhone,
      bodyParameters: [
        data.alertType,
        data.details,
        data.timestamp
      ]
    }),
    preview: (d) =>
      `🛡️ *Super Duper Admin Alert*\nType: ${d.alertType}\nDetails: ${d.details}\nTime: ${d.timestamp}\n\nAdmin panel 👉 sunmedxcolab.com/admin`
  }
};

// ============================================
// CORE WHATSAPP SENDER
// ============================================
async function sendWhatsApp(templateKey, data) {
  const template = WA_TEMPLATES[templateKey];
  if (!template) {
    console.error(`Unknown template: ${templateKey}`);
    return;
  }

  // Check user WhatsApp opt-in from Firestore
  const userDoc = await db.collection('users')
    .doc(data.userId).get();
  const userData = userDoc.data();

  if (!userData?.whatsappOptIn) {
    console.log(`User ${data.userId} not opted in to WhatsApp`);
    return;
  }

  if (!userData?.phone) {
    console.log(`User ${data.userId} has no phone number`);
    return;
  }

  data.userPhone = formatPhone(userData.phone);

  const payload = template.build(data);

  try {
    const response = await fetch(BREVO_CONFIG.whatsappUrl, {
      method: 'POST',
      headers: {
        'api-key': BREVO_CONFIG.apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        ...payload,
        senderNumber: BREVO_CONFIG.senderNumber
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message);
    }

    // Log to Firestore for admin dashboard
    await logWhatsAppAlert(templateKey, data, 'sent');
    return true;

  } catch (error) {
    console.error('WhatsApp send failed:', error);
    await logWhatsAppAlert(templateKey, data, 'failed', error.message);
    return false;
  }
}

// ============================================
// PHONE FORMATTER (Indian + International)
// ============================================
function formatPhone(phone) {
  phone = phone.replace(/\D/g, '');
  if (phone.startsWith('0')) phone = phone.slice(1);
  if (phone.length === 10) phone = '91' + phone;
  if (!phone.startsWith('+')) phone = '+' + phone;
  return phone;
}

// ============================================
// FIREBASE FIRESTORE TRIGGERS
// Real-time listeners that fire WhatsApp alerts
// ============================================
function initWhatsAppTriggers() {

  // 1. New Colab created
  db.collection('colabs').onSnapshot(snapshot => {
    snapshot.docChanges().forEach(async change => {
      if (change.type === 'added') {
        const colab = change.doc.data();
        await sendWhatsApp('colab_created', {
          userId: colab.ownerId,
          colabTitle: colab.title,
          domain: colab.domain,
          recognitionAmount: colab.recognitionAmount,
          deadline: formatDate(colab.deadline)
        });

        // Also notify all users in same domain
        await notifyDomainSubscribers(colab.domain, {
          colabTitle: colab.title,
          recognitionAmount: colab.recognitionAmount
        });
      }
    });
  });

  // 2. New hypothesis added
  db.collectionGroup('hypotheses').onSnapshot(snapshot => {
    snapshot.docChanges().forEach(async change => {
      if (change.type === 'added') {
        const hypothesis = change.doc.data();
        if (hypothesis.isAI) return; // Don't notify for AI hypotheses
        const colabId = change.doc.ref.parent.parent.id;
        const colab = await getColab(colabId);

        await sendWhatsApp('hypothesis_added', {
          userId: colab.ownerId,
          ownerName: colab.ownerName,
          ownerPhone: null,
          contributorName: hypothesis.authorName,
          contributorRole: hypothesis.authorRole,
          colabTitle: colab.title,
          hypothesisPreview: hypothesis.content.substring(0, 80)
        });
      }
    });
  });

  // 3. Deliverable submitted
  db.collectionGroup('deliverables').onSnapshot(snapshot => {
    snapshot.docChanges().forEach(async change => {
      if (change.type === 'added') {
        const deliverable = change.doc.data();
        const colabId = change.doc.ref.parent.parent.id;
        const colab = await getColab(colabId);

        await sendWhatsApp('deliverable_submitted', {
          userId: colab.ownerId,
          ownerName: colab.ownerName,
          contributorName: deliverable.authorName,
          colabTitle: colab.title,
          fileType: deliverable.fileType || 'Document',
          recognitionAmount: colab.recognitionAmount
        });
      }
    });
  });

  // 4. ⊕ Colab awarded
  db.collection('colabs').onSnapshot(snapshot => {
    snapshot.docChanges().forEach(async change => {
      if (change.type === 'modified') {
        const colab = change.doc.data();
        const prev = change.doc._document?.previousValue;
        if (colab.status === 'closed' && colab.winnerId) {
          // Award notification to winner
          await sendWhatsApp('colab_awarded', {
            userId: colab.winnerId,
            contributorName: colab.winnerName,
            colabTitle: colab.title,
            recognitionAmount: colab.recognitionAmount,
            ownerName: colab.ownerName
          });

          // Super Duper Admin notification
          await sendWhatsApp('superadmin_alert', {
            userId: 'superadmin_uid',
            adminPhone: 'ADMIN_PHONE',
            alertType: '⊕ Colab Awarded',
            details: `₹${colab.recognitionAmount} awarded for "${colab.title}"`,
            timestamp: new Date().toLocaleString('en-IN')
          });
        }
      }
    });
  });

  // 5. Academy enrollment
  db.collection('enrollments').onSnapshot(snapshot => {
    snapshot.docChanges().forEach(async change => {
      if (change.type === 'added') {
        const enrollment = change.doc.data();
        const course = await getCourse(enrollment.courseId);

        await sendWhatsApp('academy_enrolled', {
          userId: enrollment.userId,
          userName: enrollment.userName,
          courseName: course.title,
          moduleCount: course.moduleCount,
          duration: course.duration,
          instructorName: course.instructorName
        });
      }
    });
  });

  // 6. Certificate earned
  db.collection('certificates').onSnapshot(snapshot => {
    snapshot.docChanges().forEach(async change => {
      if (change.type === 'added') {
        const cert = change.doc.data();
        await sendWhatsApp('certificate_ready', {
          userId: cert.userId,
          userName: cert.userName,
          courseName: cert.courseName,
          certificateId: cert.id
        });
      }
    });
  });
}

// ============================================
// DOMAIN SUBSCRIBER NOTIFICATIONS
// Notify all users who opted in for a domain
// ============================================
async function notifyDomainSubscribers(domain, colabData) {
  const subscribers = await db.collection('users')
    .where('domains', 'array-contains', domain)
    .where('whatsappOptIn', '==', true)
    .where('notifyNewColabs', '==', true)
    .get();

  const promises = subscribers.docs.map(doc => {
    const user = doc.data();
    return sendWhatsApp('new_course_alert', {
      userId: doc.id,
      userName: user.name,
      ...colabData
    });
  });

  await Promise.allSettled(promises);
}

// ============================================
// WHATSAPP OPT-IN MANAGEMENT
// ============================================
function WhatsAppOptInCard() {
  return `
  <div class="whatsapp-optin-card" style="
    background: #dcfce7;
    border: 1px solid #86efac;
    border-radius: 12px;
    padding: 1rem 1.25rem;
    margin: 1rem 0;
  ">
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">
      <span style="font-size:24px">💬</span>
      <strong style="color:#14532d">WhatsApp Alerts</strong>
    </div>
    <p style="font-size:13px;color:#166534;margin:0 0 12px">
      Get instant WhatsApp notifications for ⊕ Colab updates,
      new hypotheses, awards, and Academy courses.
    </p>
    <div style="display:flex;gap:8px;align-items:center">
      <input type="tel" id="wa-phone"
        placeholder="+91 98765 43210"
        style="flex:1;padding:8px 12px;border-radius:8px;
               border:1px solid #86efac;font-size:14px"/>
      <button onclick="enableWhatsApp()"
        style="padding:8px 16px;background:#16a34a;color:white;
               border:none;border-radius:8px;font-weight:600;
               cursor:pointer;font-size:14px">
        Enable
      </button>
    </div>
    <p style="font-size:11px;color:#166534;margin:8px 0 0">
      🔒 We never share your number. Opt out anytime from Profile settings.
    </p>
  </div>`;
}

async function enableWhatsApp() {
  const phone = document.getElementById('wa-phone').value;
  if (!phone || phone.length < 10) {
    showToast('Please enter a valid phone number', 'error');
    return;
  }

  const user = auth.currentUser;
  if (!user) {
    showToast('Please sign in first', 'error');
    return;
  }

  await db.collection('users').doc(user.uid).update({
    phone: phone,
    whatsappOptIn: true,
    notifyNewColabs: true,
    notifyHypotheses: true,
    notifyAwards: true,
    notifyAcademy: true,
    whatsappOptInDate: firebase.firestore.FieldValue.serverTimestamp()
  });

  // Send welcome message
  await sendWhatsApp('superadmin_alert', {
    userId: user.uid,
    alertType: '👋 Welcome to SunMedX WhatsApp',
    details: 'You will now receive alerts for Colabs, awards, and Academy.',
    timestamp: new Date().toLocaleString('en-IN')
  });

  showToast('WhatsApp alerts enabled! 💬', 'success');
}

// ============================================
// ADMIN BROADCAST — Super Duper Admin only
// ============================================
async function sendBroadcast(message, targetGroup) {
  // targetGroup: 'all' | 'contributors' | 'owners' |
  //              'academy_students' | 'domain:{name}'

  let query = db.collection('users')
    .where('whatsappOptIn', '==', true);

  if (targetGroup.startsWith('domain:')) {
    const domain = targetGroup.split(':')[1];
    query = query.where('domains', 'array-contains', domain);
  } else if (targetGroup === 'contributors') {
    query = query.where('role', '==', 'contributor');
  } else if (targetGroup === 'owners') {
    query = query.where('role', '==', 'owner');
  }

  const users = await query.get();

  // Batch send with rate limiting (1 per 100ms)
  for (let i = 0; i < users.docs.length; i++) {
    const user = users.docs[i].data();
    await fetch(BREVO_CONFIG.whatsappUrl, {
      method: 'POST',
      headers: {
        'api-key': BREVO_CONFIG.apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        phoneNumber: formatPhone(user.phone),
        senderNumber: BREVO_CONFIG.senderNumber,
        text: `🔬 *SunMedX Colab*\n\n${message}\n\nsunmedxcolab.com`
      })
    });
    await new Promise(r => setTimeout(r, 100)); // rate limit
  }

  await logBroadcast(message, targetGroup, users.docs.length);
  showToast(`Broadcast sent to ${users.docs.length} users! 💬`, 'success');
}

// ============================================
// WHATSAPP ALERT LOG
// ============================================
async function logWhatsAppAlert(templateKey, data, status, error = null) {
  await db.collection('whatsapp_logs').add({
    template: templateKey,
    userId: data.userId || null,
    status: status,
    error: error,
    timestamp: firebase.firestore.FieldValue.serverTimestamp(),
    preview: WA_TEMPLATES[templateKey]?.preview(data)?.substring(0, 100)
  });
}

// Initialize all triggers when app loads
document.addEventListener('DOMContentLoaded', () => {
  auth.onAuthStateChanged(user => {
    if (user) initWhatsAppTriggers();
  });
});
```

---

## FILE 3: academy-admin-panel (addition to admin.html)

Add "Academy" tab to existing Super Duper Admin console:

ACADEMY TAB contents:
- Course management table with Graphy embed URL column
- "Convert Colab to Course" pipeline panel
- Student progress overview
- Revenue by course chart
- WhatsApp broadcast panel:
  Target selector: All · Contributors · Owners · Academy Students · By Domain
  Message textarea (160 char limit shown)
  "Send WhatsApp Broadcast" button (green)
  Broadcast history table: message · sent to · count · date

GRAPHY INTEGRATION GUIDE (collapsible panel):
"How to connect your Graphy course:"
1. Publish course on your Graphy white-label platform
2. Go to course → Share → Get embed URL
3. Paste embed URL in "Add Course" form above
4. Students click module → Graphy video loads in iframe
5. Completion tracked via postMessage API
Note: Students never see Graphy branding — only SunMedX Academy

---

## OUTPUT FORMAT

Output these files completely:
1. /* ===== academy.html ===== */ — Full Academy SPA
2. /* ===== whatsapp-brevo.js ===== */ — Full WhatsApp integration
3. /* ===== academy-admin-addition.html ===== */ — Admin tab addition

No truncation. Every function implemented.
Every UI section complete.
Firebase + Brevo integration wired throughout.

## PROMPT END
