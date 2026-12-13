// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { sanitizeRichHtml } from "@/lib/platform/richText";

describe("rich text HTML security", () => {
  it("sanitizes descendants of unrecognized wrapper elements", () => {
    const html = sanitizeRichHtml('<custom-box><img src="x" onerror="alert(1)"><a href="javascript:alert(1)" onclick="alert(2)">open</a></custom-box>');
    const parsed = new DOMParser().parseFromString(html, "text/html");

    expect(parsed.querySelector("img")).toBeNull();
    expect(parsed.querySelector("a")).toBeNull();
    expect(parsed.body.textContent).toBe("open");
    expect(html).not.toContain("onerror");
    expect(html).not.toContain("onclick");
  });

  it("removes active content and event handler attributes", () => {
    const html = sanitizeRichHtml('<p onclick="alert(1)">safe<script><img src="x" onerror="alert(2)"></script><iframe srcdoc="<script>alert(3)</script>"></iframe></p>');
    const parsed = new DOMParser().parseFromString(html, "text/html");

    expect(parsed.querySelector("script, iframe, img")).toBeNull();
    expect(parsed.querySelector("[onclick], [onerror], [srcdoc]")).toBeNull();
    expect(parsed.body.textContent).toBe("safe");
  });

  it("permits only HTTPS links and the exact Cloudinary image host", () => {
    const html = sanitizeRichHtml(
      '<a href="https://example.com/path" onclick="alert(1)">safe link</a>' +
        '<img src="https://res.cloudinary.com/demo/image/upload/a.png" onerror="alert(1)">' +
        '<img src="https://evilres.cloudinary.com/demo/image/upload/a.png">' +
        '<img src="https://user@res.cloudinary.com/demo/image/upload/a.png">' +
        '<img src="https://res.cloudinary.com:8443/demo/image/upload/a.png">' +
        '<a href="data:text/html,<script>alert(1)</script>">bad link</a>' +
        '<a href="http://example.com/legacy">insecure link</a>' +
        '<a href="https://trusted.example@evil.example/path">credential link</a>'
    );
    const parsed = new DOMParser().parseFromString(html, "text/html");

    expect(parsed.querySelectorAll("a")).toHaveLength(1);
    expect(parsed.querySelector("a")?.getAttribute("rel")).toBe("noreferrer noopener");
    expect(parsed.querySelectorAll("img")).toHaveLength(1);
    expect(parsed.querySelector("img")?.getAttribute("src")).toBe("https://res.cloudinary.com/demo/image/upload/a.png");
    expect(parsed.querySelector("[onclick], [onerror]")).toBeNull();
  });
});
