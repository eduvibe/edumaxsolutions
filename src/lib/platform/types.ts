export type Id = string;

export type TeacherPublicProfile = {
  id: Id;
  name: string;
  profileImageUrl?: string | null;
  bio?: string | null;
  subjectSpecialty?: string | null;
  dateJoined: string;
  role: "teacher" | "admin";
};

export type Subject = {
  id: Id;
  name: string;
  slug: string;
  keyStages?: string[] | null;
  isNew?: boolean | null;
};

export type Topic = {
  id: Id;
  subjectId: Id;
  name: string;
  slug: string;
  description?: string | null;
  learningOutcome?: string | null;
  yearGroup?: string | null;
  thread?: string | null;
  metadata?: Record<string, unknown> | null;
  lessonCount?: number | null;
  schoolSection?: "primary" | "jss" | "sss" | null;
};

export type Lesson = {
  id: Id;
  topicId: Id;
  lessonNumber: number;
  title: string;
  objective?: string | null;
  metadata?: Record<string, unknown> | null;
};

export type SchemeClassLevel = "JSS1" | "JSS2" | "JSS3" | "SS1" | "SS2" | "SS3";
export type SchemeTerm = "First Term" | "Second Term" | "Third Term" | "Term not specified";

export type SchemeWeekSummary = {
  id: Id;
  classLevel: SchemeClassLevel;
  levelName: string;
  schoolSection: "jss" | "sss";
  classOrder: number;
  term: SchemeTerm;
  termOrder: number;
  subjectName: string;
  subjectSlug: string;
  sequenceNumber: number;
  sourceWeekLabel: string;
  weekNumber: number | null;
  topic: string;
  sourcePage: number | null;
};

export type SchemeOfWorkWeek = {
  id: Id;
  classLevel: SchemeClassLevel;
  levelName: string;
  schoolSection: "jss" | "sss";
  classOrder: number;
  term: SchemeTerm;
  termOrder: number;
  subjectName: string;
  subjectSlug: string;
  sequenceNumber: number;
  sourceWeekLabel: string;
  weekNumber: number | null;
  topic: string;
  content: string;
  subtopics: string[];
  sourcePage: number | null;
  subjectHeaderPage: number | null;
  termStartPage: number | null;
  details: Record<string, unknown>;
};

export type Note = {
  id: Id;
  title: string;
  content: string;
  subjectId: Id;
  topicId: Id;
  lessonNumber?: number | null;
  authorId: Id;
  featuredImageUrl?: string | null;
  dateCreated: string;
  dateUpdated?: string | null;
  views: number;
  published: boolean;
};

export type McqOptionKey = "A" | "B" | "C" | "D";

export type RichTextContent = Record<string, unknown>;

export type McqQuestion = {
  id: Id;
  subjectId: Id;
  topicId: Id;
  lessonNumber?: number | null;
  authorId: Id;
  questionText: string;
  questionTextJson?: RichTextContent | null;
  questionImageUrl?: string | null;
  optionAText: string;
  optionATextJson?: RichTextContent | null;
  optionAImageUrl?: string | null;
  optionBText: string;
  optionBTextJson?: RichTextContent | null;
  optionBImageUrl?: string | null;
  optionCText: string;
  optionCTextJson?: RichTextContent | null;
  optionCImageUrl?: string | null;
  optionDText: string;
  optionDTextJson?: RichTextContent | null;
  optionDImageUrl?: string | null;
  correctAnswer: McqOptionKey;
  explanation: string;
  explanationJson?: RichTextContent | null;
  dateCreated: string;
};

export type EssayQuestion = {
  id: Id;
  subjectId: Id;
  topicId: Id;
  lessonNumber?: number | null;
  authorId: Id;
  questionText: string;
  referenceAnswer?: string | null;
  dateCreated: string;
};

export type PresentationTemplate = {
  id: Id;
  title: string;
  description: string;
  subjectCategory: string;
  subjectId?: Id | null;
  topicId?: Id | null;
  resourceType?: "slides" | "worksheet" | "scheme" | null;
  lessonNumber?: number | null;
  fileUrl: string;
  previewImageUrl?: string | null;
  uploadedBy: Id;
  dateUploaded: string;
  downloads: number;
};

export type LessonVideo = {
  id: Id;
  subjectId: Id;
  topicId: Id;
  lessonNumber: number;
  authorId: Id;
  title: string;
  videoUrl: string;
  dateCreated: string;
};

export type TopicResources = {
  topic: Topic;
  subject: Subject;
  notes: Note[];
  questions: McqQuestion[];
  essays: EssayQuestion[];
  templates: PresentationTemplate[];
};
