// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { DigitalLessonExperience } from "@/components/platform/DigitalLessonExperience";
import { getDigitalTechnologyLesson } from "@/lib/platform/digital-technologies-ss-term1";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => <a href={href} {...props}>{children}</a>,
}));

afterEach(() => cleanup());

describe("Digital Technologies lesson stages", () => {
  it("moves from the Oak-inspired overview through introduction, quizzes and pending video state", () => {
    const lesson = getDigitalTechnologyLesson("SS1", 1, "First Term");
    expect(lesson).toBeDefined();
    render(<DigitalLessonExperience lesson={lesson!} backHref="/learn/subjects" />);

    expect(screen.getByRole("heading", { name: lesson!.title })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Introduction/ }));
    expect(screen.getByRole("heading", { name: /Think about the last time/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Start starter quiz/ }));

    fireEvent.click(screen.getByRole("button", { name: /A mobile banking app/ }));
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    expect(screen.getByRole("status").textContent).toContain("An app is software");
    fireEvent.click(screen.getByRole("button", { name: /Next question/ }));
    fireEvent.click(screen.getByRole("button", { name: /Devices, software, data and people/ }));
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    fireEvent.click(screen.getByRole("button", { name: /Continue to lesson video/ }));

    expect(screen.getByRole("heading", { name: "Video being curated" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Continue to exit quiz/ }));
    fireEvent.click(screen.getByRole("button", { name: /It is part of a digital system/ }));
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    fireEvent.click(screen.getByRole("button", { name: /Next question/ }));
    fireEvent.click(screen.getByRole("button", { name: /Check the recipient and protect your sign-in details/ }));
    fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
    fireEvent.click(screen.getByRole("button", { name: /See your results/ }));
    expect(screen.getByRole("heading", { name: "Lesson complete" })).toBeTruthy();
    expect(screen.getByText("You scored 2 out of 2 on the exit quiz.")).toBeTruthy();
  });
});
