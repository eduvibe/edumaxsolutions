import Image from "next/image";
import Link from "next/link";
import { ConcertTimers } from "@/components/programs/ConcertTimers";
import { ChristmasGreeting } from "@/components/programs/ChristmasGreeting";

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
  "O come, all ye faithful, joyful and triumphant,\nO come ye, O come ye to Bethlehem!\nCome, and behold Him, born the King of angels!",
  "God of God, Light of Light,\nlo, He abhors not the virgin’s womb;\nvery God, begotten, not created;",
  "Sing, choirs of angels; sing in exultation;\nsing, all ye citizens of heaven above!\nGlory to God, all glory in the highest!",
  "Yea, Lord, we greet Thee, born this happy morning;\nJesus, to Thee be all glory given!\nWord of the Father, now in flesh appearing!",
];
const refrain = "O come, let us adore Him;\nO come, let us adore Him;\nO come, let us adore Him, Christ, the Lord!";
const hymnTwo = [
  "Joy to the world; the Lord is come;\nLet Earth receive her King;\nLet ev’ry heart prepare him room,\nAnd heav’n and nature sing.",
  "Joy to the Earth, the Saviour reigns;\nOur mortal songs employ,\nWhile fields and floods, rocks, hills and plains,\nRepeat the sounding joy.",
  "No more let sins and sorrows grow,\nNor thorns infest the ground,\nHe comes to make his blessings flow\nFar as the curse is found.",
  "He rules the world with truth and grace,\nAnd makes the nations prove\nThe glories of his righteousness,\nAnd wonders of his love.",
];

const groups = [
  { title: "Opening & welcome", range: "Items 1–6", items: schedule.slice(0, 6) },
  { title: "Readings & presentations", range: "Items 7–12", items: schedule.slice(6, 12) },
  { title: "Class performances", range: "Items 13–18", items: schedule.slice(12, 18) },
  { title: "Closing programme", range: "Items 19–24", items: schedule.slice(18, 24) },
];

function HymnDisclosure({ id, number, title, verses, includeRefrain = false }: {
  id: string; number: number; title: string; verses: string[]; includeRefrain?: boolean;
}) {
  return <details id={id} name="concert-hymns" className="group scroll-mt-36 border-b border-[#d7bd83]">
    <summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-baseline gap-x-3 gap-y-1 bg-[#f5ecd9] py-4 marker:hidden hover:bg-[#efe1c3] [&::-webkit-details-marker]:hidden">
      <span className="shrink-0 text-xs font-bold uppercase tracking-[.12em] text-[#a21d2a]">Hymn {number}</span>
      <span className="min-w-0 flex-1 font-semibold text-[#183456]">{title}</span>
      <span className="shrink-0 text-xs text-[#5f6d7e] group-open:hidden">Show lyrics</span>
      <span className="hidden shrink-0 text-xs text-[#5f6d7e] group-open:inline">Hide lyrics</span>
    </summary>
    <div className="border-t border-[#e8ebf0] py-4">
      <div className="grid gap-4 sm:grid-cols-2">{verses.map((verse, index) => <div key={index} className="border-t border-[#edf0f4] py-4">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-[.12em] text-[#a21d2a]">Verse {index + 1}</p>
        <p className="whitespace-pre-line font-serif text-sm leading-6 text-[#263548]">{verse}</p>
        {includeRefrain && <div className="mt-4 border-l-2 border-[#a21d2a] pl-3"><p className="mb-1 text-[11px] font-bold uppercase tracking-[.12em] text-[#a21d2a]">Refrain</p><p className="whitespace-pre-line font-serif text-sm leading-6 text-[#263548]">{refrain}</p></div>}
      </div>)}</div>
    </div>
  </details>;
}

export function ChristmasConcertProgram() {
  return <main className="min-h-screen bg-[#fbf6eb] text-[#263548]">
    <header className="sticky top-0 z-30 border-b border-[#d9dee7] bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5 sm:px-8">
        <a href="#top" className="flex min-w-0 items-center gap-3" aria-label="Distinct Star Schools event program home">
          <Image src="/events/distinct-star-schools-logo.png" alt="Distinct Star Schools crest" width={56} height={56} priority className="h-11 w-11 shrink-0 rounded-full object-contain sm:h-14 sm:w-14"/>
          <span className="min-w-0 whitespace-nowrap text-[13px] font-bold tracking-tight text-[#183456] sm:text-base">Distinct Star Schools</span>
        </a>
        <Link href="/" className="hidden shrink-0 text-xs font-semibold text-[#a21d2a] underline-offset-4 hover:underline sm:block sm:text-sm">Hosted by EduMax</Link>
      </div>
      <nav aria-label="On this page" className="border-t border-[#edf0f4]">
        <div className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3 py-1.5 sm:px-8">
          <a href="#programme" className="shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-[#183456] hover:bg-[#f5ecd9]">Programme</a>
          <a href="#hymns" className="shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-[#183456] hover:bg-[#f5ecd9]">Hymns</a>
          <a href="#hymn-1" className="shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-[#183456] hover:bg-[#f5ecd9]">Hymn 1</a>
          <a href="#hymn-2" className="shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-[#183456] hover:bg-[#f5ecd9]">Hymn 2</a>
        </div>
      </nav>
    </header>

    <section id="top" className="border-b-4 border-[#c99a35] bg-white">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-12">
        <p className="text-xs font-bold uppercase tracking-[.16em] text-[#a21d2a]">School celebration · 2026</p>
        <h1 className="mt-3 max-w-3xl font-serif text-4xl font-bold leading-tight tracking-tight text-[#8b1722] sm:text-6xl">Christmas Concert</h1>
        <p className="mt-2 whitespace-nowrap text-base font-semibold text-[#344054] sm:text-lg">Distinct Star Schools</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#475467]">
          <span className="whitespace-nowrap font-semibold">Wednesday, 16 December 2026</span><span aria-hidden="true" className="hidden h-1 w-1 rounded-full bg-[#a21d2a] sm:block"/><span className="whitespace-nowrap">10:00 a.m. WAT</span>
        </div>
        <ChristmasGreeting/>
        <a href="/events/distinct-star-christmas-concert-2026-poster.jpg" download="Distinct-Star-Schools-Christmas-Concert-2026.jpg" className="mt-4 inline-block min-h-11 py-2 text-sm font-semibold text-[#a21d2a] underline underline-offset-4">Download event flyer</a>
      </div>
    </section>

    <div className="sticky top-[106px] z-20 border-y border-[#d1ae56] bg-[#fff8e9]/95 backdrop-blur-sm sm:top-[116px]">
      <div className="mx-auto max-w-5xl px-4 sm:px-8"><ConcertTimers/></div>
    </div>

    <div className="mx-auto max-w-5xl space-y-7 px-4 py-7 sm:space-y-9 sm:px-8 sm:py-10">
      <section id="programme" className="scroll-mt-36 border-t border-[#d7bd83] py-5 sm:py-7">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#e8ebf0] pb-4">
          <div><p className="text-xs font-bold uppercase tracking-[.12em] text-[#667085]">Event schedule</p><h2 className="mt-1 font-serif text-2xl font-bold text-[#8b1722] sm:text-3xl">Programme flow</h2></div>
          <span className="text-sm font-semibold text-[#475467]">24 items</span>
        </div>
        <div className="space-y-2">{groups.map((group, groupIndex) => <details key={group.title} name="concert-programme" open={groupIndex === 0} className="group border-b border-[#e4e7ec]">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 bg-[#f5ecd9] px-3 py-3 marker:hidden hover:bg-[#efe1c3] sm:px-4 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1 font-semibold text-[#253b59]">{group.title}</span><span className="shrink-0 text-xs text-[#667085]">{group.range}</span><span aria-hidden="true" className="w-5 shrink-0 text-center font-medium text-[#667085] group-open:hidden">+</span><span aria-hidden="true" className="hidden w-5 shrink-0 text-center font-medium text-[#667085] group-open:inline">−</span>
          </summary>
          <ol className="divide-y divide-[#edf0f4] px-3 sm:px-4">{group.items.map(([title, presenter], itemIndex) => {
            const number = groupIndex * 6 + itemIndex + 1;
            return <li key={number} className="grid grid-cols-[1.8rem_minmax(0,1fr)] gap-2 py-3 sm:grid-cols-[2rem_minmax(0,1fr)] sm:gap-3">
              <span className="pt-0.5 text-sm font-bold tabular-nums text-[#a21d2a]">{number}.</span>
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5"><span className="min-w-0 text-sm font-medium leading-5 text-[#263548]">{title}</span>{presenter && <span className="whitespace-nowrap text-xs text-[#667085]">— {presenter}</span>}</div>
            </li>;
          })}</ol>
        </details>)}</div>
      </section>

      <section id="hymns" className="scroll-mt-36 border-t border-[#d7bd83] py-5 sm:py-7">
        <div className="mb-4 border-b border-[#e8ebf0] pb-4"><p className="text-xs font-bold uppercase tracking-[.12em] text-[#667085]">Words for everyone</p><h2 className="mt-1 font-serif text-2xl font-bold text-[#8b1722] sm:text-3xl">Hymns</h2><p className="mt-1 text-sm text-[#667085]">Tap a hymn to open or close the lyrics.</p></div>
        <div className="space-y-3">
          <HymnDisclosure id="hymn-1" number={1} title="O Come, All Ye Faithful" verses={hymnOne} includeRefrain/>
          <HymnDisclosure id="hymn-2" number={2} title="Joy to the World" verses={hymnTwo}/>
        </div>
      </section>

      <footer className="border-t border-[#d9dee7] pb-5 pt-4 text-center"><p className="text-[11px] text-[#667085]">Christmas Concert 2026 · Hosted by <Link href="/" className="font-semibold text-[#a21d2a] underline-offset-4 hover:underline">EduMax Solutions</Link></p></footer>
    </div>
  </main>;
}
