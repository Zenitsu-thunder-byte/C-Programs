import { Leaf } from 'lucide-react';
import VitalityRing from './VitalityRing';

export default function Footer({ vitality }) {
  return (
    <footer className="mx-auto max-w-4xl px-5 py-16 text-center sm:py-24">
      <div className="mx-auto flex w-fit items-center gap-4 rounded-3xl border border-earthLine bg-white/70 p-4 shadow-soft backdrop-blur">
        <VitalityRing value={vitality} compact />
        <div className="text-left">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-charcoal/45">Today’s Garden</p>
          <p className="mt-1 text-lg font-extrabold text-charcoal">{vitality}% Vitality</p>
        </div>
      </div>

      <div className="mt-8 flex items-center justify-center gap-2 text-garden">
        <Leaf className="h-5 w-5" aria-hidden="true" />
        <span className="h-px w-10 bg-garden/30" />
        <Leaf className="h-5 w-5 -scale-x-100" aria-hidden="true" />
      </div>

      <p className="mx-auto mt-6 max-w-2xl text-2xl font-bold leading-snug tracking-[-0.03em] text-charcoal sm:text-3xl">
        Small actions become strong roots. Return tomorrow and keep growing.
      </p>
    </footer>
  );
}
