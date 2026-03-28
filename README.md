# github-tracker — GitHub Activity Observatory

A real-time GitHub activity tracker built with **Next.js 16**, **React 19**, **Tailwind CSS v4**, and **GSAP** animations. Enter any GitHub username and instantly see their full public event history across all 16 GitHub event types.

## Features

- **16 GitHub event types** tracked: pushes, pull requests, issues, forks, stars, releases, wiki edits, discussions, and more
- **Live demo feed** on the landing page simulating real-time activity
- **User profile cards** with follower counts, repos, bio, location, and join date
- **Event type breakdown** with color-coded badges and filter tabs
- **Terminal-style event feed** with row highlighting and timestamps
- **GSAP scroll animations** with entrance timelines and counter animations
- **Dot-grid background** with radial gradient overlays

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| UI Library | React 19 |
| Styling | Tailwind CSS v4 |
| Animations | GSAP 3 + ScrollTrigger |
| Fonts | Syne (headings) · Space Mono (code/labels) |
| Data | GitHub REST API — unauthenticated, 60 req/hr |
| Language | TypeScript |

## Project Structure

```
app/
├── globals.css        # Tailwind v4 @theme tokens, base styles, keyframes
├── layout.tsx         # Root layout with Google Font variables and metadata
├── page.tsx           # Landing page — hero, live demo feed, event catalog
└── tracker/
    └── page.tsx       # Tracker page — search, user profile, event feed
```

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the landing page, then navigate to `/tracker` to search any GitHub username.

## Design Tokens

All design tokens are defined in `app/globals.css` under the `@theme` block and are available as Tailwind utility classes:

| Token | Tailwind Class example | Value |
|---|---|---|
| Background | `bg-background` | `#030b14` |
| Surface | `bg-surface` | `#080f1a` |
| Foreground | `text-foreground` | `#dbe4f0` |
| Muted text | `text-muted` | `#56677a` |
| Dim text | `text-dim` | `#2a3548` |
| Border | `border-border` | `rgba(255,255,255,0.06)` |
| Mint accent | `text-accent-mint` | `#00ffa3` |
| Blue accent | `text-accent-blue` | `#4facfe` |
| Purple accent | `text-accent-purple` | `#a78bfa` |
| Yellow accent | `text-accent-yellow` | `#ffd166` |
| Coral accent | `text-accent-coral` | `#ff6b6b` |
| Cyan accent | `text-accent-cyan` | `#00e5ff` |
| Orange accent | `text-accent-orange` | `#fb923c` |
| Pink accent | `text-accent-pink` | `#e879f9` |
| Indigo accent | `text-accent-indigo` | `#818cf8` |
| Red accent | `text-accent-red` | `#ef4444` |
| Green accent | `text-accent-green` | `#34d399` |
| Slate accent | `text-accent-slate` | `#94a3b8` |

Animations are also exposed as tokens (`animate-live-pulse`, `animate-event-flash`, `animate-float`) and the dot-grid pattern is available via the `dot-grid` utility class.

## GitHub API

The tracker fetches from two public endpoints with no authentication required:

```
GET https://api.github.com/users/\{username\}
GET https://api.github.com/users/\{username\}/events/public\?per_page\=100
```

The unauthenticated rate limit is **60 requests/hour**. The API returns up to 90 days of public events.

## License

MIT
