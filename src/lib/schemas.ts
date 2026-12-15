
import { z } from "zod";
import { safeHttpsUrl } from "@/lib/platform/safeHttpsUrl";

// Inquiry Form Schema
export const inquirySchema = z.object({
  schoolName: z.string().trim().min(2, { message: "School name must be at least 2 characters." }).max(160),
  contactPerson: z.string().trim().min(2, { message: "Contact person name must be at least 2 characters." }).max(120),
  email: z.string().trim().email({ message: "Please enter a valid email address." }).max(254),
  phone: z.string().trim().min(10, { message: "Phone number must be at least 10 digits." }).max(32).optional().or(z.literal("")),
  service: z.enum(["CBT Software", "School Portal", "Website Design", "Academics Planning", "General Inquiry"], {
    error: "Please select a valid service.",
  }),
  message: z.string().trim().min(10, { message: "Message must be at least 10 characters." }).max(500, { message: "Message cannot exceed 500 characters." }),
});

export const noteCreateSchema = z.object({
  subjectSlug: z.string().min(1).max(120),
  topicSlug: z.string().min(1).max(120),
  lessonNumber: z.preprocess(
    (v) => {
      if (v === undefined || v === null) return null;
      if (typeof v === "string" && v.trim() === "") return null;
      if (typeof v === "string") return Number(v);
      return v;
    },
    z.number().int().min(1).max(10_000).nullable()
  ),
  title: z.string().min(3).max(200),
  content: z
    .string()
    .min(1)
    .max(200_000)
    .refine((v) => v.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().length >= 20, "Content must be at least 20 characters"),
  featuredImageUrl: z.string().url().max(2048).optional().or(z.literal("")),
  published: z.boolean().default(true),
});

export const topicNoteSuggestionCreateSchema = z.object({
  subjectSlug: z.string().min(1).max(120),
  topicSlug: z.string().min(1).max(120),
  lessonNumber: z.coerce.number().int().min(1).max(10_000),
  proposedContent: z.string().min(10).max(200_000),
  changeSummary: z.string().min(5).max(200),
});

export const suggestionVoteSchema = z.object({
  voteType: z.enum(["approve", "reject"]),
});

export const mcqCreateSchema = z.object({
  subjectSlug: z.string().min(1).max(120),
  topicSlug: z.string().min(1).max(120),
  lessonNumber: z.preprocess(
    (v) => {
      if (v === undefined || v === null) return null;
      if (typeof v === "string" && v.trim() === "") return null;
      if (typeof v === "string") return Number(v);
      return v;
    },
    z.number().int().min(1).max(10_000).nullable()
  ),
  questionText: z.string().min(10).max(10_000),
  questionTextJson: z.record(z.string(), z.unknown()).optional(),
  questionImageUrl: z.string().url().max(2048).optional().or(z.literal("")),
  optionAText: z.string().min(1).max(5_000),
  optionATextJson: z.record(z.string(), z.unknown()).optional(),
  optionAImageUrl: z.string().url().max(2048).optional().or(z.literal("")),
  optionBText: z.string().min(1).max(5_000),
  optionBTextJson: z.record(z.string(), z.unknown()).optional(),
  optionBImageUrl: z.string().url().max(2048).optional().or(z.literal("")),
  optionCText: z.string().min(1).max(5_000),
  optionCTextJson: z.record(z.string(), z.unknown()).optional(),
  optionCImageUrl: z.string().url().max(2048).optional().or(z.literal("")),
  optionDText: z.string().min(1).max(5_000),
  optionDTextJson: z.record(z.string(), z.unknown()).optional(),
  optionDImageUrl: z.string().url().max(2048).optional().or(z.literal("")),
  correctAnswer: z.enum(["A", "B", "C", "D"]),
  explanation: z.string().min(5).max(20_000),
  explanationJson: z.record(z.string(), z.unknown()).optional(),
});

export const essayCreateSchema = z.object({
  subjectSlug: z.string().min(1).max(120),
  topicSlug: z.string().min(1).max(120),
  lessonNumber: z.preprocess(
    (v) => {
      if (v === undefined || v === null) return null;
      if (typeof v === "string" && v.trim() === "") return null;
      if (typeof v === "string") return Number(v);
      return v;
    },
    z.number().int().min(1).max(10_000).nullable()
  ),
  questionText: z.string().min(10).max(10_000),
  referenceAnswer: z.string().max(100_000).optional().or(z.literal("")),
});

const secureHttpsUrlSchema = z.string().url().max(2048).refine((value) => safeHttpsUrl(value) !== null, "URL must use HTTPS and must not contain credentials");

export const templateUploadSchema = z.object({
  title: z.string().min(3).max(200),
  subjectSlug: z.string().min(1).max(120),
  topicSlug: z.string().max(120).optional().or(z.literal("")),
  lessonNumber: z.coerce.number().int().min(1).optional(),
  resourceType: z.enum(["slides", "worksheet", "scheme"]).default("slides"),
  description: z.string().min(10).max(5000),
  fileUrl: secureHttpsUrlSchema.optional().or(z.literal("")),
  previewImageUrl: secureHttpsUrlSchema.optional().or(z.literal("")),
});
