# SunMedX Colab — Brevo Transactional Email Alerts
# Paste into Google AI Studio (Gemini 2.5 Pro)

---

## PROMPT START

You are a senior developer adding Brevo transactional email alerts
to SunMedX Colab and SunMedX Academy.

Replace ALL WhatsApp sending logic in whatsapp-brevo.js with
Brevo transactional email API calls.
Keep the same Firebase trigger structure — just change the
delivery channel from WhatsApp to email.

Output one complete file: email-alerts.js

---

## BREVO EMAIL API CONFIG

```javascript
const BREVO_CONFIG = {
  apiKey: 'YOUR_BREVO_API_KEY',
  apiUrl: 'https://api.brevo.com/v3/smtp/email',
  senderName: 'SunMedX Colab',
  senderEmail: 'noreply@sunmedx.com',
  replyTo: 'krishnadigitalai@gmail.com',
  adminEmail: 'krishnadigitalai@gmail.com',
  platformUrl: 'https://colab.sunmedx.com',
  academyUrl: 'https://academy.sunmedx.com'
};
```

---

## EMAIL DESIGN SYSTEM

Every email must be a beautiful self-contained HTML email.
Consistent header and footer across all emails.

### Master email wrapper:
```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width">
  <style>
    body { margin:0; padding:0; background:#F0F4F8;
           font-family: Inter, Arial, sans-serif; }
    .wrapper { max-width:600px; margin:0 auto;
               background:#ffffff; }
    .header { background:#0F172A; padding:24px 32px;
              text-align:center; }
    .header-logo { color:#06B6D4; font-size:22px;
                   font-weight:700; letter-spacing:-0.5px; }
    .header-sub { color:#94A3B8; font-size:12px;
                  margin-top:4px; }
    .body { padding:32px; }
    .footer { background:#F8FAFC; padding:20px 32px;
              text-align:center; border-top:1px solid #E2E8F0; }
    .footer-links { margin-bottom:8px; }
    .footer-links a { color:#64748B; font-size:12px;
                      text-decoration:none; margin:0 8px; }
    .footer-copy { color:#94A3B8; font-size:11px; }
    .btn { display:inline-block; padding:12px 28px;
           border-radius:8px; font-weight:600;
           font-size:14px; text-decoration:none;
           margin-top:20px; }
    .btn-primary { background:#06B6D4; color:#ffffff; }
    .btn-success { background:#10B981; color:#ffffff; }
    .btn-gold { background:#F4A724; color:#ffffff; }
    .btn-violet { background:#7C3AED; color:#ffffff; }
    .colab-card { background:#F8FAFC; border-left:4px solid #06B6D4;
                  border-radius:8px; padding:16px 20px;
                  margin:16px 0; }
    .recognition-badge { background:#FEF3C7; border:1px solid #F4A724;
                         border-radius:8px; padding:12px 16px;
                         margin:16px 0; text-align:center; }
    .recognition-amount { color:#92400E; font-size:28px;
                          font-weight:700; }
    .recognition-label { color:#78350F; font-size:13px; }
    .success-banner { background:#ECFDF5; border:1px solid #10B981;
                      border-radius:8px; padding:16px;
                      margin:16px 0; text-align:center; }
    .ai-banner { background:#EDE9FE; border:1px solid #7C3AED;
                 border-radius:8px; padding:16px; margin:16px 0; }
    .divider { border:none; border-top:1px solid #E2E8F0;
               margin:24px 0; }
    .meta-row { display:flex; gap:16px; margin:8px 0;
                font-size:13px; color:#64748B; }
    .meta-label { font-weight:500; color:#374151; }
    h2 { color:#0F172A; font-size:20px; margin:0 0 8px; }
    p { color:#374151; font-size:15px; line-height:1.7;
        margin:0 0 12px; }
    .muted { color:#64748B; font-size:13px; }
  </style>
</head>
<body>
  <div class="wrapper">
    <!-- HEADER -->
    <div class="header">
      <div class="header-logo">🔬 SunMedX Colab</div>
      <div class="header-sub">
        Clinical & Biomedical Engineering Network
      </div>
    </div>
    <!-- BODY — unique per template -->
    <!-- FOOTER -->
    <div class="footer">
      <div class="footer-links">
        <a href="{platformUrl}">Platform</a>
        <a href="{platformUrl}/legal#privacy">Privacy</a>
        <a href="{platformUrl}/legal#terms">Terms</a>
        <a href="{platformUrl}/profile">Unsubscribe</a>
      </div>
      <div class="footer-copy">
        © 2026 SunMedX Colab · Krishna Digital AI · Mumbai, India<br>
        You received this because you are a member of SunMedX Colab.
      </div>
    </div>
  </div>
</body>
</html>
```

---

## EMAIL TEMPLATES — 11 COMPLETE TEMPLATES

Build each as a function returning complete HTML string.

---

### Template 1: colab_created
Subject: "🔬 Your Colab is Live — {colabTitle}"
Recipient: Colab owner

Body:
- Greeting: "Hi {ownerName},"
- Success banner: "✅ Your Colab is now live and open for contributors!"
- Colab card showing:
  - Title (bold, large)
  - Domain badge (cyan pill)
  - ⊕ Recognition amount (gold badge, large)
  - Deadline date
  - Tags row
- Body text:
  "Your Colab has been published to the SunMedX biomedical network.
   Contributors can now browse, join, and submit hypotheses and
   deliverables. You will be notified as the community engages."
- Tips box (light blue bg):
  "💡 Tips for a great Colab:
   · Be specific in your acceptance criteria
   · Respond to hypotheses within 24 hours
   · Share your Colab link with your network"
- CTA button (cyan): "View Your Colab →"
- Share prompt: "Share with colleagues:"
  Link: {platformUrl}/colab/{colabId}

---

### Template 2: hypothesis_added
Subject: "💡 New Hypothesis on your Colab — {colabTitle}"
Recipient: Colab owner

Body:
- Greeting: "Hi {ownerName},"
- Intro: "A new hypothesis has been posted on your Colab."
- Contributor card:
  - Avatar circle (initials, cyan bg)
  - Name + role + timestamp
- Hypothesis preview box (light gray bg, italic):
  "{hypothesisPreview}..."
- Colab reference: "On your Colab: {colabTitle}"
- Body text:
  "Review this hypothesis and engage with the contributor.
   Early engagement encourages more contributions and
   leads to better deliverables."
- Two CTA buttons side by side:
  "View Hypothesis →" (cyan)
  "View All Hypotheses →" (outline)

---

### Template 3: contributor_joined
Subject: "👥 {contributorName} joined your Colab"
Recipient: Colab owner

Body:
- Greeting: "Hi {ownerName},"
- Intro: "A new contributor has joined your Colab."
- Contributor profile card:
  - Initials avatar (cyan)
  - Name (bold)
  - Role / specialization
  - Institution (if available)
- Colab reference card
- Body text:
  "Welcome {contributorName} to your Colab workspace.
   They can now post hypotheses, add insights, and
   submit deliverables for ⊕ Colab recognition."
- CTA: "View Colab Workspace →" (cyan)
- Running total: "Total contributors: {contributorCount}"

---

### Template 4: deliverable_submitted
Subject: "📄 Deliverable Ready for Review — {colabTitle}"
Recipient: Colab owner
Priority: HIGH (add X-Priority: 1 header)

Body:
- Greeting: "Hi {ownerName},"
- Urgent banner (amber bg):
  "⚡ Action Required — A deliverable awaits your review"
- Deliverable card:
  - File name + type icon
  - Submitted by: {contributorName} ({contributorRole})
  - Submitted: {timestamp}
  - Description preview
- Recognition reminder (gold badge):
  "⊕ {recognitionAmount} in escrow — ready to award"
- Acceptance criteria reminder box:
  "Your acceptance criteria:
   {acceptanceCriteria}"
- Body text:
  "Review the deliverable against your acceptance criteria.
   If it meets your requirements, award the ⊕ Colab recognition.
   If revisions are needed, you can request changes."
- Two prominent CTAs:
  "✅ Review & Award ⊕ Colab" (green, large)
  "Request Revision" (outline, smaller)
- Deadline reminder (if close):
  "⏰ Your Colab closes in {daysLeft} days"

---

### Template 5: colab_awarded — MOST IMPORTANT EMAIL
Subject: "🏆 ⊕ Colab Awarded! ₹{amount} Recognition Earned"
Recipient: Winning contributor
Design: Most celebratory, premium feel

Body:
- Special header override:
  Gradient background #0F172A to #064E3B
  Large ⊕ symbol in gold
  "COLAB AWARDED" in gold caps
- Greeting: "Congratulations, {contributorName}! 🎉"
- Success banner (green, large):
  "Your solution has been accepted by {ownerName}"
- Recognition card (premium gold styling):
  "⊕ Colab Recognition Awarded"
  Large amount: "₹{recognitionAmount}"
  Sub: "Direct solution award (83% of posted recognition)"
  Colab: "{colabTitle}"
  Awarded by: "{ownerName} · {ownerRole}"
  Date: {awardDate}
- Payout info box:
  "💰 Your payout of ₹{payoutAmount} will be processed
   within 7 working days to your registered bank account."
- Reputation update:
  "⭐ Your reputation score has increased!"
  "New score: {reputationScore}"
- Certificate prompt:
  "📜 Your ⊕ Colab achievement certificate is being generated.
   Share it on LinkedIn to showcase your expertise!"
- Two CTAs:
  "View Your ⊕ Colab" (gold)
  "Download Certificate" (outline gold)
- Encouragement:
  "Keep solving. Keep growing. The biomedical community
   needs your expertise. 🔬"

---

### Template 6: colab_not_won
Subject: "Your Colab submission — {colabTitle}"
Recipient: Non-winning contributors
Tone: Encouraging, not discouraging

Body:
- Greeting: "Hi {contributorName},"
- Gentle message:
  "Thank you for your contribution to '{colabTitle}'.
   The Colab owner has selected another solution for
   this challenge."
- Appreciation box:
  "Your hypothesis/insight contributed to the
   collective knowledge of the biomedical community.
   Every contribution makes the platform stronger."
- Reputation note:
  "⭐ Your reputation score has been updated for
   your participation."
- Next steps:
  "🔍 Explore more open Colabs matching your expertise:"
  3 suggested Colab links (same domain)
- CTA: "Find Your Next Colab →" (cyan)
- Motivational close:
  "The best biomedical engineers learn from every challenge.
   Your next ⊕ Colab win is waiting. 🔬"

---

### Template 7: payout_processed
Subject: "💰 ₹{amount} Payout Processed — SunMedX Colab"
Recipient: Contributor

Body:
- Greeting: "Hi {contributorName},"
- Success banner: "Your payout has been processed!"
- Transaction card:
  Amount: ₹{amount} (large, green)
  Bank: {bankName}
  UTR Reference: {utrNumber}
  Date: {processedDate}
  Status: Processed ✅
- Note:
  "Please allow 1-3 business days for the amount to
   reflect in your account depending on your bank."
- Wallet summary:
  Total earned: ₹{totalEarned}
  Total withdrawn: ₹{totalWithdrawn}
  Available balance: ₹{availableBalance}
- CTA: "View Wallet →" (green)

---

### Template 8: ai_solve_complete
Subject: "✨ AI Analysis Ready — {colabTitle}"
Recipient: User who triggered AI solve

Body:
- Greeting: "Hi {userName},"
- AI banner (violet bg):
  "✨ {aiEngine} has completed the analysis"
- Analysis summary card:
  Engine: {aiEngine} ({aiEngineName})
  Colab: {colabTitle}
  Output type: {outputType}
  Depth: {depth}
  Generated: {timestamp}
- Body text:
  "Your AI-generated {outputType} is now posted in the
   Colab workspace under Hypotheses. Review it, build on it,
   or use it as a starting point for your solution."
- Disclaimer box (amber tint):
  "⚠️ AI-generated content should be verified against
   clinical standards before use in a healthcare setting."
- CTA: "View AI Analysis →" (violet)

---

### Template 9: academy_enrolled
Subject: "🎓 Enrolled! Welcome to {courseName}"
Recipient: New student
Brand: Academy (violet theme)

Body:
- Special header:
  Background: #1E1B4B (dark violet)
  Logo: 🎓 SunMedX Academy
- Greeting: "Hi {studentName}, welcome aboard! 🎓"
- Course card (violet left border):
  Course title (bold, large)
  Instructor: {instructorName}
  Modules: {moduleCount} · Duration: {duration}
  Difficulty badge
  ⊕ From Colab badge (if applicable)
- Getting started box:
  "📚 Module 1: {firstModuleTitle}
   Duration: {firstModuleDuration}
   Ready to start →"
- Features reminder:
  ✓ Lifetime access to all modules
  ✓ Downloadable PDF notes
  ✓ Certificate on completion
  ✓ Email progress reminders
- CTA: "Start Learning Now →" (violet)
- Note: "Already a SunMedX Colab member?
         Your login works on Academy too."

---

### Template 10: certificate_ready
Subject: "🏆 Your Certificate is Ready — {courseName}"
Recipient: Course completer
Design: Premium, shareable

Body:
- Premium header (violet to slate gradient)
  "CERTIFICATE OF COMPLETION"
- Certificate preview box:
  Decorative border
  "This certifies that"
  {studentName} (large, elegant)
  "has successfully completed"
  {courseName} (bold)
  "SunMedX Academy · {completionDate}"
  Certificate ID: {certificateId}
- Body:
  "Congratulations on completing {courseName}!
   Your certificate is ready to download and share."
- LinkedIn share prompt:
  "Share your achievement:"
  Pre-written LinkedIn post:
  "Excited to share that I've completed '{courseName}'
   on SunMedX Academy — India's biomedical knowledge
   platform. 🎓🔬 #BiomedicalEngineering #SunMedX"
- Two CTAs:
  "Download Certificate" (violet, primary)
  "Share on LinkedIn →" (blue, LinkedIn color)

---

### Template 11: superadmin_digest
Subject: "🛡️ SunMedX Daily Digest — {date}"
Recipient: Super Admin (krishnadigitalai@gmail.com)
Sent: Daily at 8 AM automatically

Body:
- Header: "Good morning, Super Duper Admin! ☀️"
- Yesterday's stats table:
  New users: {newUsers}
  New Colabs: {newColabs}
  ⊕ Colabs awarded: {awarded}
  Recognition awarded: ₹{totalRecognition}
  Academy enrollments: {enrollments}
  Emails sent: {emailsSent}
  Platform revenue: ₹{revenue}
- Alerts section (if any):
  Pending payouts: {pendingPayouts}
  Disputed Colabs: {disputes}
  Failed emails: {failedEmails}
- Quick links:
  "Admin Console · User Management · Payments · WhatsApp"
- CTA: "Open Admin Console →" (slate)

---

## CORE EMAIL SENDER FUNCTION

```javascript
// ============================================
// SUNMEDX COLAB — BREVO EMAIL ALERTS
// ============================================

const BREVO_CONFIG = {
  apiKey: 'YOUR_BREVO_API_KEY',
  apiUrl: 'https://api.brevo.com/v3/smtp/email',
  senderName: 'SunMedX Colab',
  senderEmail: 'noreply@sunmedx.com',
  replyTo: 'krishnadigitalai@gmail.com',
  adminEmail: 'krishnadigitalai@gmail.com',
  platformUrl: 'https://colab.sunmedx.com',
  academyUrl: 'https://academy.sunmedx.com'
};

// Master email sender
async function sendEmail(templateKey, data) {
  const template = EMAIL_TEMPLATES[templateKey];
  if (!template) {
    console.error(`Unknown template: ${templateKey}`);
    return false;
  }

  // Get recipient email from Firestore
  if (data.userId && !data.toEmail) {
    const userDoc = await db.collection('users')
      .doc(data.userId).get();
    if (!userDoc.exists) return false;
    const userData = userDoc.data();
    data.toEmail = userData.email;
    data.userName = data.userName || userData.name;

    // Check email opt-in (default true)
    if (userData.emailOptOut === true) {
      console.log(`User ${data.userId} opted out of emails`);
      return false;
    }
  }

  const emailPayload = {
    sender: {
      name: BREVO_CONFIG.senderName,
      email: BREVO_CONFIG.senderEmail
    },
    to: [{ email: data.toEmail, name: data.userName || '' }],
    replyTo: { email: BREVO_CONFIG.replyTo },
    subject: template.subject(data),
    htmlContent: template.html(data),
    headers: template.priority === 'high'
      ? { 'X-Priority': '1', 'X-MSMail-Priority': 'High' }
      : {}
  };

  try {
    const response = await fetch(BREVO_CONFIG.apiUrl, {
      method: 'POST',
      headers: {
        'api-key': BREVO_CONFIG.apiKey,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(emailPayload)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Email send failed');
    }

    const result = await response.json();

    // Log to Firestore
    await logEmailAlert(templateKey, data, 'sent', result.messageId);
    console.log(`✅ Email sent: ${templateKey} to ${data.toEmail}`);
    return true;

  } catch (error) {
    console.error(`❌ Email failed: ${templateKey}`, error);
    await logEmailAlert(templateKey, data, 'failed', null, error.message);
    return false;
  }
}

// ============================================
// FIREBASE FIRESTORE TRIGGERS
// ============================================
function initEmailTriggers() {

  // 1. Colab created → owner confirmation
  db.collection('colabs').onSnapshot(snapshot => {
    snapshot.docChanges().forEach(async change => {
      if (change.type === 'added') {
        const colab = { id: change.doc.id, ...change.doc.data() };
        // Small delay to avoid duplicate triggers
        setTimeout(async () => {
          await sendEmail('colab_created', {
            userId: colab.ownerId,
            ownerName: colab.ownerName,
            colabTitle: colab.title,
            colabId: colab.id,
            domain: colab.domain,
            recognitionAmount: formatCurrency(colab.recognitionAmount),
            deadline: formatDate(colab.deadline),
            tags: colab.tags?.join(' · ') || '',
            acceptanceCriteria: colab.criteria || 'As specified in workspace'
          });
        }, 2000);
      }
    });
  });

  // 2. Hypothesis added → owner notification
  db.collectionGroup('hypotheses').onSnapshot(snapshot => {
    snapshot.docChanges().forEach(async change => {
      if (change.type === 'added') {
        const hypothesis = change.doc.data();
        if (hypothesis.isAI) return;
        const colabId = change.doc.ref.parent.parent.id;
        const colab = (await db.collection('colabs')
          .doc(colabId).get()).data();
        if (!colab) return;

        await sendEmail('hypothesis_added', {
          userId: colab.ownerId,
          ownerName: colab.ownerName,
          colabTitle: colab.title,
          colabId: colabId,
          contributorName: hypothesis.authorName,
          contributorRole: hypothesis.authorRole || 'Contributor',
          hypothesisPreview: hypothesis.content?.substring(0, 120) || '',
          timestamp: formatTimestamp(hypothesis.timestamp)
        });
      }
    });
  });

  // 3. Contributor joined → owner notification
  db.collectionGroup('contributors').onSnapshot(snapshot => {
    snapshot.docChanges().forEach(async change => {
      if (change.type === 'added') {
        const contributor = change.doc.data();
        const colabId = change.doc.ref.parent.parent.id;
        const colab = (await db.collection('colabs')
          .doc(colabId).get()).data();
        if (!colab) return;

        await sendEmail('contributor_joined', {
          userId: colab.ownerId,
          ownerName: colab.ownerName,
          colabTitle: colab.title,
          colabId: colabId,
          contributorName: contributor.name,
          contributorRole: contributor.role || 'Biomedical Professional',
          contributorCount: colab.contributorCount || 1
        });
      }
    });
  });

  // 4. Deliverable submitted → owner (HIGH PRIORITY)
  db.collectionGroup('deliverables').onSnapshot(snapshot => {
    snapshot.docChanges().forEach(async change => {
      if (change.type === 'added') {
        const deliverable = change.doc.data();
        const colabId = change.doc.ref.parent.parent.id;
        const colab = (await db.collection('colabs')
          .doc(colabId).get()).data();
        if (!colab) return;

        await sendEmail('deliverable_submitted', {
          userId: colab.ownerId,
          ownerName: colab.ownerName,
          colabTitle: colab.title,
          colabId: colabId,
          contributorName: deliverable.authorName,
          contributorRole: deliverable.authorRole || 'Contributor',
          fileName: deliverable.fileName || 'Deliverable',
          fileType: deliverable.fileType || 'Document',
          recognitionAmount: formatCurrency(colab.recognitionAmount),
          acceptanceCriteria: colab.criteria || 'As specified',
          daysLeft: calculateDaysLeft(colab.deadline),
          timestamp: formatTimestamp(deliverable.timestamp),
          priority: 'high'
        });
      }
    });
  });

  // 5. ⊕ Colab awarded → winner + non-winners
  db.collection('colabs').onSnapshot(snapshot => {
    snapshot.docChanges().forEach(async change => {
      if (change.type === 'modified') {
        const colab = { id: change.doc.id, ...change.doc.data() };
        if (colab.status === 'closed' && colab.winnerId) {

          // Email winner
          await sendEmail('colab_awarded', {
            userId: colab.winnerId,
            contributorName: colab.winnerName,
            colabTitle: colab.title,
            colabId: colab.id,
            recognitionAmount: formatCurrency(colab.recognitionAmount),
            payoutAmount: formatCurrency(colab.recognitionAmount * 0.83),
            ownerName: colab.ownerName,
            ownerRole: colab.ownerRole || 'Problem Owner',
            awardDate: formatDate(new Date()),
            reputationScore: colab.winnerReputation || '—'
          });

          // Email Super Admin
          await sendEmail('superadmin_digest', {
            toEmail: BREVO_CONFIG.adminEmail,
            userName: 'Super Duper Admin',
            alertType: '⊕ Colab Awarded',
            colabTitle: colab.title,
            amount: formatCurrency(colab.recognitionAmount),
            winner: colab.winnerName
          });

          // Email non-winners encouragement
          if (colab.contributorIds?.length > 1) {
            const nonWinners = colab.contributorIds
              .filter(id => id !== colab.winnerId);
            for (const userId of nonWinners) {
              await sendEmail('colab_not_won', {
                userId,
                colabTitle: colab.title,
                colabId: colab.id,
                domain: colab.domain
              });
              await new Promise(r => setTimeout(r, 500));
            }
          }
        }
      }
    });
  });

  // 6. AI solve complete → requesting user
  db.collectionGroup('hypotheses').onSnapshot(snapshot => {
    snapshot.docChanges().forEach(async change => {
      if (change.type === 'added') {
        const hypothesis = change.doc.data();
        if (!hypothesis.isAI) return;
        const colabId = change.doc.ref.parent.parent.id;

        await sendEmail('ai_solve_complete', {
          userId: hypothesis.requestedBy,
          colabTitle: hypothesis.colabTitle,
          colabId: colabId,
          aiEngine: hypothesis.aiEngine,
          aiEngineName: hypothesis.aiEngineName,
          outputType: hypothesis.outputType,
          depth: hypothesis.depth,
          timestamp: formatTimestamp(hypothesis.timestamp)
        });
      }
    });
  });

  // 7. Academy enrollment → student
  db.collection('enrollments').onSnapshot(snapshot => {
    snapshot.docChanges().forEach(async change => {
      if (change.type === 'added') {
        const enrollment = change.doc.data();
        const course = (await db.collection('courses')
          .doc(enrollment.courseId).get()).data();
        if (!course) return;

        await sendEmail('academy_enrolled', {
          userId: enrollment.userId,
          studentName: enrollment.userName,
          courseName: course.title,
          courseId: enrollment.courseId,
          instructorName: course.instructorName,
          moduleCount: course.moduleCount,
          duration: course.duration,
          difficulty: course.difficulty,
          firstModuleTitle: course.modules?.[0]?.title || 'Module 1',
          firstModuleDuration: course.modules?.[0]?.duration || '—',
          fromColab: course.fromColab || null
        });
      }
    });
  });

  // 8. Certificate earned → student
  db.collection('certificates').onSnapshot(snapshot => {
    snapshot.docChanges().forEach(async change => {
      if (change.type === 'added') {
        const cert = change.doc.data();
        await sendEmail('certificate_ready', {
          userId: cert.userId,
          studentName: cert.userName,
          courseName: cert.courseName,
          certificateId: change.doc.id,
          completionDate: formatDate(cert.completedAt?.toDate())
        });
      }
    });
  });

  // 9. Daily admin digest — runs at 8 AM
  scheduleDailyDigest();
}

// ============================================
// DAILY DIGEST SCHEDULER
// ============================================
function scheduleDailyDigest() {
  const now = new Date();
  const next8AM = new Date();
  next8AM.setHours(8, 0, 0, 0);
  if (next8AM <= now) next8AM.setDate(next8AM.getDate() + 1);
  const msUntil8AM = next8AM - now;

  setTimeout(async () => {
    await sendDailyDigest();
    setInterval(sendDailyDigest, 24 * 60 * 60 * 1000);
  }, msUntil8AM);
}

async function sendDailyDigest() {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(0, 0, 0, 0);

  // Fetch yesterday's stats from Firestore
  const [newUsers, newColabs, awards, enrollments, emailLogs] =
    await Promise.all([
      db.collection('users')
        .where('createdAt', '>=', yesterday).get(),
      db.collection('colabs')
        .where('createdAt', '>=', yesterday).get(),
      db.collection('colabs')
        .where('status', '==', 'closed')
        .where('closedAt', '>=', yesterday).get(),
      db.collection('enrollments')
        .where('enrolledAt', '>=', yesterday).get(),
      db.collection('email_logs')
        .where('timestamp', '>=', yesterday)
        .where('status', '==', 'sent').get()
    ]);

  const totalRecognition = awards.docs.reduce((sum, doc) =>
    sum + (doc.data().recognitionAmount || 0), 0);

  await sendEmail('superadmin_digest', {
    toEmail: BREVO_CONFIG.adminEmail,
    userName: 'Super Duper Admin',
    date: formatDate(new Date()),
    newUsers: newUsers.size,
    newColabs: newColabs.size,
    awarded: awards.size,
    totalRecognition: formatCurrency(totalRecognition),
    enrollments: enrollments.size,
    emailsSent: emailLogs.size,
    revenue: formatCurrency(totalRecognition * 0.12),
    pendingPayouts: 0,
    disputes: 0,
    failedEmails: 0
  });
}

// ============================================
// UTILITY FUNCTIONS
// ============================================
function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount || 0);
}

function formatDate(date) {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric'
  });
}

function formatTimestamp(timestamp) {
  if (!timestamp) return '—';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleString('en-IN', {
    day: 'numeric', month: 'short',
    hour: '2-digit', minute: '2-digit'
  });
}

function calculateDaysLeft(deadline) {
  if (!deadline) return '—';
  const diff = new Date(deadline) - new Date();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

async function logEmailAlert(template, data, status,
                              messageId = null, error = null) {
  await db.collection('email_logs').add({
    template,
    toEmail: data.toEmail || null,
    userId: data.userId || null,
    status,
    messageId,
    error,
    timestamp: firebase.firestore.FieldValue.serverTimestamp()
  });
}

// Initialize on auth
document.addEventListener('DOMContentLoaded', () => {
  auth.onAuthStateChanged(user => {
    if (user) initEmailTriggers();
  });
});
```

---

## OUTPUT

Output ONE complete file:

/* ===== email-alerts.js ===== */

Include:
- BREVO_CONFIG object
- All 11 EMAIL_TEMPLATES with subject() and html() functions
- Full HTML email designs for each template
- Core sendEmail() function
- All Firebase triggers (initEmailTriggers)
- Daily digest scheduler
- All utility functions

Every template must be a complete, beautiful,
mobile-responsive HTML email.
No truncation. Fully implemented.

## PROMPT END
