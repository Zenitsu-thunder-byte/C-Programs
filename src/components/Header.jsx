import { Sparkles } from 'lucide-react';
import VitalityRing from './VitalityRing';

export default function Header({ vitality }) {
  return (
    <header className="mx-auto flex max-w-7xl flex-col gap-10 px-5 pb-12 pt-10 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:px-12 lg:pb-16 lg:pt-16">
      <div className="max-w-4xl">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-amber-200/80 bg-white/75 px-4 py-2 text-xs font-bold uppercase tracking-[0.2em] text-charcoal shadow-sm backdrop-blur">
          <Sparkles className="h-4 w-4 text-amberSun" aria-hidden="true" />
          Interactive Daily Tracker
        </div>

        <h1 className="max-w-4xl text-4xl font-extrabold leading-[0.98] tracking-[-0.055em] text-charcoal sm:text-6xl lg:text-[5.35rem]">
          Build better habits and{' '}
          <span className="bg-gradient-to-r from-amberSun to-yellowSun bg-clip-text text-transparent">
            watch your garden bloom.
          </span>
        </h1>

        <p className="mt-6 max-w-2xl text-base leading-7 text-charcoal/65 sm:text-lg sm:leading-8">
          Every completed action waters a plant. Stay consistent, grow through five stages, and turn your daily routine into a living garden of progress.
        </p>
      </div>

      <div className="flex items-center gap-5 self-start rounded-3xl border border-earthLine bg-white/70 p-4 shadow-soft backdrop-blur lg:self-auto lg:p-5">
        <VitalityRing value={vitality} />
        <div className="max-w-[170px] pr-2">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-charcoal/45">Garden Vitality</p>
          <p className="mt-2 text-sm font-semibold leading-6 text-charcoal/75">
            {vitality === 100 ? 'Everything is flourishing today.' : 'Complete habits to nourish your garden.'}
          </p>
        </div>
      </div>
    </header>
  );
}
