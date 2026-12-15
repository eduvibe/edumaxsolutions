import Link from "next/link";
import { CalendarDays, Clock3, MapPin, Music2, Sparkles } from "lucide-react";

const schedule = [
  ["Prayer", "Parent"],
  ["Welcome Address", "Mrs Duru"],
  ["Hymn 1 — O Come, All Ye Faithful", ""],
  ["1st Bible Reading — Genesis 3:15", "Seun Famoriyo"],
  ["Prep", ""],
  ["Reception 1", ""],
  ["2nd Bible Reading — Genesis 22:18", "Bryan Ugochukwu"],
  ["Ballet Presentation", ""],
  ["Reception 2", ""],
  ["Nursery", ""],
  ["Hymn 2 — Joy to the World", ""],
  ["3rd Bible Reading — Isaiah 9:6", "Mrs Atiba"],
  ["Year 5", ""],
  ["Year 1", ""],
  ["Dance Presentation", ""],
  ["4th Bible Reading — Isaiah 40:3", "Mrs Akhaebele"],
  ["Guess Game", ""],
  ["Year 2", ""],
  ["Year 4", ""],
  ["Music Presentation", ""],
  ["Raffle Draw", ""],
  ["Year 6", ""],
  ["Year 3", ""],
  ["Vote of Thanks", "Mrs Osibowale"],
] as const;

const hymnOne = [
  { verse: "O come, all ye faithful, joyful and triumphant,\nO come ye, O come ye to Bethlehem!\nCome, and behold Him, born the King of angels!", refrain: true },
  { verse: "God of God, Light of Light,\nlo, He abhors not the virgin’s womb;\nvery God, begotten, not created;", refrain: true },
  { verse: "Sing, choirs of angels; sing in exultation;\nsing, all ye citizens of heaven above!\nGlory to God, all glory in the highest!", refrain: true },
  { verse: "Yea, Lord, we greet Thee, born this happy morning;\nJesus, to Thee be all glory given!\nWord of the Father, now in flesh appearing!", refrain: true },
];
const refrain = "O come, let us adore Him;\nO come, let us adore Him;\nO come, let us adore Him, Christ, the Lord!";
const hymnTwo = [
  "Joy to the world; the Lord is come;\nLet Earth receive her King;\nLet ev’ry heart prepare him room,\nAnd heav’n and nature sing.",
  "Joy to the Earth, the Saviour reigns;\nOur mortal songs employ,\nWhile fields and floods, rocks, hills and plains,\nRepeat the sounding joy.",
  "No more let sins and sorrows grow,\nNor thorns infest the ground,\nHe comes to make his blessings flow\nFar as the curse is found.",
  "He rules the world with truth and grace,\nAnd makes the nations prove\nThe glories of his righteousness,\nAnd wonders of his love.",
];

function HymnSection({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return <section id={`hymn-${number}`} className="concert-card-enter scroll-mt-6 overflow-hidden rounded-[1.75rem] border border-[#efddbd] bg-[#fffdf8] shadow-[0_12px_35px_rgba(83,30,18,.08)]">
    <header className="flex items-center gap-3 bg-gradient-to-r from-[#8d111a] via-[#bb1d24] to-[#8d111a] px-5 py-4 text-white sm:px-7"><span className="grid h-9 w-9 place-items-center rounded-full border border-[#f3ce73]/70 bg-[#f2c75f]/15 text-sm font-bold text-[#ffe6a0]">{number}</span><div><p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#f5d58b]">Congregational hymn</p><h2 className="font-serif text-xl font-bold sm:text-2xl">{title}</h2></div><Music2 className="ml-auto hidden text-[#f5d58b] sm:block" size={22}/></header>
    <div className="p-5 sm:p-8">{children}</div>
  </section>;
}

export function ChristmasConcertProgram() {
  return <main className="min-h-screen overflow-hidden bg-[#f8f2e7] text-[#331b18]">
    <div className="relative isolate overflow-hidden bg-[#740b13] text-white">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_5%,rgba(214,154,44,.32),transparent_36%),radial-gradient(ellipse_at_5%_70%,rgba(183,25,32,.5),transparent_38%),linear-gradient(145deg,#53060d,#8f1018_58%,#5d080f)]"/>
      <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full border border-[#f3ce73]/15 concert-orbit"/><div className="pointer-events-none absolute -right-10 -top-16 h-60 w-60 rounded-full border border-[#f3ce73]/20 concert-orbit concert-orbit-slow"/>
      <span aria-hidden="true" className="concert-star absolute left-[12%] top-[22%] text-2xl text-[#ffe39a]">✦</span><span aria-hidden="true" className="concert-star concert-star-delay absolute right-[22%] top-[18%] text-lg text-[#ffe39a]">✧</span><span aria-hidden="true" className="concert-star concert-star-delay-2 absolute right-[12%] top-[56%] text-2xl text-[#ffe39a]">✦</span>
      <div className="mx-auto max-w-5xl px-5 pb-12 pt-10 sm:px-8 sm:pb-16 sm:pt-14">
        <Link href="/" className="text-xs font-bold uppercase tracking-[.2em] text-white/65 hover:text-white">EduMax · Event program</Link>
        <div className="mt-10 max-w-3xl">
          <span className="concert-reveal inline-flex items-center gap-2 rounded-full border border-[#f3ce73]/35 bg-white/5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.18em] text-[#ffdfa0]"><Sparkles size={14}/> A season of joy & celebration</span>
          <p className="concert-reveal concert-delay-1 mt-6 font-serif text-lg font-semibold tracking-wide text-[#f6dca4] sm:text-xl">DISTINCT STAR SCHOOLS</p>
          <h1 className="concert-reveal concert-delay-2 mt-1 font-serif text-5xl font-black uppercase leading-[.98] tracking-tight text-[#fff6e5] sm:text-7xl">Christmas<br/><span className="concert-title-shine text-[#f6cf72]">Concert</span></h1>
          <p className="concert-reveal concert-delay-3 mt-5 max-w-xl text-sm leading-6 text-white/75 sm:text-base">A joyful celebration of music, scripture, dance and the Christmas story. We’re delighted to celebrate with you.</p>
          <div className="concert-reveal concert-delay-4 mt-8 flex flex-wrap gap-3"><span className="concert-meta-pill inline-flex items-center gap-2 rounded-xl border border-white/15 bg-black/10 px-4 py-3 text-sm font-semibold"><CalendarDays size={17} className="text-[#f6cf72]"/>Wednesday, 16 December 2026</span><span className="concert-meta-pill inline-flex items-center gap-2 rounded-xl border border-white/15 bg-black/10 px-4 py-3 text-sm font-semibold"><Clock3 size={17} className="text-[#f6cf72]"/>10:00 a.m.</span></div>
          <p className="mt-3 flex items-center gap-2 text-xs text-white/55"><MapPin size={14}/>Venue details to be announced</p>
          <a href="/events/distinct-star-christmas-concert-2026-poster.jpg" download="Distinct-Star-Schools-Christmas-Concert-2026.jpg" className="mt-6 inline-flex rounded-xl border border-[#f3ce73]/40 px-4 py-2.5 text-sm font-semibold text-[#ffdfa0] transition hover:bg-white/10">Download event flyer</a>
        </div>
      </div>
      <div className="h-1 bg-gradient-to-r from-transparent via-[#f6cf72] to-transparent"/>
    </div>

    <div className="mx-auto max-w-5xl space-y-8 px-4 py-9 sm:space-y-10 sm:px-8 sm:py-12">
      <section className="concert-card-enter overflow-hidden rounded-[1.75rem] border border-[#ead8b7] bg-[#fffdf8] shadow-[0_12px_35px_rgba(83,30,18,.08)]">
        <header className="flex items-center justify-between gap-4 bg-[#fff8e9] px-5 py-5 sm:px-8"><div><p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#9b6d27]">The celebration</p><h2 className="mt-1 font-serif text-2xl font-bold text-[#86131a] sm:text-3xl">Programme flow</h2></div><span className="rounded-full bg-[#8f141c] px-3 py-1.5 text-xs font-bold text-white">24 moments</span></header>
        <ol className="grid gap-x-8 px-5 pb-6 sm:grid-cols-2 sm:px-8 sm:pb-8">{schedule.map(([title, presenter], index) => <li key={title} style={{ animationDelay: `${Math.min(index * 45, 600)}ms` }} className="concert-agenda-row flex gap-3 border-t border-[#f0e7d7] py-3.5"><span className="w-7 shrink-0 font-serif text-lg font-bold text-[#a4161f]">{index + 1}.</span><div className="min-w-0 flex-1"><p className="text-sm font-semibold leading-5 text-[#342421]">{title}</p>{presenter && <p className="mt-1 text-xs italic text-[#8e6b53]">{presenter}</p>}</div></li>)}</ol>
      </section>

      <div className="flex items-center gap-3 px-1"><span className="h-px flex-1 bg-[#ddc79f]"/><span className="rounded-full border border-[#ddc79f] bg-[#fffaf0] px-4 py-2 text-xs font-bold uppercase tracking-[.2em] text-[#8e191c]">Sing along</span><span className="h-px flex-1 bg-[#ddc79f]"/></div>

      <HymnSection number={1} title="O Come, All Ye Faithful">
        <div className="grid gap-6 sm:grid-cols-2">{hymnOne.map((item, index) => <div key={index} style={{ animationDelay: `${index * 110}ms` }} className="concert-verse-card rounded-2xl bg-[#fcf7ec] p-4 sm:p-5"><p className="mb-2 text-xs font-bold uppercase tracking-[.15em] text-[#a4161f]">Verse {index + 1}</p><p className="whitespace-pre-line font-serif text-sm leading-6 text-[#37231f]">{item.verse}</p><p className="mt-4 whitespace-pre-line border-l-2 border-[#d0a541] pl-3 font-serif text-sm font-semibold leading-6 text-[#8b171c]">{refrain}</p></div>)}</div>
      </HymnSection>

      <HymnSection number={2} title="Joy to the World">
        <div className="grid gap-4 sm:grid-cols-2">{hymnTwo.map((verse, index) => <div key={index} style={{ animationDelay: `${index * 110}ms` }} className="concert-verse-card flex gap-3 rounded-2xl bg-[#fcf7ec] p-4 sm:p-5"><span className="font-serif text-lg font-bold text-[#a4161f]">{index + 1}.</span><p className="whitespace-pre-line font-serif text-sm leading-6 text-[#37231f]">{verse}</p></div>)}</div>
      </HymnSection>

      <footer className="pb-5 pt-2 text-center"><div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-full bg-[#8f141c] text-[#f6cf72]"><Sparkles size={18}/></div><p className="font-serif text-lg font-bold text-[#80131b]">Merry Christmas!</p><p className="mt-1 text-xs text-[#846d5c]">Distinct Star Schools · Christmas Concert 2026</p><p className="mt-5 text-[10px] text-[#a08c78]">Event program hosted with EduMax Solutions</p></footer>
    </div>
  </main>;
}
