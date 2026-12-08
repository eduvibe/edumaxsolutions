import {
  Users,
  FileText,
  MessageCircle,
  CreditCard,
  BookOpen,
  Calendar,
  BarChart3,
  QrCode,
} from "lucide-react";

const featureGroups = [
  {
    heading: "Manage",
    description: "Students, parents, staff, classes and subjects in one place.",
    items: [
      {
        icon: <Users className="h-5 w-5" />,
        title: "Student & Staff Records",
        body: "Centralised information system for student records, demographics, academic history, and staff details.",
      },
      {
        icon: <BookOpen className="h-5 w-5" />,
        title: "Record Import & Class Assignment",
        body: "Bulk-import existing records and assign teachers to classes in minutes, not hours.",
      },
      {
        icon: <BarChart3 className="h-5 w-5" />,
        title: "Role-Based Access",
        body: "Separate portals and permissions for admins, teachers, parents, and students — everyone sees only what they need.",
      },
    ],
  },
  {
    heading: "Deliver Results",
    description: "From scores to printed report cards with a single workflow.",
    items: [
      {
        icon: <FileText className="h-5 w-5" />,
        title: "Scores, Grading & Templates",
        body: "Flexible grading schemes, custom result templates, and subject-wise score entry for every term.",
      },
      {
        icon: <Calendar className="h-5 w-5" />,
        title: "Timetables & Attendance",
        body: "Class and examination timetables. Attendance records with comments and learning-domain assessments.",
      },
      {
        icon: <QrCode className="h-5 w-5" />,
        title: "Printable Report Cards",
        body: "Generate and print report cards and transcripts. QR verification is available where configured.",
      },
    ],
  },
  {
    heading: "Connect Families",
    description: "Parents stay informed without chasing teachers.",
    items: [
      {
        icon: <MessageCircle className="h-5 w-5" />,
        title: "Announcements & Messaging",
        body: "School-wide or class-level announcements, direct messages, and push notifications to parent devices.",
      },
      {
        icon: <BookOpen className="h-5 w-5" />,
        title: "Parent Portal Access",
        body: "Parents view permitted results, timetables, and learning resources from their own secure login.",
      },
    ],
  },
  {
    heading: "Track Fees",
    description: "Full financial visibility for school administration.",
    items: [
      {
        icon: <CreditCard className="h-5 w-5" />,
        title: "Fee Structures & Payment Status",
        body: "Define term fee structures, track balances, and see payment status per student at a glance.",
      },
      {
        icon: <CreditCard className="h-5 w-5" />,
        title: "Bank Transfer & Paystack Payments",
        body: "Review bank transfer receipts or accept card and transfer payments directly via Paystack (subject to setup).",
      },
    ],
  },
];

export function PrimePortalFeatures() {
  return (
    <section id="features" className="py-20 md:py-28 bg-background">
      <div className="container mx-auto px-4 md:px-6">

        <div className="max-w-2xl mb-16">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground mb-4">
            What it does
          </p>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground leading-tight">
            Everything your school needs.<br />Nothing extra to manage.
          </h2>
          <p className="mt-4 text-base text-muted-foreground leading-relaxed">
            Features and permissions are confirmed at onboarding and tailored to your school&apos;s structure.
          </p>
        </div>

        <div className="space-y-16">
          {featureGroups.map((group) => (
            <div key={group.heading}>
              {/* Group header */}
              <div className="border-t border-border pt-8 mb-8">
                <h3 className="text-xl font-bold text-foreground">{group.heading}</h3>
                <p className="text-sm text-muted-foreground mt-1">{group.description}</p>
              </div>

              {/* Feature items */}
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {group.items.map((item, i) => (
                  <div
                    key={item.title}
                    className="flex gap-4 animate-in fade-in slide-in-from-bottom-6 duration-500 ease-out"
                    style={{ animationDelay: `${i * 80}ms` }}
                  >
                    <div className="shrink-0 mt-0.5 p-2 rounded-lg bg-foreground/6 text-foreground">
                      {item.icon}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-foreground">{item.title}</h4>
                      <p className="text-sm text-muted-foreground leading-relaxed mt-1">{item.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
