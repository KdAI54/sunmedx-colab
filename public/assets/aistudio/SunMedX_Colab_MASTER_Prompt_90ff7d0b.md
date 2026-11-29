# SunMedX Colab — MASTER Full-Stack Build Prompt
# For Google AI Studio (Gemini 2.5 Pro)
# Paste everything between PROMPT START and PROMPT END

---

## PROMPT START — COPY EVERYTHING BELOW THIS LINE

You are a senior full-stack developer and UI/UX designer building
**SunMedX Colab** — a production-ready collaborative bounty platform
for biomedical professionals in India.

Build a complete multi-file web application with full Firebase backend,
role-based access, Razorpay payments, and a setup wizard.

Output every file clearly labeled with its filename and path.

---

## PROJECT STRUCTURE

sunmedx-colab/
├── index.html              ← Main app (all screens SPA)
├── admin.html              ← Super Admin dashboard
├── setup-wizard.html       ← Onboarding & resource linking wizard
├── firebase-config.js      ← Firebase initialization
├── auth.js                 ← Authentication logic
├── db.js                   ← Firestore CRUD operations
├── roles.js                ← Role management & access control
├── payments.js             ← Razorpay integration & escrow logic
├── storage.js              ← Firebase Storage file uploads
├── notifications.js        ← Real-time Firestore listeners
├── styles.css              ← Global design system
└── firestore.rules         ← Security rules for all collections

---

## BRAND & DESIGN SYSTEM

### Colors
--color-primary: #0F172A        /* deep slate — main brand */
--color-primary-light: #1E293B  /* sidebar, cards */
--color-accent: #06B6D4         /* cyan — medical tech feel */
--color-accent-dark: #0891B2    /* cyan hover */
--color-gold: #F4A724           /* amber — bounties & money ONLY */
--color-success: #10B981        /* green — open status, earned */
--color-danger: #EF4444         /* red — errors, closed */
--color-warning: #F59E0B        /* amber — in progress */
--color-bg: #F0F4F8             /* blue-tinted canvas */
--color-card: #FFFFFF           /* card background */
--color-border: #E2E8F0         /* subtle borders */
--color-text: #0F172A           /* primary text */
--color-muted: #64748B          /* secondary text */

### Typography
Font: Inter (Google Fonts)
Headings: font-weight 700, color var(--color-text)
Body: font-weight 400, 15px, line-height 1.6
Labels: font-weight 500, 13px, color var(--color-muted)

### Component rules
Cards: border-radius 12px, box-shadow 0 1px 3px rgba(0,0,0,0.08),
       border-left: 3px solid var(--color-accent) on featured cards
Buttons: border-radius 8px, font-weight 600, padding 10px 20px
Primary button: background var(--color-accent), color white
Gold button: background var(--color-gold), color white (bounty actions only)
Sidebar: background var(--color-primary), text white
Active nav item: background rgba(6,182,212,0.15), color var(--color-accent),
                 border-left: 3px solid var(--color-accent)
Inputs: border 1.5px solid var(--color-border), border-radius 8px,
        focus border-color var(--color-accent)
Status dots: Open=green, In Progress=amber, Closed=red
Bounty badge: background #FEF3C7, color #92400E, font-weight 700

---

## FILE 1: firebase-config.js

Initialize Firebase with these services.
Use placeholder config — user will replace with their own keys.

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "sunmedx-colab.firebaseapp.com",
  projectId: "sunmedx-colab",
  storageBucket: "sunmedx-colab.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// Initialize
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();
const storage = firebase.storage();
```

---

## FILE 2: firestore.rules

Write complete Firestore security rules for these collections:

### Collections & rules:

**users/{userId}**
- read: authenticated users can read any profile
- write: only the user themselves OR superadmin

**colabs/{colabId}**
- read: any authenticated user
- create: authenticated users with role contributor/owner/orgadmin/superadmin
- update: colab owner OR superadmin OR orgadmin
- delete: superadmin only

**colabs/{colabId}/hypotheses/{id}**
- read: authenticated users
- create: authenticated users (not the colab owner — no self-solving)
- update/delete: author OR superadmin

**colabs/{colabId}/insights/{id}**
- read/create: authenticated users
- update/delete: author OR superadmin

**colabs/{colabId}/deliverables/{id}**
- read: colab owner + deliverable author + superadmin
- create: authenticated users (not colab owner)
- update: superadmin only (status changes)

**payments/{paymentId}**
- read: payer OR payee OR superadmin
- write: superadmin only (via Cloud Functions in production)

**organizations/{orgId}**
- read: members of that org OR superadmin
- write: orgadmin of that org OR superadmin

**notifications/{userId}/items/{id}**
- read/write: that user only

**platform_config/{docId}**
- read: authenticated users
- write: superadmin only

---

## FILE 3: auth.js

Implement these functions:

```javascript
// signInWithGoogle()
// signInWithEmail(email, password)
// registerWithEmail(email, password, displayName, role)
// signOut()
// getCurrentUser() → returns user object with role
// onAuthChange(callback) → listens for auth state

// After login, fetch user role from users/{uid}.role
// Store role in sessionStorage for fast access
// Redirect based on role:
//   superadmin → admin.html
//   first time user → setup-wizard.html
//   returning user → index.html
```

---

## FILE 4: roles.js

Define and enforce 5 roles:

```javascript
const ROLES = {
  SUPERADMIN: 'superadmin',    // You — full platform control
  ORG_ADMIN: 'orgadmin',       // Hospital/clinic manager
  OWNER: 'owner',              // Posts Colabs, releases bounties
  CONTRIBUTOR: 'contributor',  // Solves Colabs, earns bounties
  VALIDATOR: 'validator'       // Peer reviews, earns review fee
};

// hasPermission(role, action) → boolean
// Actions: CREATE_COLAB, DELETE_COLAB, RELEASE_BOUNTY,
//          MANAGE_USERS, VIEW_ADMIN, CONFIGURE_ORG,
//          SUBMIT_DELIVERABLE, VALIDATE_SUBMISSION,
//          MANAGE_PLATFORM, LINK_RESOURCES

// Role permission matrix:
// superadmin: ALL permissions
// orgadmin: CREATE_COLAB, MANAGE_USERS (own org), CONFIGURE_ORG, VIEW_ADMIN (own org)
// owner: CREATE_COLAB, RELEASE_BOUNTY
// contributor: SUBMIT_DELIVERABLE
// validator: VALIDATE_SUBMISSION

// enforceRole(requiredRole) → throws error if insufficient
// getRoleLabel(role) → human readable with badge color
// canUserDoAction(uid, action) → async, checks Firestore
```

---

## FILE 5: db.js

Complete Firestore CRUD with these functions:

### Colabs
```javascript
createColab(data)         // adds to colabs collection, sets status:'open'
getColabs(filters)        // supports filter by status, domain, userId
getColab(colabId)         // single colab with all subcollections
updateColab(colabId, data)
deleteColab(colabId)      // superadmin only
closeColab(colabId)       // sets status:'closed'
searchColabs(query)       // searches title + description
```

### Hypotheses & Insights
```javascript
addHypothesis(colabId, text, authorId)
upvoteHypothesis(colabId, hypothesisId, userId)
addInsight(colabId, data)  // data: {text, link, type}
```

### Deliverables
```javascript
submitDeliverable(colabId, {fileUrl, description, authorId})
acceptDeliverable(colabId, deliverableId)  // triggers bounty release
rejectDeliverable(colabId, deliverableId, reason)
```

### Users & Orgs
```javascript
createUser(uid, {name, email, role, orgId})
updateUserRole(uid, newRole)   // superadmin only
getUser(uid)
getOrgMembers(orgId)
createOrg(data)
linkResourceToOrg(orgId, resourceType, resourceUrl)
// resourceType: 'bme_portal'|'funnel_autopilot'|'ai_clinic'|'biomed_agent'
```

### Notifications
```javascript
sendNotification(userId, {title, body, type, colabId})
// types: hypothesis_added, bounty_released, contributor_joined,
//        deliverable_submitted, colab_accepted, payment_received
getNotifications(userId)
markAllRead(userId)
```

---

## FILE 6: payments.js

Razorpay integration with escrow logic:

```javascript
// Load Razorpay script dynamically
// const RAZORPAY_KEY = 'rzp_test_YOUR_KEY_HERE'
// const PLATFORM_FEE_PERCENT = 12  // 12% platform fee

// initiateBountyDeposit(colabId, amount, ownerId)
//   → opens Razorpay checkout
//   → on success: saves payment to payments collection
//   → sets colab.bountyStatus = 'escrowed'
//   → sends notification to contributors

// calculateFees(grossAmount)
//   → returns { gross, platformFee, validatorFee, contributorPayout }
//   → platformFee = 12%, validatorFee = 5%, contributorPayout = 83%

// releaseBounty(colabId, deliverableId, contributorId)
//   → verifies bountyStatus = 'escrowed'
//   → creates payout record in Firestore
//   → updates colab status to 'closed'
//   → sends notifications to contributor and validators
//   → NOTE: actual bank transfer needs Razorpay Payout API (backend)
//   → for MVP: mark as 'payout_pending', admin processes manually

// getEarnings(userId)
//   → total earned, pending, withdrawn

// Wallet UI component:
//   shows balance, recent transactions, withdraw button
```

---

## FILE 7: storage.js

Firebase Storage for deliverable uploads:

```javascript
// uploadDeliverable(colabId, file, userId)
//   → uploads to colabs/{colabId}/deliverables/{filename}
//   → shows progress bar during upload
//   → returns download URL

// uploadProfilePhoto(userId, file)
//   → uploads to users/{userId}/avatar

// Allowed file types: PDF, DOCX, XLSX, PNG, JPG, MP4, ZIP
// Max file size: 25MB
// Show file type icon based on extension
```

---

## FILE 8: notifications.js

Real-time Firestore listeners:

```javascript
// listenToNotifications(userId, callback)
//   → real-time listener on notifications/{userId}/items
//   → updates badge count in sidebar instantly

// listenToColab(colabId, callback)
//   → real-time listener on a single colab workspace
//   → updates hypotheses, insights, deliverables live
//   → no page refresh needed

// listenToFeed(filters, callback)
//   → real-time listener on colabs collection
//   → new Colabs appear in feed instantly
```

---

## FILE 9: index.html — Main App

Single-page app with these screens toggled by JS.
Import all JS files and Firebase CDN scripts.

### Layout
- Left sidebar (260px desktop, hidden mobile)
- Main content area (flex-grow)
- Bottom tab bar (mobile only)

### Sidebar contents
- SunMedX Colab logo (white text on dark bg)
- "+ New Colab" primary button (cyan)
- Nav items: Home, New Colab, Alerts (badge), Profile, 
  Admin Panel (superadmin/orgadmin only)
- Bottom: Light/Dark theme toggle, user avatar + name + role badge

### SCREEN 1: Home Feed
Hero banner (gradient: #0F172A to #1E3A5F):
- "SunMedX Biomedical Network" label in cyan
- H1: "Start a Colab. Solve together. Earn bounties."
- Subtext: "Where biomedical minds meet, solve, and earn."
- 3 stat cards: Active Bounty Pool (₹) | Open Colabs | Contributors
- "+ New Colab" gold button

Filter bar: All | Open | In Progress | Closed | My Colabs + search input

Colab cards grid (2 col desktop, 1 col mobile):
Each card:
- Domain badge (cyan) + Creator label + Status dot
- Title (bold 16px)
- Description (2 lines, muted, 13px)
- Bounty badge (gold background) + Deadline chip
- Contributors avatars row (initials circles)
- "Open Colab →" outline button
- Left border accent: green=open, amber=in-progress, red=closed
- Load from Firestore in real-time
- Empty state: "No Colabs yet. Be the first to start one!" with SVG illustration

### SCREEN 2: Create Colab (3-step wizard)
Progress bar showing Step 1/2/3

Step 1 — Problem Statement:
- Input: Colab title (required, max 100 chars, char counter)
- Dropdown: Domain (Biomedical Maintenance / Device Calibration /
  Clinical Workflow / Hospital Ops / Medical Devices /
  AI in Health / Sterilization / Radiology / Lab Equipment)
- Textarea: Problem description (required, min 50 chars)
- Tags input: comma-separated keywords
- File attach: "Attach reference document" (PDF/image, optional)
- Validate before Next

Step 2 — Bounty & Terms:
- Bounty amount: ₹ input (min ₹500, max ₹1,00,000)
- Live fee calculator showing:
  → You deposit: ₹X
  → Platform fee (12%): ₹X
  → Validator fee (5%): ₹X  
  → Contributor earns: ₹X (83%)
- Deadline: date picker (min 3 days from today)
- Deliverable criteria: textarea "What does a good solution look like?"
- Toggle: Allow team collaboration
- Toggle: Require NDA from contributors
- Validate before Next

Step 3 — Review & Pay:
- Full summary card of all inputs
- "Pay & Publish Colab" gold button → triggers Razorpay
- "Save as Draft" secondary button (saves without payment)
- On payment success: save to Firestore, show success screen,
  redirect to new Colab workspace

### SCREEN 3: Colab Workspace
Header: Title + Status badge + Bounty badge + Share button

4 tabs: Problem | Hypotheses | Insights | Deliverables

Problem tab:
- Full problem statement card
- Owner info + contact button
- Deadline countdown timer (days:hours:minutes)
- Tags row
- "Join this Colab" button (contributor role)
- Attached reference document link

Hypotheses tab:
- Textarea + "Post Hypothesis" button
- Real-time list of hypotheses cards:
  - Author avatar + name + role + timestamp
  - Hypothesis text
  - Upvote button with count
  - Reply button
  - Delete (own or superadmin)
- Sort: Latest | Most Upvoted
- Empty state: "No hypotheses yet. Share your approach!"

Insights tab:
- Input row: text + URL link + type selector (Data/Protocol/Research/Tool)
- "+ Add Insight" button
- Insight cards: type icon + text + link preview + author + timestamp
- Empty state: "No insights yet. Add references or data points!"

Deliverables tab (visible to contributors):
- Upload zone: drag-and-drop area with dashed border
  "Drop your deliverable here or click to browse"
  File types: PDF, DOCX, ZIP, Images — max 25MB
  Progress bar during upload
- Submitted deliverables list:
  - File name + type icon + size
  - Description text
  - Author + timestamp
  - Status badge: Pending Review / Accepted / Rejected
  For colab owner: "Accept & Release Bounty ₹X" green button
                   "Request Revision" button
  On accept: triggers releaseBounty(), shows confetti animation,
             sends notification to contributor

### SCREEN 4: Profile
- Large avatar circle (initials, cyan background)
- Name + title + location
- Role badge (colored by role)
- 4 stat cards: Colabs Created | Colabs Solved | Total Earned ₹ | Reputation Score
- Reputation badge: "Top Solver 🏆" / "Rising Star ⭐" / "Validator Pro ✓"
- Wallet section:
  - Available balance: ₹X
  - Pending payouts: ₹X
  - "Withdraw" button (opens bank details modal)
  - Recent transactions list (5 items)
- Recent Colabs tabs: Created | Contributed | Validated
- Edit Profile button → modal with name, title, location, bio, skills tags
- My Organizations section (shows linked orgs)

### SCREEN 5: Alerts
- Header "Activity & Alerts" + "Mark all read" button
- Unread count badge
- Notification items (real-time from Firestore):
  Each item: icon (by type) + title (bold if unread) + description +
             timestamp + "Click to open Colab" link
  Types with icons:
  💡 hypothesis_added → lightbulb icon, purple tint
  💰 bounty_released → dollar icon, green tint  
  👥 contributor_joined → people icon, blue tint
  📄 deliverable_submitted → file icon, amber tint
  ✅ colab_accepted → check icon, green tint
  ❌ colab_rejected → x icon, red tint
- Empty state: "You're all caught up! 🎉"

---

## FILE 10: admin.html — Super Admin Dashboard

Accessible only to superadmin role (check on load, redirect if not).

### Sidebar
Same brand as main app + "Super Admin" red badge

### Admin screens:

**Dashboard (home)**
Stats overview cards:
- Total Users | Active Colabs | Total Bounty Volume ₹ | Platform Revenue ₹
- Charts: Colabs by domain (bar) | New users over time (line) | 
  Revenue by month (bar) — use Chart.js CDN
- Recent activity feed

**User Management**
- Table: Name | Email | Role | Org | Joined | Status | Actions
- Actions: Change Role dropdown | Suspend | Delete
- Filter by role, org, status
- Search by name/email
- Bulk actions: suspend selected, export CSV

**Colab Management**
- Table: Title | Domain | Owner | Bounty | Status | Created | Actions
- Actions: View | Edit | Suspend | Delete | Feature (pin to top)
- Filter by status, domain, date range
- Dispute resolution panel: flag + notes + resolution

**Organization Management**
- Table: Org Name | Type | Admin | Members | Colabs | Created
- Actions: View | Edit | Suspend | Link Resources
- Create new org button
- Assign org admin

**Payment Management**
- Table: Colab | From | To | Amount | Fee | Status | Date
- Filter: All | Pending | Completed | Disputed
- Manual payout trigger button (for MVP)
- Revenue summary: Gross | Platform fee | Net

**Platform Config**
- Maintenance mode toggle
- Platform fee percentage (editable, default 12%)
- Validator fee percentage (editable, default 5%)
- Minimum bounty amount (default ₹500)
- Featured domains list (editable)
- Email notification templates
- Announcement banner (shows at top of main app)

---

## FILE 11: setup-wizard.html — Onboarding & Resource Linking

5-step wizard shown to new users on first login
AND accessible from admin for linking SunMedX resources.

Progress bar: Step 1 → 2 → 3 → 4 → 5

**Step 1 — Welcome & Role**
- Welcome: "Welcome to SunMedX Colab 🔬"
- Subtext: "Let's set up your profile in 2 minutes."
- Name input (pre-filled from auth)
- Professional title (e.g. "Senior Biomedical Engineer")
- Location (city, hospital/clinic name)
- Select your role:
  - 🏥 Problem Owner — I have challenges that need solving
  - 🔧 Contributor — I want to solve problems and earn
  - ✓ Validator — I want to review and validate solutions
  - 🏢 Org Admin — I manage a hospital/clinic team
  (superadmin assigned separately, never from wizard)

**Step 2 — Your Specialization**
- Domain expertise (multi-select chips):
  Biomedical Maintenance | Device Calibration | Clinical Engineering |
  Sterilization | Radiology | ICU Equipment | OT Equipment |
  Lab Instruments | Hospital IT | Medical Devices | AI in Health
- Years of experience dropdown
- Current hospital/clinic (optional)
- Upload profile photo (Firebase Storage)

**Step 3 — Link SunMedX Resources** (key feature!)
Heading: "Connect your SunMedX ecosystem"
Subtext: "Link your existing SunMedX products for unified access."

Cards for each resource (toggle to enable + URL input):
🏥 SunMedX BME Portal
   "Your biomedical enterprise portal"
   Input: Portal URL | Access token (optional)
   Status: Connected ✓ | Not connected

⚡ SunMedX Funnel Autopilot  
   "Your marketing automation system"
   Input: Autopilot URL | API key (optional)

🤖 SunMedX Agentic Biomed
   "Your AI maintenance operations agent"
   Input: Agent URL | Webhook URL

🏨 SunMedX AI Clinic
   "Your AI clinic management system"
   Input: Clinic URL | Integration token

➕ Add custom resource
   Input: Resource name | URL | Type dropdown

Save all to organizations/{orgId}/linked_resources in Firestore
Show connection status indicator for each

**Step 4 — Organization Setup** (for orgadmin role only, skip for others)
- Organization / Hospital name
- Organization type: Hospital | Clinic | Diagnostic Centre |
  Biomedical Company | Research Institution | Other
- Logo upload (Firebase Storage)
- Brand color picker (for white-label)
- Primary admin email
- Number of team members
- "Invite team members" — textarea for email list

**Step 5 — Ready to Go!**
- Success animation (CSS confetti or checkmark animation)
- Summary of setup
- Quick start options:
  - "Create your first Colab →" (primary, gold button)
  - "Explore open Colabs →" (secondary)
  - "Go to Admin Panel →" (if orgadmin/superadmin)
- Tips carousel: 3 tips on how to get the most from SunMedX Colab

---

## FILE 12: styles.css

Complete CSS with:
- CSS custom properties for all colors (see brand section above)
- Dark mode: @media (prefers-color-scheme: dark) overrides
- Dark mode toggle class: body.dark-mode overrides same properties
- Responsive breakpoints: mobile (<768px), tablet (768-1024px), desktop (>1024px)
- Shimmer skeleton loading animation for cards
- Smooth screen transitions: fadeIn 200ms ease
- Toast notification component (bottom-right, auto-dismiss 4s)
- Modal overlay component
- Progress bar component
- File upload drag-and-drop zone styles
- Confetti animation (CSS keyframes) for bounty release
- Countdown timer display styles
- Wallet card styles

---

## TECHNICAL REQUIREMENTS

### Firebase CDN (use these exact versions)
```html
<script src="https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/9.23.0/firebase-auth-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/9.23.0/firebase-storage-compat.js"></script>
```

### Razorpay CDN
```html
<script src="https://checkout.razorpay.com/v1/checkout.js"></script>
```

### Chart.js (admin only)
```html
<script src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.0/chart.umd.min.js"></script>
```

### Google Fonts
```html
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
```

### No other external libraries — pure vanilla JS

### Error handling
- All Firestore calls wrapped in try/catch
- User-friendly toast messages for all errors
- Offline detection: show "You're offline" banner
- Loading states on all async operations
- Form validation with inline error messages (red, 13px, below input)

### Performance
- Firestore pagination: load 10 Colabs at a time, "Load more" button
- Lazy load Colab workspace tabs (only fetch data when tab is opened)
- Debounce search input (300ms)

### Security
- Check auth state on every page load
- Check role permissions before showing admin UI
- Sanitize all user inputs before saving to Firestore
- Never expose Razorpay secret key in frontend
  (note: payout API needs Cloud Functions — flag this in comments)

---

## SAMPLE DATA TO SEED

Create a seedData() function in db.js that populates:

4 Colabs (as defined in previous spec):
1. Ventilator PM checklist automation — ₹5,000 — Biomedical Maintenance
2. ECG calibration drift RCA — ₹3,500 — Device Calibration
3. OT equipment handover workflow — ₹2,500 — Clinical Workflow
4. AI fault prediction for infusion pumps — ₹8,000 — AI in Health

3 sample users:
- Dr. Aarav Mehta (superadmin, Senior Biomedical Engineer)
- Priya Krishnan (contributor, Clinical Engineer)
- Neha Kulkarni (owner, Hospital Ops Manager)

---

## OUTPUT FORMAT

Output each file with a clear header comment showing the filename.
Example:
/* ==================== firebase-config.js ==================== */

Output ALL files completely — do not truncate or summarize.
Every function must be fully implemented, not just stubbed.
Comments explaining key logic are welcome but keep code clean.

## PROMPT END — STOP COPYING HERE

---

## HOW TO USE THIS PROMPT

1. Go to aistudio.google.com
2. Select Gemini 2.5 Pro (not Flash — this needs Pro for complexity)
3. Set Max output tokens to MAXIMUM (1,048,576 if available)
4. Paste everything between PROMPT START and PROMPT END
5. Click Run and wait (may take 2-3 minutes)
6. Copy each file output into separate files in your project folder
7. Replace firebase-config.js values with your real Firebase project keys
8. Replace Razorpay key with your rzp_test_ key from razorpay.com
9. Deploy firestore.rules via Firebase CLI: firebase deploy --only firestore:rules
10. Push all files to GitHub
11. Connect GitHub repo to Cloudflare Pages → auto-deploy on every push

## AFTER YOU GET THE CODE

Share screenshots here and I will:
- Review and refine the UI
- Fix any Firebase connection issues  
- Help you deploy to Cloudflare
- Set up your custom domain sunmedxcolab.com
