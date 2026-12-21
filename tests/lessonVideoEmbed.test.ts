import { describe, expect, it } from "vitest";
import { lessonVideoEmbed } from "../src/lib/platform/lessonVideoEmbed";

describe("lessonVideoEmbed", () => {
  it("supports common YouTube links", () => {
    for (const url of ["https://www.youtube.com/watch?v=abcdefghijk", "https://youtu.be/abcdefghijk",
      "https://youtube.com/shorts/abcdefghijk", "https://www.youtube.com/embed/abcdefghijk"]) {
      expect(lessonVideoEmbed(url)).toBe("https://www.youtube-nocookie.com/embed/abcdefghijk");
    }
  });
  it("supports Vimeo and leaves other providers as links", () => {
    expect(lessonVideoEmbed("https://vimeo.com/123456")).toBe("https://player.vimeo.com/video/123456");
    expect(lessonVideoEmbed("https://dai.ly/x123abc")).toBe("https://www.dailymotion.com/embed/video/x123abc");
    expect(lessonVideoEmbed("https://example.com/video")).toBeNull();
    expect(lessonVideoEmbed("not a URL")).toBeNull();
  });
});

