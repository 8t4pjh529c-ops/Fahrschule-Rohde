import dynamic from "next/dynamic";
import { Two26Hero } from "@/components/Two26Hero";
import { Two26About } from "@/components/Two26About";
import { Two26GraphicMarquee } from "@/components/Two26GraphicMarquee";
import { Two26ClassesGrid } from "@/components/Two26ClassesGrid";
import { Two26WindingRoad } from "@/components/Two26WindingRoad";

const CostCalculatorSection = dynamic(
  () =>
    import("@/components/CostCalculatorSection").then(
      (mod) => mod.CostCalculatorSection,
    ),
  { loading: () => <div className="min-h-[680px]" aria-hidden="true" /> },
);

const TheoryScheduleSection = dynamic(
  () =>
    import("@/components/TheoryScheduleSection").then(
      (mod) => mod.TheoryScheduleSection,
    ),
  { loading: () => <div className="min-h-[620px]" aria-hidden="true" /> },
);

const MiniTheoryQuizSection = dynamic(
  () =>
    import("@/components/MiniTheoryQuizSection").then(
      (mod) => mod.MiniTheoryQuizSection,
    ),
  { loading: () => <div className="min-h-[540px]" aria-hidden="true" /> },
);

const Two26TestimonialDeck = dynamic(
  () =>
    import("@/components/Two26TestimonialDeck").then(
      (mod) => mod.Two26TestimonialDeck,
    ),
  { loading: () => <div className="min-h-[480px]" aria-hidden="true" /> },
);

const Two26ChatFaq = dynamic(
  () =>
    import("@/components/Two26ChatFaq").then((mod) => mod.Two26ChatFaq),
  { loading: () => <div className="min-h-[560px]" aria-hidden="true" /> },
);

export default function HomePage() {
  return (
    <>
      <Two26Hero />
      <Two26About />
      <Two26GraphicMarquee />
      <Two26ClassesGrid />
      <Two26WindingRoad />
      <CostCalculatorSection />
      <TheoryScheduleSection />
      <MiniTheoryQuizSection />
      <Two26TestimonialDeck />
      <Two26ChatFaq />
    </>
  );
}
