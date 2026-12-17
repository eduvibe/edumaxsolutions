"use client";

import { useEffect, useState, type CSSProperties } from "react";

const greetings = [
  "Merry Christmas!",
  "Wishing you joy and peace",
  "Season’s greetings",
  "A joyful Christmas to every family",
];
const colors = ["#a21d2a", "#c99a35", "#31563a", "#183456"];
const angles = Array.from({ length: 12 }, (_, index) => index * 30);
const bursts = [0, 1];

export function ChristmasGreeting() {
  const [index, setIndex] = useState(0);
  const [burst, setBurst] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex(current => (current + 1) % greetings.length);
      setBurst(current => current + 1);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);
  return <div className="relative mt-4 flex min-h-[68px] max-w-[440px] items-center justify-center overflow-visible text-center" aria-live="off">
    {bursts.map((_, burstIndex) => <span key={`${burst}-${burstIndex}`} aria-hidden="true" className={`greeting-firework greeting-firework-${burstIndex}`}>
      {angles.map((angle, index) => <i key={angle} className="greeting-ray" style={{
        "--ray-angle": `${angle}deg`,
        "--ray-distance": `${30 + (index % 3) * 8}px`,
        "--ray-delay": `${(index % 4) * 25}ms`,
        "--ray-color": colors[(index + burstIndex) % colors.length],
      } as CSSProperties}/>)}
      <i className="greeting-firework-core"/>
    </span>)}
    <p key={index} className="greeting-message relative z-10 px-2 font-serif text-lg font-semibold text-[#8b1722] sm:text-xl">{greetings[index]}</p>
  </div>;
}
