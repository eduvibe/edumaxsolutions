"use client";

import { useEffect, useState } from "react";

const START_AT = new Date("2026-12-16T10:00:00+01:00").getTime();
type ClockParts = { days: number; hours: number; minutes: number; seconds: number };
function splitTime(totalSeconds: number): ClockParts {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return { days, hours, minutes, seconds: seconds % 60 };
}
const pad = (value: number) => String(value).padStart(2, "0");

function Countdown({ now }: { now: number | null }) {
  const beforeStart = now === null || now < START_AT;
  const time = splitTime(now === null ? 0 : Math.max(0, (START_AT - now) / 1000));
  return <div className="min-w-0 flex-1 py-2 sm:flex-none">
    <p className="text-[11px] font-semibold uppercase tracking-[.12em] text-[#667085]">{beforeStart ? "Concert begins in" : "Concert has started"}</p>
    <p className="mt-1 font-mono text-xl font-semibold tabular-nums tracking-tight text-[#183456] sm:text-2xl" aria-label={beforeStart ? `${time.days} days, ${time.hours} hours, ${time.minutes} minutes, ${time.seconds} seconds until the concert` : "The concert has started"}>
      {beforeStart ? <>{time.days > 0 && <><span>{pad(time.days)}</span><span className="mx-1 text-sm font-normal text-[#667085]">d</span></>}<span>{pad(time.hours)}</span><span className="text-[#98a2b3]">:</span><span>{pad(time.minutes)}</span><span className="text-[#98a2b3]">:</span><span>{pad(time.seconds)}</span></> : "NOW"}
    </p>
  </div>;
}

function Elapsed({ now }: { now: number | null }) {
  const started = now !== null && now >= START_AT;
  const time = splitTime(now === null ? 0 : Math.max(0, (now - START_AT) / 1000));
  const totalHours = time.days * 24 + time.hours;
  return <div className="min-w-0 flex-1 border-l border-[#d9dee7] py-2 pl-5 sm:flex-none sm:pl-7">
    <p className="text-[11px] font-semibold uppercase tracking-[.12em] text-[#667085]">{started ? "Time since start" : "Elapsed event time"}</p>
    <p className="mt-1 font-mono text-xl font-semibold tabular-nums tracking-tight text-[#183456] sm:text-2xl" aria-label={started ? `${totalHours} hours, ${time.minutes} minutes, ${time.seconds} seconds since the concert started` : "Count-up timer starts when the concert begins"}>
      {started ? <><span>{pad(totalHours)}</span><span className="text-[#98a2b3]">:</span><span>{pad(time.minutes)}</span><span className="text-[#98a2b3]">:</span><span>{pad(time.seconds)}</span></> : "00:00:00"}
    </p>
    {!started && <p className="mt-0.5 text-[11px] text-[#667085]">Starts at 10:00 a.m.</p>}
  </div>;
}

export function ConcertTimers() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, []);
  return <div className="mt-6 flex max-w-xl divide-x-0 border-y border-[#e4e7ec] sm:divide-x sm:border-y-0 sm:py-1" aria-label="Concert timers">
    <Countdown now={now}/><Elapsed now={now}/>
  </div>;
}
