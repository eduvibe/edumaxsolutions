
export const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/#solutions", label: "Solutions" },
  { href: "/bravo", label: "Bravo CBT" },
  { href: "/learn", label: "Resources" },
  { href: "/#founder", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

export const SOLUTION_LINKS = [
  { href: "/solutions/prime-portal",   label: "Prime School Portal",    description: "Manage students, results, fees & families" },
  { href: "/bravo",                     label: "Bravo CBT — UTME/SSCE",  description: "Offline JAMB & WAEC exam practice" },
  { href: "/solutions/bravo-jsce",     label: "Bravo JSCE",             description: "Offline JSCE practice for junior classes" },
  { href: "/solutions/bravo-central",  label: "Bravo Central",          description: "Offline CBT server for school exams" },
];

export const PRODUCT_DOCUMENTATION = `
EduMax Prime School Portal Features:
- Student & Staff Records: Centralised student information system (SIS), demographics, academic history, staff details.
- Record Import & Class Assignment: Bulk-import records, assign teachers to classes.
- Role-Based Access: Separate portals for admins, teachers, parents, and students.
- Scores, Grading & Templates: Flexible grading schemes, custom result templates, subject-wise score entry.
- Timetables & Attendance: Class and examination timetables, attendance records with comments and learning-domain assessments.
- Printable Report Cards: Generate and print report cards and transcripts. QR verification where configured.
- Announcements & Messaging: School-wide announcements, direct messages, push notifications to parents.
- Parent Portal: Parents view permitted results, timetables, and learning resources.
- Fee Structures & Payment Status: Define term fee structures, track balances and payment status per student.
- Bank Transfer & Paystack Payments: Review bank transfer receipts or accept card/transfer payments via Paystack.

EduMax Bravo CBT — UTME/SSCE Features:
- Mock exams that mirror the real CBT: Full timed papers, countdown, question palette, flag-for-review, auto-submit.
- Practice mode with instant explanations: Every wrong answer shows the correct option and reasoning.
- Past questions from 2015 to 2026: Over 56,000 verified JAMB UTME and WAEC SSCE questions by year and subject.
- Original quality-checked questions: Supplementary questions designed to assess the same syllabus concepts.
- Score ring and UTME/400 projection: Subject-by-subject performance and UTME total projection after every session.
- Automatic wrong-answer notebook: Every incorrect answer saved silently for focused revision.
- One activation, zero ongoing internet: Install, activate once, use entirely offline.

EduMax Bravo JSCE Features:
- Focused JSCE / BECE past question coverage.
- Timed mock exams in real CBT interface.
- Subject-by-subject drills aligned to JSCE syllabus.
- Instant scoring and wrong-answer revision list.
- 100% offline after one activation.

EduMax Bravo Central Features:
- Fully offline CBT server — no internet required on exam day.
- No installation required on student devices — any browser works.
- Simultaneous sittings across the whole lab.
- Admin exam builder: create papers, set duration, shuffle options, import questions.
- Instant, tamper-proof results recorded server-side on submission.
- Exportable reports: per-student scores, class averages, subject breakdowns.
`;
