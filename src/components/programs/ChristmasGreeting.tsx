"use client";

import { useEffect, useState } from "react";

const greetings = [
  "Merry Christmas!",
  "Wishing you joy and peace",
  "Season’s greetings",
  "A joyful Christmas to every family",
];
const burstPositions = [
  "-35px, -16px", "-24px, -31px", "-4px, -38px", "18px, -32px",
  "34px, -13px", "38px, 8px", "22px, 30px", "0px, 36px",
  "-24px, 28px", "-39px, 7px", "-17px, 0px", "17px, 1px",
];

export function ChristmasGreeting() {
  const [index, setIndex] = useState(0);
  const [burst, setBurst] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex(current => (current + 1) % greetings.length);
      setBurst(current => current + 1);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);
  return <div className="mx-auto mt-5 flex min-h-16 flex-col items-center justify-center text-center" aria-live="off" aria-atomic="true">
    <div className="relative px-10 py-2">
      {burst > 0 && burstPositions.map((position, particle) => <span key={`${burst}-${particle}`} aria-hidden="true" className={`greeting-particle greeting-particle-${particle % 4}`} style={{ "--burst-x": position.split(", ")[0], "--burst-y": position.split(", ")[1] } as React.CSSProperties}/>) }
      <p key={index} className="greeting-burst font-serif text-xl font-semibold text-[#183456] sm:text-2xl">{greetings[index]}</p>
    </div>
    <p className="text-xs text-[#667085]">Distinct Star Schools</p>
  </div>;
}
