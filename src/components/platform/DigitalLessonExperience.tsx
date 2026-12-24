"use client";

import type { DigitalTechnologyLesson, LessonCheck } from "@/lib/platform/digital-technologies-ss-term1";
import { ArrowLeft, ArrowRight, BookOpen, Check, CircleHelp, ExternalLink, Film, Hand, Lightbulb, Monitor, Pencil, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

type Stage = "overview" | "introduction" | "starter" | "video" | "exit" | "complete";
const stageStyles = {
  introduction: { bg: "bg-[#d9f3f0]", card: "bg-[#eaf8f6]", border: "border-[#80d9ce]", label: "Introduction", kicker: "Prepare" },
  starter: { bg: "bg-[#e1f7df]", card: "bg-[#edf9eb]", border: "border-[#a5e59f]", label: "Starter quiz", kicker: "Activate prior learning" },
  video: { bg: "bg-[#f6e2f1]", card: "bg-[#fbf0f8]", border: "border-[#e8afd9]", label: "Lesson video", kicker: "Learn" },
  exit: { bg: "bg-[#fff3b9]", card: "bg-[#fff9d9]", border: "border-[#f3d75b]", label: "Exit quiz", kicker: "Check your learning" },
} as const;

const stageDecor = "pointer-events-none absolute hidden h-20 w-20 rounded-[30%] border-[18px] border-white/50 sm:block";

export function DigitalLessonExperience({
  lesson,
  backHref,
  previousHref,
  nextHref,
}: {
  lesson: DigitalTechnologyLesson;
  backHref: string;
  previousHref?: string;
  nextHref?: string;
}) {
  const [stage, setStage] = useState<Stage>("overview");
  const [quizIndex, setQuizIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [scores, setScores] = useState({ starter: 0, exit: 0 });
  const questionSet = stage === "starter" ? lesson.starterQuiz : stage === "exit" ? lesson.exitQuiz : [];
  const question = questionSet[quizIndex] as LessonCheck | undefined;
  const style = stage === "introduction" || stage === "starter" || stage === "video" || stage === "exit" ? stageStyles[stage] : undefined;

  function enter(next: Stage) {
    setStage(next);
    setQuizIndex(0);
    setSelected(null);
    setChecked(false);
    if (next === "starter" || next === "exit") setScores((previous) => ({ ...previous, [next]: 0 }));
  }

  function checkAnswer() {
    if (!question || selected === null || checked || (stage !== "starter" && stage !== "exit")) return;
    setChecked(true);
    setScores((previous) => ({ ...previous, [stage]: previous[stage] + (selected === question.answer ? 1 : 0) }));
  }

  function nextQuestion() {
    if (quizIndex + 1 >= questionSet.length) {
      if (stage === "starter") enter("video");
      else enter("complete");
      return;
    }
    setQuizIndex((index) => index + 1);
    setSelected(null);
    setChecked(false);
  }

  const title = lesson.title;
  const classLabel = lesson.classLevel.startsWith("JSS")
    ? `JSS ${lesson.classLevel.slice(3)}`
    : `SSS ${lesson.classLevel.slice(2)}`;
  const courseLabel = `${classLabel} · Digital Technologies`;

  return (
    <main className={`relative min-h-[calc(100vh-8rem)] overflow-hidden px-3 py-6 sm:px-6 sm:py-10 ${style?.bg ?? "bg-[#f4e8f3] dark:bg-[#0b0f14]"}`}>
      <div className={`${stageDecor} left-[4%] top-[30%] -rotate-12`} aria-hidden="true" />
      <div className={`${stageDecor} right-[5%] top-[56%] rotate-12`} aria-hidden="true" />
      <div className={`${stageDecor} bottom-6 left-[13%] rotate-45`} aria-hidden="true" />
      <div className="relative mx-auto max-w-5xl">
        <section className={`min-h-[min(760px,calc(100vh-11rem))] rounded-[28px] border-2 border-white bg-white shadow-sm ${stage === "overview" || stage === "complete" ? "p-5 sm:p-10" : "p-5 sm:px-12 sm:py-8"}`}>
          <div className="flex items-center justify-between gap-4">
            {stage === "overview" || stage === "complete" ? (
              <Link href={backHref} className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-slate-800 hover:underline"><ArrowLeft className="h-4 w-4" /> View all lessons</Link>
            ) : (
              <button type="button" onClick={() => enter("overview")} className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-slate-800 hover:underline"><ArrowLeft className="h-4 w-4" /> Lesson overview</button>
            )}
            {style ? <div className="inline-flex items-center gap-2 text-sm font-bold text-slate-900"><span className={`flex h-8 w-8 items-center justify-center rounded-full ${style.card}`}><StageIcon stage={stage} /></span>{style.label}</div> : null}
            {stage === "starter" || stage === "exit" ? <div className="text-sm font-bold text-slate-900">{quizIndex + 1} of {questionSet.length}</div> : null}
          </div>

          {stage === "overview" ? (
            <div className="grid gap-10 pb-8 pt-8 md:grid-cols-[0.9fr_1.1fr] md:items-start md:pt-12">
              <div>
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#e8d0e5] text-slate-900"><Monitor className="h-10 w-10" strokeWidth={1.5} /></div>
                <p className="mt-4 text-xs font-medium text-slate-500">{courseLabel} · First Term · Week {lesson.week}</p>
                <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-4xl">{title}</h1>
                <div className="mt-7">
                  <h2 className="text-sm font-bold text-slate-900">Lesson outcome</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{lesson.outcome}</p>
                </div>
                <div className="mt-5 flex flex-wrap gap-2">{lesson.competencies.map((competency) => <span key={competency} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{competency}</span>)}</div>
              </div>
              <div className="space-y-3">
                <StageCard stage="introduction" onClick={() => enter("introduction")} />
                <StageCard stage="starter" count={lesson.starterQuiz.length} onClick={() => enter("starter")} />
                <StageCard stage="video" onClick={() => enter("video")} />
                <StageCard stage="exit" count={lesson.exitQuiz.length} onClick={() => enter("exit")} />
              </div>
            </div>
          ) : null}

          {stage === "introduction" ? (
            <div className="mx-auto max-w-3xl pb-8 pt-9 sm:pt-12">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-teal-800">{courseLabel} · Week {lesson.week}</p>
              <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-4xl">{lesson.title}</h1>
              <h2 className="mt-8 text-xl font-bold text-slate-950">{lesson.intro}</h2>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <section className="rounded-2xl bg-[#e5f5f3] p-5"><div className="flex items-center gap-2 text-sm font-bold"><CircleHelp className="h-4 w-4" /> Learning goals</div><ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">{lesson.successCriteria.map((item) => <li key={item}>{item}</li>)}</ul></section>
                <section className="rounded-2xl bg-slate-50 p-5"><div className="flex items-center gap-2 text-sm font-bold"><Pencil className="h-4 w-4" /> Equipment</div><ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">{lesson.equipment.map((item) => <li key={item}>{item}</li>)}</ul></section>
              </div>
              <div className="mt-6 space-y-4">{lesson.teachingPoints.map((point, index) => <section key={point.heading} className="rounded-2xl border border-slate-200 p-5"><h3 className="font-bold text-slate-950">{index + 1}. {point.heading}</h3><p className="mt-2 text-sm leading-6 text-slate-700">{point.detail}</p></section>)}</div>
              <section className="mt-6 rounded-2xl border border-teal-100 bg-[#f3fbfa] p-5"><div className="flex items-center gap-2 font-bold text-slate-950"><Lightbulb className="h-4 w-4" /> {lesson.activity.heading}</div><ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-700">{lesson.activity.instructions.map((instruction) => <li key={instruction}>{instruction}</li>)}</ol></section>
              <button type="button" onClick={() => enter("starter")} className="mt-7 inline-flex min-h-12 items-center rounded-xl bg-slate-950 px-5 text-sm font-bold text-white hover:bg-slate-800">Start starter quiz <ArrowRight className="ml-2 h-4 w-4" /></button>
            </div>
          ) : null}

          {stage === "starter" || stage === "exit" ? (
            <div className="mx-auto max-w-3xl pb-10 pt-12 sm:pt-16">
              <div className="mb-7 flex items-center gap-3"><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${style?.card}`}><StageIcon stage={stage} /></span><div><p className="text-sm font-bold text-slate-950">{stage === "starter" ? "Starter quiz" : "Exit quiz"}</p><p className="text-xs text-slate-600">{stage === "starter" ? "Activate what you already know" : "Check your learning"}</p></div></div>
              {question ? (
                <>
                  <h1 className="text-2xl font-extrabold leading-snug text-slate-950 sm:text-3xl">{question.prompt}</h1>
                  <p className="mt-4 inline-flex rounded bg-slate-100 px-2 py-1 text-xs font-bold text-slate-700">Select one answer</p>
                  <div className="mt-5 space-y-3">
                    {question.options.map((option, index) => {
                      const isCorrect = checked && index === question.answer;
                      const isWrong = checked && selected === index && index !== question.answer;
                      return <button key={option} type="button" disabled={checked} onClick={() => setSelected(index)} aria-pressed={selected === index} className={`flex min-h-12 w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition ${isCorrect ? "border-emerald-500 bg-emerald-100" : isWrong ? "border-rose-400 bg-rose-50" : selected === index ? "border-slate-800 bg-slate-100" : "border-transparent bg-slate-50 hover:bg-slate-100"}`}><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-slate-500 bg-white">{selected === index ? <span className="h-2.5 w-2.5 rounded-full bg-slate-900" /> : null}</span>{option}</button>;
                    })}
                  </div>
                  {checked ? <p role="status" className="mt-4 rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-700">{question.feedback}</p> : null}
                  <div className="mt-6 flex justify-end">{checked ? <button type="button" onClick={nextQuestion} className="inline-flex min-h-11 items-center rounded-lg bg-slate-950 px-5 text-sm font-bold text-white">{quizIndex + 1 === questionSet.length ? stage === "starter" ? "Continue to lesson video" : "See your results" : "Next question"}<ArrowRight className="ml-2 h-4 w-4" /></button> : <button type="button" onClick={checkAnswer} disabled={selected === null} className="min-h-11 rounded-lg bg-slate-950 px-5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">Check answer</button>}</div>
                </>
              ) : <p className="text-sm text-slate-600">No questions have been prepared for this stage yet.</p>}
            </div>
          ) : null}

          {stage === "video" ? (
            <div className="mx-auto max-w-3xl pb-10 pt-12 sm:pt-16">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-fuchsia-800">{courseLabel} · Week {lesson.week}</p>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">{lesson.title}</h1>
              <div className="mt-8 rounded-2xl border border-fuchsia-100 bg-[#fbf0f8] p-6 sm:p-8">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-900"><Film className="h-7 w-7" /></div>
                <h2 className="mt-5 text-xl font-bold text-slate-950">Video being curated</h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-slate-700">We’re preparing a teacher-reviewed video that supports this Nigerian curriculum topic. For now, use the lesson explanation and activity above; no unverified link is shown.</p>
                <div className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-slate-600"><ShieldCheck className="h-4 w-4" /> Link will be checked for relevance, safety and availability before publishing</div>
              </div>
              <button type="button" onClick={() => enter("exit")} className="mt-7 inline-flex min-h-12 items-center rounded-xl bg-slate-950 px-5 text-sm font-bold text-white">Continue to exit quiz <ArrowRight className="ml-2 h-4 w-4" /></button>
            </div>
          ) : null}

          {stage === "complete" ? (
            <div className="mx-auto max-w-2xl pb-10 pt-14 text-center sm:pt-24">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-800"><Check className="h-8 w-8" /></span>
              <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-950">Lesson complete</h1>
              <p className="mt-3 text-slate-600">You scored {scores.exit} out of {lesson.exitQuiz.length} on the exit quiz.</p>
              <p className="mt-2 text-sm text-slate-600">{lesson.outcome}</p>
              <div className="mt-8 flex flex-wrap justify-center gap-3"><button type="button" onClick={() => enter("overview")} className="min-h-11 rounded-lg border border-slate-300 px-4 text-sm font-bold text-slate-800">Review lesson</button>{nextHref ? <Link href={nextHref} className="inline-flex min-h-11 items-center rounded-lg bg-slate-950 px-4 text-sm font-bold text-white">Next lesson <ArrowRight className="ml-2 h-4 w-4" /></Link> : <Link href={backHref} className="inline-flex min-h-11 items-center rounded-lg bg-slate-950 px-4 text-sm font-bold text-white">All lessons</Link>}</div>
            </div>
          ) : null}

          {stage === "overview" ? <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500"><span>EduMax · Nigerian secondary curriculum</span>{previousHref ? <Link className="font-semibold text-slate-700 hover:underline" href={previousHref}>Previous topic</Link> : <span />}</div> : null}
        </section>
        {stage !== "overview" && stage !== "complete" ? <div className="mt-3 flex items-center justify-between px-1 text-xs font-medium text-slate-600"><span>EduMax Learn · {courseLabel}</span>{nextHref ? <Link href={nextHref} className="inline-flex items-center gap-1 hover:underline">Next topic <ExternalLink className="h-3 w-3" /></Link> : <span />}</div> : null}
      </div>
    </main>
  );
}

function StageIcon({ stage }: { stage: Stage }) {
  if (stage === "introduction") return <Hand className="h-4 w-4" />;
  if (stage === "starter") return <CircleHelp className="h-4 w-4" />;
  if (stage === "video") return <Film className="h-4 w-4" />;
  if (stage === "exit") return <BookOpen className="h-4 w-4" />;
  return <BookOpen className="h-4 w-4" />;
}

function StageCard({ stage, count, onClick }: { stage: "introduction" | "starter" | "video" | "exit"; count?: number; onClick: () => void }) {
  const style = stageStyles[stage];
  return (
    <button type="button" onClick={onClick} className={`group flex min-h-[66px] w-full items-center gap-4 rounded-xl border px-4 py-3 text-left transition hover:-translate-y-0.5 hover:shadow-sm ${style.card} ${style.border}`}>
      <span className="flex h-9 w-9 items-center justify-center text-slate-800"><StageIcon stage={stage} /></span>
      <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-950">{style.label}</span><span className="mt-0.5 block text-xs text-slate-600">{stage === "introduction" ? "Prepare" : stage === "starter" ? `Activate · ${count ?? 0} questions` : stage === "video" ? "Learn · video link pending review" : `Check · ${count ?? 0} questions`}</span></span>
      <ArrowRight className="h-4 w-4 shrink-0 text-slate-900 transition-transform group-hover:translate-x-1" />
    </button>
  );
}
