import { describe, expect, it } from "vitest";
import { GET as topicZip } from "@/app/api/topics/[topicSlug]/download/route";
import { GET as lessonZip } from "@/app/api/topics/[topicSlug]/lessons/[lessonNumber]/download/route";
import { GET as templateDownload } from "@/app/api/templates/[templateId]/route";
import { GET as templateList } from "@/app/api/templates/route";
import type { NextRequest } from "next/server";

const request = new Request("https://example.test/api/resources") as NextRequest;

describe("teacher resource download authorization", () => {
  it("requires an authenticated teacher role for topic and lesson ZIP downloads", async () => {
    const topic = await topicZip(request, { params: Promise.resolve({ topicSlug: "sample-topic" }) });
    const lesson = await lessonZip(request, { params: Promise.resolve({ topicSlug: "sample-topic", lessonNumber: "1" }) });

    for (const response of [topic, lesson]) {
      expect(response.status).toBe(401);
      expect(await response.json()).toMatchObject({ signInUrl: "/learn/teacher/login" });
    }
  });

  it("keeps Browse Resources templates available without a teacher session", async () => {
    const template = await templateDownload(request, { params: Promise.resolve({ templateId: "sample-template" }) });
    const templates = await templateList();

    expect(template.status).not.toBe(401);
    expect(templates.status).toBe(200);
  });
});
