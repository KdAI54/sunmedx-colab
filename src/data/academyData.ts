import type { AcademyCourse, LearningPath } from '../types/colab';

export const ACADEMY_DOMAINS = [
  'All',
  'Free',
  'NABH',
  'Device Calibration',
  'Biomedical Maintenance',
  'Clinical Workflow',
  'AI in Health',
  'ICU Equipment',
  'Sterilization',
  'Hospital Ops',
] as const;

export function isSafeEmbedUrl(rawUrl?: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const INITIAL_ACADEMY_COURSES: AcademyCourse[] = [
  {
    id: 'course_ventilator_pm',
    title: 'Ventilator Preventive Maintenance Mastery',
    domain: 'Biomedical Maintenance',
    description:
      'Master ICU ventilator PM protocols including O2 cell verification, flow-sensor calibration, and NABH audit-ready documentation.',
    price: 0,
    isFree: true,
    moduleCount: 4,
    duration: '52 mins',
    difficulty: 'Intermediate',
    instructorName: 'Dr. Priya Krishnan',
    instructorCredential: 'Clinical Equipment Specialist · Bengaluru',
    instructorLinkedin: 'https://www.linkedin.com',
    originColabId: 'colab-1',
    originColabTitle: 'Ventilator PM checklist automation',
    badge: 'POPULAR',
    enrolledCount: 342,
    rating: 4.8,
    published: true,
    featured: true,
    modules: [
      {
        id: 'mod_vpm_1',
        title: 'O2 Fuel Cell Drift Verification & Galvanic Response Curves',
        duration: '12 mins',
        previewAvailable: true,
        notesSummary:
          'Verify 21% ambient vs 100% FiO2 span within ±3% tolerance and log mV baseline decay.',
        quizQuestion:
          'At what mV drop below rated baseline should a paramagnetic/galvanic O2 sensor be flagged for replacement?',
      },
      {
        id: 'mod_vpm_2',
        title: 'Hot-Wire Flow Sensor Calibration & Leak Compensation',
        duration: '14 mins',
        previewAvailable: false,
        notesSummary:
          'Run pneumatic circuit compliance check and expiratory cassette zeroing prior to tidal volume test.',
        quizQuestion:
          'What circuit leak rate (mL/min at 30 cmH2O) requires immediate silicone seal inspection?',
      },
      {
        id: 'mod_vpm_3',
        title: 'Proportional Expiratory Valve & PEEP Integrity Testing',
        duration: '14 mins',
        previewAvailable: false,
        notesSummary:
          'Verify PEEP accuracy across 5, 10, and 15 cmH2O steps using a certified gas flow analyzer.',
        quizQuestion:
          'Which valve diaphragm flaw causes oscillating end-expiratory pressure spikes?',
      },
      {
        id: 'mod_vpm_4',
        title: 'NABH Audit-Ready PM Log & Escalation Checklist',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Export signed biomedical service reports mapped directly to NABH MOM & FMS equipment standards.',
        quizQuestion:
          'What retention interval is required for ICU life-support PM calibration certificates under NABH 5th Ed?',
      },
    ],
  },
  {
    id: 'course_ecg_rca',
    title: 'ECG Calibration Drift — Root Cause Analysis',
    domain: 'Device Calibration',
    description:
      'Systematic RCA methodology for 12-lead ECG calibration drift. Covers galvanic cell testing, firmware updates, and IEC 62353 compliance.',
    price: 499,
    isFree: false,
    moduleCount: 6,
    duration: '78 mins',
    difficulty: 'Advanced',
    instructorName: 'Sandeep Rao',
    instructorCredential: 'Respiratory Care & Metrology Lead · Mumbai',
    instructorLinkedin: 'https://www.linkedin.com',
    originColabId: 'colab-2',
    originColabTitle: 'ECG calibration drift RCA',
    badge: 'FEATURED',
    enrolledCount: 187,
    rating: 4.9,
    published: true,
    featured: true,
    modules: [
      {
        id: 'mod_ecg_1',
        title: '1mV Reference Pulse & Common-Mode Rejection Baseline',
        duration: '12 mins',
        previewAvailable: true,
        notesSummary:
          'Measure baseline amplitude gain drift at 25 mm/s and 50 mm/s chart speeds using an ECG simulator.',
        quizQuestion:
          'What percentage amplitude deviation triggers patient-cable shield impedance verification?',
      },
      {
        id: 'mod_ecg_2',
        title: 'Isolating Trunk Cable Shielding vs Analog Front-End Drift',
        duration: '14 mins',
        previewAvailable: false,
        notesSummary:
          'Differentiate limb lead resistance asymmetry from instrumentation amplifier thermal drift.',
        quizQuestion:
          'Which lead resistor threshold indicates micro-fracture inside a 10-lead trunk cable?',
      },
      {
        id: 'mod_ecg_3',
        title: '50Hz Mains Notch Filter & Grounding Loop Diagnostics',
        duration: '13 mins',
        previewAvailable: false,
        notesSummary:
          'Detect hospital wall-socket earth leakage interference distorting ST-segment measurements.',
        quizQuestion:
          'When does enabling a strict 35Hz diagnostic filter obscure pacemaker spike detection?',
      },
      {
        id: 'mod_ecg_4',
        title: 'Firmware Calibration Tables & ADC Reference Compensation',
        duration: '13 mins',
        previewAvailable: false,
        notesSummary:
          'Audit service menu calibration constants and validate post-patch linearity across 0.5–150Hz.',
        quizQuestion:
          'Why must you re-run simulator frequency sweep after mainboard EEPROM firmware updates?',
      },
      {
        id: 'mod_ecg_5',
        title: 'IEC 62353 Applied Part Leakage & Defibrillation Protection',
        duration: '14 mins',
        previewAvailable: false,
        notesSummary:
          'Perform Type CF applied-part direct and alternative leakage tests safely.',
        quizQuestion:
          'What is the maximum permissible patient auxiliary leakage current for Type CF ECG leads?',
      },
      {
        id: 'mod_ecg_6',
        title: '5-Why RCA Report & Preventive Replacement Matrix',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Package RCA evidence into a repeatable hospital biomedical escalation SOP.',
        quizQuestion:
          'Which three metrics belong in every completed biomedical RCA closure packet?',
      },
    ],
  },
  {
    id: 'course_nabh_audit',
    title: 'NABH Biomedical Audit Preparation',
    domain: 'NABH',
    description:
      'Complete NABH biomedical audit checklist, documentation templates, and mock audit simulation.',
    price: 999,
    isFree: false,
    moduleCount: 8,
    duration: '96 mins',
    difficulty: 'Intermediate',
    instructorName: 'Dr. Neha Kulkarni',
    instructorCredential: 'Hospital Ops & Accreditation Manager · Pune',
    instructorLinkedin: 'https://www.linkedin.com',
    badge: 'POPULAR',
    enrolledCount: 521,
    rating: 4.7,
    published: true,
    featured: true,
    modules: [
      {
        id: 'mod_nabh_1',
        title: 'NABH FMS.5 Biomedical Inventory & Criticality Tiering',
        duration: '11 mins',
        previewAvailable: true,
        notesSummary:
          'Classify Class A/B/C hospital equipment and align PM frequencies to clinical risk.',
        quizQuestion:
          'How should life-support assets be tagged differently from general diagnostic devices?',
      },
      {
        id: 'mod_nabh_2',
        title: 'Traceability to NABL / ISO 17025 Master Calibrators',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Verify unbroken calibration certificate chains and uncertainty ranges before assessor inspection.',
        quizQuestion:
          'What four items must every external NABL calibration sticker display?',
      },
      {
        id: 'mod_nabh_3',
        title: 'Preventive Maintenance Schedule Compliance & Uptime KPIs',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Maintain >=98% critical care uptime logs and justify vendor turnaround delays.',
        quizQuestion:
          'How do assessors evaluate overdue PM tickets during surprise ICU rounds?',
      },
      {
        id: 'mod_nabh_4',
        title: 'Breakdown Escalation, Standby Pool & Mean Time to Repair',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Document loaner swaps and infection-control clearance prior to bench repair.',
        quizQuestion:
          'Which decontamination tag must accompany every unit entering the BME workshop?',
      },
      {
        id: 'mod_nabh_5',
        title: 'Condemnation Policy & End-of-Life Asset Governance',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Prepare BER (Beyond Economical Repair) justifications and e-waste disposal certificates.',
        quizQuestion:
          'What threshold of cumulative repair cost vs replacement value supports BER sign-off?',
      },
      {
        id: 'mod_nabh_6',
        title: 'Medical Gas Pipeline & Vacuum Alarm Verification',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Test zone valve boxes, manifold changeover alarms, and ICU outlet pressure tolerances.',
        quizQuestion:
          'At what low-pressure alarm point should central medical air trigger nurse-station alerts?',
      },
      {
        id: 'mod_nabh_7',
        title: 'Nursing User Training Records & Adverse Event Reporting',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Run device competency sign-offs and Materiovigilance India (MvPI) incident forms.',
        quizQuestion:
          'How quickly must a device-related clinical incident be logged in the hospital quality register?',
      },
      {
        id: 'mod_nabh_8',
        title: 'Live Mock Assessor Walkthrough & Non-Conformity Closure',
        duration: '13 mins',
        previewAvailable: false,
        notesSummary:
          'Walk through top 12 assessor questions and CAPA closure documentation.',
        quizQuestion:
          'What makes a Root Cause CAPA acceptable vs rejected during NABH re-verification?',
      },
    ],
  },
  {
    id: 'course_ai_fault',
    title: 'AI-Based Fault Prediction for Medical Devices',
    domain: 'AI in Health',
    description:
      'Practical ML model design for predicting infusion pump and ventilator failures using telemetry data.',
    price: 799,
    isFree: false,
    moduleCount: 5,
    duration: '65 mins',
    difficulty: 'Advanced',
    instructorName: 'Devansh Raj',
    instructorCredential: 'Health AI Architect · Hyderabad',
    instructorLinkedin: 'https://www.linkedin.com',
    originColabId: 'colab-4',
    originColabTitle: 'AI fault prediction for infusion pumps',
    badge: 'NEW',
    enrolledCount: 94,
    rating: 4.6,
    published: true,
    featured: true,
    modules: [
      {
        id: 'mod_ai_1',
        title: 'Biomedical Telemetry Ingestion & Clean Feature Engineering',
        duration: '13 mins',
        previewAvailable: true,
        notesSummary:
          'Structure occlusion pressure spikes, motor current draw, and battery impedance logs.',
        quizQuestion:
          'Which telemetry feature best predicts syringe-pump stepper motor stalling 72 hours early?',
      },
      {
        id: 'mod_ai_2',
        title: 'Handling Rare Failure Class Imbalance in Hospital Fleets',
        duration: '13 mins',
        previewAvailable: false,
        notesSummary:
          'Use anomaly autoencoders and cost-sensitive gradient boosting without false-alarm fatigue.',
        quizQuestion:
          'Why is precision-recall AUC preferred over raw accuracy in predictive maintenance?',
      },
      {
        id: 'mod_ai_3',
        title: 'Remaining Useful Life (RUL) Scoring & Threshold Tuning',
        duration: '13 mins',
        previewAvailable: false,
        notesSummary:
          'Map risk percentiles into actionable SunMedX BME work-order priorities.',
        quizQuestion:
          'How do you calibrate alert windows around scheduled ICU bed turnover?',
      },
      {
        id: 'mod_ai_4',
        title: 'Explainable Alerts (SHAP) for Clinical Engineers',
        duration: '13 mins',
        previewAvailable: false,
        notesSummary:
          'Surface human-readable sensor contributors so technicians trust predictive work orders.',
        quizQuestion:
          'Why must predictive maintenance alerts expose top driving sensor channels?',
      },
      {
        id: 'mod_ai_5',
        title: 'Deploying Edge-Safe Inference Without Touching Patient PHI',
        duration: '13 mins',
        previewAvailable: false,
        notesSummary:
          'Isolate device serial telemetry from HIS/EMR identifiers for strict privacy compliance.',
        quizQuestion:
          'What fields must be stripped before streaming infusion pump logs to cloud analytics?',
      },
    ],
  },
  {
    id: 'course_ot_handover',
    title: 'OT Equipment Handover Digital Protocol',
    domain: 'Clinical Workflow',
    description:
      'Eliminate surgical delays with a standardized 7-minute pre-incision OT biomedical handover checklist and digital sign-off.',
    price: 0,
    isFree: true,
    moduleCount: 3,
    duration: '38 mins',
    difficulty: 'Beginner',
    instructorName: 'Dr. Ritu Sharma',
    instructorCredential: 'OT Operations Lead · New Delhi',
    instructorLinkedin: 'https://www.linkedin.com',
    originColabId: 'colab-3',
    originColabTitle: 'OT equipment handover digital workflow',
    badge: '',
    enrolledCount: 268,
    rating: 4.5,
    published: true,
    modules: [
      {
        id: 'mod_ot_1',
        title: 'Pre-OT Anesthesia Workstation & Scavenging Readiness',
        duration: '12 mins',
        previewAvailable: true,
        notesSummary:
          'Run daily leak test, APL valve release, and backup O2 cylinder check.',
        quizQuestion:
          'What minimum backup O2 cylinder pressure is mandatory before starting anesthesia?',
      },
      {
        id: 'mod_ot_2',
        title: 'Electrosurgical Unit (ESU) Return-Electrode & Suction Audit',
        duration: '13 mins',
        previewAvailable: false,
        notesSummary:
          'Verify REM contact impedance alarm and dual-jar suction vacuum before draping.',
        quizQuestion:
          'Why should dual-pad split return electrodes always be preferred over solid plates?',
      },
      {
        id: 'mod_ot_3',
        title: 'Digital QR Sign-Off Between Biomedical & OT Nursing Teams',
        duration: '13 mins',
        previewAvailable: false,
        notesSummary:
          'Implement shift handover timestamps that reduce morning OT start delays by 42%.',
        quizQuestion:
          'Who co-signs the final OT room green-light readiness record?',
      },
    ],
  },
  {
    id: 'course_iec_62353',
    title: 'Electrical Safety Testing — IEC 62353',
    domain: 'Device Calibration',
    description:
      'Hands-on recurrent safety testing after repair and periodic PM: protective earth resistance, insulation, and patient leakage.',
    price: 699,
    isFree: false,
    moduleCount: 7,
    duration: '84 mins',
    difficulty: 'Advanced',
    instructorName: 'Amit Kulkarni',
    instructorCredential: 'Principal Biomedical Engineer · Pune',
    instructorLinkedin: 'https://www.linkedin.com',
    badge: '',
    enrolledCount: 156,
    rating: 4.8,
    published: true,
    modules: [
      {
        id: 'mod_iec_1',
        title: 'IEC 60601-1 vs IEC 62353: Why Field Testing Differs',
        duration: '12 mins',
        previewAvailable: true,
        notesSummary:
          'Understand non-destructive recurrent tests vs factory type-testing.',
        quizQuestion:
          'Why is IEC 62353 safer than full dielectric breakdown tests for deployed hospital gear?',
      },
      {
        id: 'mod_iec_2',
        title: 'Visual Inspection: Plugs, Strain Reliefs & Power Cords',
        duration: '11 mins',
        previewAvailable: false,
        notesSummary:
          'Catch 60% of electrical failures before powering the safety analyzer.',
        quizQuestion:
          'Which power-cord defects mandate immediate plug replacement?',
      },
      {
        id: 'mod_iec_3',
        title: 'Protective Earth Resistance (200mA / 10A) Measurement',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Account for detachable power-cord impedance vs chassis bond limit (0.3 Ω).',
        quizQuestion:
          'What is the maximum IEC 62353 protective earth resistance including detachable mains cable?',
      },
      {
        id: 'mod_iec_4',
        title: 'Equipment Leakage: Direct, Differential & Alternative Methods',
        duration: '13 mins',
        previewAvailable: false,
        notesSummary:
          'Choose the right test mode for fixed vs portable Class I & Class II devices.',
        quizQuestion:
          'When must the Direct leakage method be used instead of Alternative mode?',
      },
      {
        id: 'mod_iec_5',
        title: 'Applied Part Leakage for Type B, BF & CF Devices',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Safely measure micro-amp leakage on cardiac-floating patient connections.',
        quizQuestion:
          'Why is a Type CF symbol required for intracardiac catheter interfaces?',
      },
      {
        id: 'mod_iec_6',
        title: 'Insulation Resistance (500V DC) & Digital Device Precautions',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Avoid damaging EMI surge arrestors when applying 500V insulation tests.',
        quizQuestion:
          'When is skipping 500V DC insulation testing explicitly permitted by IEC 62353?',
      },
      {
        id: 'mod_iec_7',
        title: 'Automated Pass/Fail Certificate Generation & Audit Storage',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Standardize analyzer exports for NABH and NABL inspection binders.',
        quizQuestion:
          'Which metadata fields make an electrical safety test legally traceable?',
      },
    ],
  },
  {
    id: 'course_dialysis_pm',
    title: 'Dialysis Machine Maintenance & Troubleshooting',
    domain: 'ICU Equipment',
    description:
      'Step-by-step hydraulic, ultrafiltration, blood-leak detector, and conductivity calibration protocols for hemodialysis units.',
    price: 499,
    isFree: false,
    moduleCount: 5,
    duration: '60 mins',
    difficulty: 'Intermediate',
    instructorName: 'Dr. Priya Krishnan',
    instructorCredential: 'Clinical Equipment Specialist · Bengaluru',
    instructorLinkedin: 'https://www.linkedin.com',
    badge: '',
    enrolledCount: 203,
    rating: 4.7,
    published: true,
    modules: [
      {
        id: 'mod_dia_1',
        title: 'Hydraulic Circuit Architecture & Balancing Chamber Check',
        duration: '12 mins',
        previewAvailable: true,
        notesSummary:
          'Trace RO inlet pressure, deaeration pump vacuum, and balancing chamber membranes.',
        quizQuestion:
          'What clinical risk occurs if a balancing chamber valve leaks during UF?',
      },
      {
        id: 'mod_dia_2',
        title: 'Conductivity & Temperature Sensor Two-Point Calibration',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Use certified reference meters to prevent dialysate sodium mismatch.',
        quizQuestion:
          'What conductivity alarm window protects against hemolysis?',
      },
      {
        id: 'mod_dia_3',
        title: 'Blood-Leak Detector Optics & Air Bubble Trap Diagnostics',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Clean optical cuvettes and verify ultrasonic venous air-detector trip latency.',
        quizQuestion:
          'How can calcium buildup cause false blood-leak alarms?',
      },
      {
        id: 'mod_dia_4',
        title: 'Chemical vs Heat Disinfection Cycles & Biofilm Prevention',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Compare citric thermal vs peracetic disinfection intervals and residual strip testing.',
        quizQuestion:
          'Why is post-disinfection residual testing critical before priming?',
      },
      {
        id: 'mod_dia_5',
        title: 'Ultrafiltration Volumetric Accuracy Verification',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Measure gravimetric UF error over 30-minute bench simulation.',
        quizQuestion:
          'What volumetric UF tolerance is acceptable on a clinical hemodialysis station?',
      },
    ],
  },
  {
    id: 'course_bme_dept_setup',
    title: 'Hospital Biomedical Department Setup — SOP Kit',
    domain: 'Hospital Ops',
    description:
      'Launch a high-reliability hospital BME department from scratch: workshop layout, CMMS workflows, AMC/CMC negotiation, and SOPs.',
    price: 1299,
    isFree: false,
    moduleCount: 6,
    duration: '72 mins',
    difficulty: 'Beginner',
    instructorName: 'Dr. Neha Kulkarni',
    instructorCredential: 'Hospital Ops & Accreditation Manager · Pune',
    instructorLinkedin: 'https://www.linkedin.com',
    badge: 'POPULAR',
    enrolledCount: 389,
    rating: 4.9,
    published: true,
    featured: true,
    modules: [
      {
        id: 'mod_ops_1',
        title: 'BME Workshop Zoning, ESD Bench & Test Gear Budgeting',
        duration: '12 mins',
        previewAvailable: true,
        notesSummary:
          'Plan dirty-decontamination vs clean-calibration zones and prioritize starter analyzers.',
        quizQuestion:
          'Which three analyzers give the highest ROI for a 150-bed hospital BME lab?',
      },
      {
        id: 'mod_ops_2',
        title: 'Hospital Equipment Coding & CMMS Asset Tree Design',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Design standardized QR asset IDs integrated with SunMedX BME Portal.',
        quizQuestion:
          'Why should asset IDs encode department & risk tier cleanly?',
      },
      {
        id: 'mod_ops_3',
        title: 'AMC vs CMC Negotiation & SLA Penalty Clauses',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Benchmark 4–8% contract pricing and enforce uptime guarantees on imaging gear.',
        quizQuestion:
          'What uptime SLA clause prevents multi-week CT/MRI downtime?',
      },
      {
        id: 'mod_ops_4',
        title: 'Critical Spares Inventory & Min-Max Reorder Points',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Stock O2 cells, SpO2 sensors, batteries, and ECG cables without bloated capital.',
        quizQuestion:
          'How do you calculate safety stock for fast-wearing ICU probes?',
      },
      {
        id: 'mod_ops_5',
        title: '14 Essential Biomedical SOP Templates (Ready to Customize)',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Includes installation acceptance, PM, breakdown, recall, and condemnation SOPs.',
        quizQuestion:
          'What sign-offs finalize a newly purchased medical device acceptance test?',
      },
      {
        id: 'mod_ops_6',
        title: 'Monthly Leadership Dashboard & Cost-Avoidance Reporting',
        duration: '12 mins',
        previewAvailable: false,
        notesSummary:
          'Present in-house repair savings and uptime trends to hospital medical directors.',
        quizQuestion:
          'Which three KPIs demonstrate BME department ROI to hospital CFOs?',
      },
    ],
  },
];

export const LEARNING_PATHS: LearningPath[] = [
  {
    id: 'path_bme_foundation',
    title: 'Biomedical Engineer Foundation',
    levelLabel: 'Beginner → Intermediate',
    coursesCount: 6,
    duration: '7.2 hours',
    price: 1999,
    savePercent: 40,
    accent: 'violet',
    includes: [
      'Electrical Safety',
      'NABH Basics',
      'PM Protocols',
      'Equipment Documentation',
      'Calibration Fundamentals',
    ],
    courseIds: [
      'course_ventilator_pm',
      'course_ot_handover',
      'course_iec_62353',
      'course_nabh_audit',
    ],
  },
  {
    id: 'path_clinical_specialist',
    title: 'Clinical Equipment Specialist',
    levelLabel: 'Intermediate → Advanced',
    coursesCount: 8,
    duration: '11.5 hours',
    price: 3499,
    savePercent: 45,
    accent: 'cyan',
    includes: [
      'ECG/Ventilator Deep Dive',
      'ICU Equipment',
      'RCA Methodology',
      'AI Fault Prediction',
      'NABH Advanced',
    ],
    courseIds: [
      'course_ventilator_pm',
      'course_ecg_rca',
      'course_dialysis_pm',
      'course_ai_fault',
      'course_iec_62353',
    ],
  },
  {
    id: 'path_dept_head',
    title: 'Hospital Biomedical Department Head',
    levelLabel: 'Advanced · Leadership',
    coursesCount: 10,
    duration: '15 hours',
    price: 5999,
    savePercent: 50,
    accent: 'amber',
    badge: 'Most Complete',
    includes: [
      'All Specialist courses',
      'Department Setup',
      'Budget Planning',
      'Team Management',
      'Audit Leadership',
    ],
    courseIds: [
      'course_bme_dept_setup',
      'course_nabh_audit',
      'course_ecg_rca',
      'course_ai_fault',
      'course_iec_62353',
      'course_dialysis_pm',
    ],
  },
];
