import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Leaf, Sparkles, Sprout } from 'lucide-react';
import { STARTER_HABIT_TEMPLATES } from '../data';

const MAX_HABITS = 4;
const MIN_HABITS = 1;

export default function Onboarding({ name, onComplete, onLogout }) {
  const [step, setStep] = useState(1);
  const [selected, setSelected] = useState(['mind']);
  const selectedCount = selected.length;
  const canContinue = selectedCount >= MIN_HABITS && selectedCount <= MAX_HABITS;
  const firstName = String(name || 'Gardener').trim().split(/\s+/)[0];

  const toggleHabit = id => {
    setSelected(current => {
      if (current.includes(id)) return current.filter(item => item !== id);
      if (current.length >= MAX_HABITS) return current;
      return [...current, id];
    });
  };

  return <main id="onboarding-main-content" tabIndex={-1} className="relative min-h-screen overflow-hidden bg-[#F7F3EA] px-5 py-8 text-[#1A1918] md:px-10 md:py-12">
    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,rgba(250,204,21,.20),transparent_28%),radial-gradient(circle_at_90%_80%,rgba(16,185,129,.15),transparent_30%)]"/>
    <a className="skip-link" href="#onboarding-main-content">Skip to setup</a>

    <div className="relative mx-auto max-w-6xl">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#183C2C] text-amber-300"><Sprout size={25}/></span>
          <div><b className="text-xl">Florivow</b><p className="text-xs text-black/45">A gentle first setup</p></div>
        </div>
        <button type="button" onClick={onLogout} className="rounded-2xl border border-black/10 bg-white px-4 py-2.5 text-sm font-black text-black/55 transition hover:text-black">Sign out</button>
      </header>

      <div className="mt-10 grid gap-8 lg:grid-cols-[.8fr_1.2fr] lg:items-start">
        <section className="rounded-[34px] bg-[#183C2C] p-7 text-white shadow-[0_24px_70px_rgba(24,60,44,.22)] md:p-9">
          <p className="text-xs font-black uppercase tracking-[.22em] text-amber-300">Step {step} of 2</p>
          <h1 className="mt-4 text-4xl font-black leading-tight md:text-5xl">{step === 1 ? `Welcome, ${firstName}.` : 'Choose what matters today.'}</h1>
          <p className="mt-5 max-w-xl leading-7 text-white/70">{step === 1
            ? 'Start gently. One meaningful routine is enough to begin, and you can shape your garden at your own pace.'
            : 'Pick one habit or a small set that feels realistic. You can add, pause, or change routines whenever life changes.'}</p>

          <div className="mt-8 space-y-3">
            {[
              [Sprout, 'Begin with only one routine'],
              [Leaf, 'Grow at a pace that feels sustainable'],
              [Sparkles, 'See small actions become visible progress'],
            ].map(([Icon, label]) => <div key={label} className="flex items-center gap-3 rounded-2xl bg-white/8 px-4 py-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-300 text-[#183C2C]"><Icon size={17}/></span><b className="text-sm">{label}</b></div>)}
          </div>

          <div className="mt-9 flex gap-2" role="progressbar" aria-label="Setup progress" aria-valuemin="1" aria-valuemax="2" aria-valuenow={step}>
            {[1, 2].map(item => <span aria-hidden="true" key={item} className={`h-2 flex-1 rounded-full ${item <= step ? 'bg-amber-300' : 'bg-white/12'}`}/>)}
          </div>
        </section>

        <motion.section key={step} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="rounded-[34px] border border-black/10 bg-[#FDFBF7] p-6 shadow-[0_20px_65px_rgba(42,55,34,.10)] md:p-8">
          {step === 1 && <>
            <div className="grid h-20 w-20 place-items-center rounded-[26px] bg-amber-100 text-4xl">🌱</div>
            <h2 className="mt-6 text-3xl font-black">Your garden can begin small</h2>
            <p className="mt-3 max-w-2xl leading-7 text-black/55">Florivow turns completed routines into water, growth, and plants. There is no need to build a perfect schedule before you start.</p>
            <div className="mt-7 grid gap-3 sm:grid-cols-3">
              {[['1','habit is enough'],['1','wild seed gift'],['Any time','adjust your plan']].map(([value, label]) => <div key={label} className="rounded-3xl bg-black/[.035] p-5"><b className="text-2xl sm:text-3xl">{value}</b><p className="mt-1 text-sm text-black/45">{label}</p></div>)}
            </div>
            <button type="button" onClick={() => setStep(2)} className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#183C2C] py-4 font-black text-white">Choose my first routine <ArrowRight size={18}/></button>
          </>}

          {step === 2 && <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><p className="text-xs font-black uppercase tracking-[.2em] text-emerald-700">Your starting focus</p><h2 className="mt-2 text-3xl font-black">What would you like to improve?</h2></div>
              <span className={`rounded-full px-3 py-1.5 text-xs font-black ${canContinue ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{selectedCount} selected · up to {MAX_HABITS}</span>
            </div>
            <p className="mt-3 text-sm leading-6 text-black/50">Choose at least one. A smaller plan is often easier to keep.</p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {STARTER_HABIT_TEMPLATES.map(habit => {
                const isSelected = selected.includes(habit.id);
                return <button type="button" key={habit.id} aria-pressed={isSelected} onClick={() => toggleHabit(habit.id)} className={`relative overflow-hidden rounded-[26px] border p-5 text-left transition ${isSelected ? 'border-emerald-600 bg-emerald-50 shadow-[0_12px_32px_rgba(5,150,105,.12)]' : 'border-black/10 bg-white hover:border-black/20'}`}>
                  <span className={`absolute right-4 top-4 grid h-7 w-7 place-items-center rounded-full ${isSelected ? 'bg-emerald-600 text-white' : 'bg-black/5 text-transparent'}`}><Check size={15}/></span>
                  <p className="text-[10px] font-black uppercase tracking-[.18em] text-emerald-700">{habit.category}</p>
                  <h3 className="mt-3 pr-8 text-xl font-black">{habit.title}</h3>
                  <p className="mt-2 pr-5 text-sm leading-6 text-black/50">{habit.description}</p>
                </button>;
              })}
            </div>

            <div className="mt-6 rounded-2xl bg-amber-50 p-4 text-sm font-semibold leading-6 text-amber-900">You’ll begin with one wild seed. Complete a routine when you are ready, then use the water you earn to help your garden grow.</div>
            <div className="mt-7 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setStep(1)} className="rounded-2xl border border-black/10 bg-white py-4 font-black">Back</button>
              <button type="button" disabled={!canContinue} onClick={() => onComplete(selected)} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-4 font-black text-white disabled:cursor-not-allowed disabled:opacity-35">Start my garden <Sprout size={18}/></button>
            </div>
          </>}
        </motion.section>
      </div>
    </div>
  </main>;
}
