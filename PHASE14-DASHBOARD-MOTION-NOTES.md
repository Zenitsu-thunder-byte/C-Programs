# Phase 14 — Dashboard Motion System

## Shared dashboard shell
- Added a thin page-scroll progress indicator across authenticated routes.
- Added two slow ambient garden glows that move with document scroll.
- Added a desktop cursor aura that follows the pointer without blocking controls.
- Added route transitions with depth, blur, and app-speed easing.

## Scroll and entrance effects
- Dashboard cards and section headers now reveal as they enter the viewport.
- Reveal registration works for lazy-loaded and dynamically added content.
- Staggering is distributed across visible groups to avoid everything arriving at once.
- Today, Garden, Habits, Seed Bank, Harvest, Fitness, Progress, and Profile share the same motion language.

## Cursor interaction
- Major cards use restrained pointer-driven perspective tilt on fine-pointer devices.
- Hover depth, border response, and shadow response are kept small so buttons remain usable.
- Dashboard title words react individually when hovered.

## Live feedback
- Page headings reveal word by word through clipping masks.
- Resource totals spring into place whenever petals, water, or seeds change.
- Progress bars receive a lightweight moving highlight.
- Today progress, completed missions, navigation state, and resource chips receive subtle living feedback.

## Accessibility and performance
- IntersectionObserver and requestAnimationFrame are used instead of continuous React state updates.
- Pointer effects are disabled on touch/coarse-pointer devices.
- Both system reduced-motion and Florivow's in-app reduced-motion preference disable the added animation layer.
