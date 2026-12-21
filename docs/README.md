# Florivow documentation

The project root contains only files required to install, run, test, and deploy Florivow. Detailed implementation notes are organized here.

## Current architecture

- [Phase 73 trusted authentication](../PHASE73-TRUSTED-AUTHENTICATION.md)
- [Secure cloud backend](../PHASE45-SECURE-CLOUD-BACKEND.md)
- [Cloud API contract](CLOUD-BACKEND-CONTRACT.md)

- [Component refactor](architecture/COMPONENT-REFACTOR-PHASE-9.md)
- [CSS architecture](architecture/STYLE-ARCHITECTURE.md)
- [Dashboard lazy loading](architecture/DASHBOARD-LAZY-LOADING-UPGRADE.md)
- [Project-root cleanup](architecture/PROJECT-ROOT-CLEANUP-PHASE-10.md)

## Quality and performance

- [Reliability and automated testing](quality/RELIABILITY-PHASE-8.md)
- [Accessibility cleanup](quality/ACCESSIBILITY-PHASE-6.md)
- [Image optimization](quality/IMAGE-ASSET-OPTIMIZATION.md)
- [Responsive scroll-video optimization](quality/SCROLL-VIDEO-PHASE-1.md)
- [Instant poster-first opening](quality/INSTANT-POSTER-LOADER-UPGRADE.md)
- [Cinematic consistency](quality/CINEMATIC-STORY-CONSISTENCY.md)

## Development history

Historical design iterations are preserved for reference but are not current setup instructions.

- [`history/authentication/`](history/authentication/) — authentication redesign steps
- [`history/dashboard/`](history/dashboard/) — dashboard feature and visual phases
- [`history/landing/`](history/landing/) — landing-page layout and interaction experiments
- [`history/cinematic/`](history/cinematic/) — earlier video and hero implementations
- [`history/core-phases/`](history/core-phases/) — account isolation and routing phases

## 1.65.2 — Workspace Gap Repair

- Removed the retired `phase93-whole-project-polish.css` source from the landing cascade.
- Prevented the old `margin-left: 18rem` sibling rule from double-counting the desktop sidebar after entering the authenticated app.
- Made `dashboard-shell.css` explicitly own workspace flex sizing, minimum width, and zero left offset.
- Added regression coverage for public/auth CSS isolation.
