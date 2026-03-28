"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// ─── Types ──────────────────────────────────────────────────────────────────

interface DemoEvent {
  id: string;
  type: string;
  actor: string;
  repo: string;
  detail: string;
  time: string;
  color: string;
}

// ─── Design tokens ───────────────────────────────────────────────────────────

const C = {
  mint:    "#00ffa3",
  blue:    "#4facfe",
  purple:  "#a78bfa",
  yellow:  "#ffd166",
  coral:   "#ff6b6b",
  cyan:    "#00e5ff",
  orange:  "#fb923c",
  pink:    "#e879f9",
  indigo:  "#818cf8",
  red:     "#ef4444",
  green:   "#34d399",
  slate:   "#94a3b8",
  muted:   "#56677a",
  dim:     "#2a3548",
  text:    "#dbe4f0",
  bg:      "#030b14",
  surface: "#080f1a",
  border:  "rgba(255,255,255,0.06)",
};

const EVENT_COLOR: Record<string, string> = {
  PushEvent:                      C.mint,
  PullRequestEvent:               C.blue,
  PullRequestReviewEvent:         C.blue,
  PullRequestReviewCommentEvent:  C.blue,
  IssuesEvent:                    C.yellow,
  IssueCommentEvent:              C.yellow,
  WatchEvent:                     C.orange,
  ForkEvent:                      C.coral,
  CreateEvent:                    C.cyan,
  DeleteEvent:                    C.red,
  ReleaseEvent:                   C.purple,
  CommitCommentEvent:             C.slate,
  MemberEvent:                    C.green,
  PublicEvent:                    C.orange,
  GollumEvent:                    C.pink,
  DiscussionEvent:                C.indigo,
};

// ─── Data ────────────────────────────────────────────────────────────────────

const DEMO_POOL: Omit<DemoEvent, "id">[] = [
  { type: "PushEvent",                     actor: "torvalds",       repo: "torvalds/linux",          detail: "pushed 12 commits → refs/heads/master",              time: "now", color: C.mint   },
  { type: "PullRequestEvent",              actor: "gaearon",        repo: "facebook/react",          detail: 'opened PR #29041 "Optimize fiber reconciler"',        time: "2s",  color: C.blue   },
  { type: "WatchEvent",                    actor: "sindresorhus",   repo: "vercel/next.js",          detail: "starred the repository",                              time: "5s",  color: C.orange },
  { type: "ForkEvent",                     actor: "nicolo-ribaudo", repo: "babel/babel",             detail: "forked → nicolo-ribaudo/babel",                        time: "8s",  color: C.coral  },
  { type: "IssuesEvent",                   actor: "tj",             repo: "expressjs/express",       detail: 'opened issue #5801 "Add ESM support"',                time: "12s", color: C.yellow },
  { type: "CreateEvent",                   actor: "addyosmani",     repo: "GoogleChrome/workbox",    detail: "created branch feature/v8-support",                   time: "15s", color: C.cyan   },
  { type: "PullRequestReviewEvent",        actor: "sophiebits",     repo: "facebook/react",          detail: "approved PR #29040 with 4 inline comments",           time: "18s", color: C.blue   },
  { type: "IssueCommentEvent",             actor: "yyx990803",      repo: "vuejs/vue",               detail: "commented on issue #12934",                           time: "22s", color: C.yellow },
  { type: "ReleaseEvent",                  actor: "antfu",          repo: "vitejs/vite",             detail: "published release v6.2.0",                            time: "28s", color: C.purple },
  { type: "DeleteEvent",                   actor: "nicolo-ribaudo", repo: "babel/babel",             detail: "deleted branch fix/old-proposal",                     time: "35s", color: C.red    },
  { type: "CommitCommentEvent",            actor: "isaacs",         repo: "npm/cli",                 detail: "commented on commit 7f3a8b2c",                        time: "41s", color: C.slate  },
  { type: "MemberEvent",                   actor: "kentcdodds",     repo: "testing-library/dom",     detail: "added @nicolo-ribaudo as collaborator",               time: "48s", color: C.green  },
  { type: "DiscussionEvent",               actor: "antfu",          repo: "vitejs/vite",             detail: 'created discussion "RFC: new plugin API"',            time: "55s", color: C.indigo },
  { type: "GollumEvent",                   actor: "dhh",            repo: "rails/rails",             detail: "edited wiki page: Contributing Guide",                time: "1m",  color: C.pink   },
  { type: "PublicEvent",                   actor: "vercel",         repo: "vercel/ai",               detail: "repository visibility changed to public",             time: "2m",  color: C.orange },
  { type: "PullRequestReviewCommentEvent", actor: "sebmarkbage",    repo: "facebook/react",          detail: "commented on PR #29038 diff line 142",               time: "2m",  color: C.blue   },
];

const EVENT_CATALOG = [
  { name: "PushEvent",                     sym: "⬆", desc: "Commits pushed to a branch",            fields: ["ref", "head", "before", "commits[]"]              },
  { name: "PullRequestEvent",              sym: "⇄", desc: "PR opened, closed, or merged",          fields: ["action", "number", "pull_request"]                },
  { name: "IssuesEvent",                   sym: "◉", desc: "Issue lifecycle events",                 fields: ["action", "issue", "label"]                        },
  { name: "WatchEvent",                    sym: "★", desc: "Repository starred by a user",           fields: ['action: "started"']                               },
  { name: "ForkEvent",                     sym: "⑂", desc: "Repository forked to new owner",        fields: ['action: "forked"', "forkee"]                      },
  { name: "CreateEvent",                   sym: "✦", desc: "Branch or tag created",                  fields: ["ref", "ref_type", "master_branch"]                },
  { name: "DeleteEvent",                   sym: "✕", desc: "Branch or tag deleted",                  fields: ["ref", "ref_type", "pusher_type"]                  },
  { name: "PullRequestReviewEvent",        sym: "◈", desc: "PR review submitted",                    fields: ["action", "review", "pull_request"]                },
  { name: "PullRequestReviewCommentEvent", sym: "◎", desc: "Inline comment on PR diff",              fields: ["action", "comment", "pull_request"]               },
  { name: "IssueCommentEvent",             sym: "◷", desc: "Comment on an issue or PR",              fields: ["action", "issue", "comment"]                      },
  { name: "CommitCommentEvent",            sym: "◌", desc: "Comment on a specific commit",           fields: ['action: "created"', "comment"]                    },
  { name: "ReleaseEvent",                  sym: "◆", desc: "Release published to the repo",          fields: ['action: "published"', "release"]                  },
  { name: "MemberEvent",                   sym: "⊕", desc: "Collaborator added to repository",       fields: ['action: "added"', "member"]                       },
  { name: "PublicEvent",                   sym: "◎", desc: "Repository made public",                 fields: ["payload: {}"]                                     },
  { name: "GollumEvent",                   sym: "◑", desc: "Wiki page created or edited",            fields: ["pages[].page_name", "pages[].action"]             },
  { name: "DiscussionEvent",               sym: "◐", desc: "Discussion created in repository",       fields: ['action: "created"', "discussion"]                 },
];

const COMMON_FIELDS = [
  { key: "id",          type: "integer",  desc: "Unique event identifier"         },
  { key: "type",        type: "string",   desc: "Event category (PascalCase)"     },
  { key: "actor",       type: "object",   desc: "User who triggered the event"    },
  { key: "repo",        type: "object",   desc: "Target repository context"       },
  { key: "payload",     type: "object",   desc: "Event-specific payload data"     },
  { key: "public",      type: "boolean",  desc: "Visible to all users"            },
  { key: "created_at",  type: "string",   desc: "ISO 8601 timestamp"              },
  { key: "org",         type: "object?",  desc: "Organization context (optional)" },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function LandingPage() {
  const router   = useRouter();
  const rootRef  = useRef<HTMLDivElement>(null);
  const idxRef   = useRef(8);
  const newIdRef = useRef("");

  const [events, setEvents] = useState<DemoEvent[]>(
    DEMO_POOL.slice(0, 8).map((e, i) => ({ ...e, id: String(i) }))
  );

  // Live feed
  useEffect(() => {
    const tick = setInterval(() => {
      const src   = DEMO_POOL[idxRef.current % DEMO_POOL.length];
      const newId = Date.now().toString();
      newIdRef.current = newId;
      setEvents((prev) => [{ ...src, id: newId, time: "now" }, ...prev.slice(0, 7)]);
      idxRef.current++;
    }, 2400);
    return () => clearInterval(tick);
  }, []);

  // GSAP
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      // ── Hero
      gsap.timeline({ delay: 0.15 })
        .fromTo(".hl", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" })
        .fromTo(".hw", { opacity: 0, y: 80 }, { opacity: 1, y: 0, duration: 0.95, stagger: 0.12, ease: "power3.out" }, "-=0.45")
        .fromTo(".hd", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }, "-=0.55")
        .fromTo(".hb", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.1, ease: "power3.out" }, "-=0.45")
        .fromTo(".hr", { opacity: 0, scaleX: 0 }, { opacity: 1, scaleX: 1, duration: 0.6, ease: "power3.out", transformOrigin: "left" }, "-=0.35")
        .fromTo(".hs", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.08, ease: "power3.out" }, "-=0.4");

      // ── Feed
      const st = (cls: string, from: object, to: object) =>
        gsap.fromTo(cls, from, { ...to, scrollTrigger: { trigger: cls, start: "top 86%" } });
      st(".fl", { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.7, ease: "power3.out" });
      st(".ft", { opacity: 0, y: 40  }, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" });
      st(".tw", { opacity: 0, y: 40  }, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out" });

      // ── Stats
      document.querySelectorAll<HTMLElement>(".sn[data-t]").forEach((el) => {
        const target = parseInt(el.dataset.t ?? "0", 10);
        let cur = 0;
        ScrollTrigger.create({
          trigger: el,
          start: "top 88%",
          onEnter() {
            gsap.to({ v: 0 }, {
              v: target, duration: 2.2, ease: "power2.out",
              onUpdate() { el.textContent = String(Math.round(cur)); },
            });
            gsap.to({ v: 0 }, { v: target, duration: 2.2, ease: "power2.out", onUpdate(this: gsap.core.Tween) { cur = (this.targets()[0] as { v: number }).v; } });
          },
        });
      });

      // ── Event cards
      gsap.fromTo(".ec", { opacity: 0, y: 30 }, {
        opacity: 1, y: 0, duration: 0.5, stagger: { amount: 0.8 }, ease: "power3.out",
        scrollTrigger: { trigger: ".eg", start: "top 80%" },
      });

      // ── Schema
      st(".sb", { opacity: 0, x:  40 }, { opacity: 1, x: 0, duration: 0.9, ease: "power3.out" });
      st(".st", { opacity: 0, x: -40 }, { opacity: 1, x: 0, duration: 0.9, ease: "power3.out" });

      // ── Features
      gsap.fromTo(".fc", { opacity: 0, y: 36 }, {
        opacity: 1, y: 0, duration: 0.6, stagger: { amount: 0.5 }, ease: "power3.out",
        scrollTrigger: { trigger: ".fg", start: "top 80%" },
      });

      // ── CTA
      st(".cb", { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.9, ease: "back.out(1.2)" });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  // ─────────────────────────────────────────────────────────── render

  const btn = (label: string, primary: boolean) => {
    const isTrackerBtn = primary || label.toLowerCase().includes("demo");
    return (
      <button
        key={label}
        onClick={() => isTrackerBtn ? router.push("/tracker") : document.getElementById("event-types")?.scrollIntoView({ behavior: "smooth" })}
        style={{
          fontFamily: "var(--font-syne)", fontWeight: primary ? 700 : 600, fontSize: 15,
          background: primary ? C.mint : "transparent",
          color: primary ? C.bg : C.text,
          border: primary ? "none" : "1px solid rgba(255,255,255,0.14)",
          padding: "15px 36px", borderRadius: 8, cursor: "pointer",
          boxShadow: primary ? `0 0 32px rgba(0,255,163,0.28)` : "none",
          transition: "transform 0.15s, box-shadow 0.15s, border-color 0.2s",
        }}
        onMouseEnter={(e) => {
          if (primary) { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = `0 8px 40px rgba(0,255,163,0.45)`; }
          else         { e.currentTarget.style.borderColor = "rgba(255,255,255,0.35)"; }
        }}
        onMouseLeave={(e) => {
          if (primary) { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = `0 0 32px rgba(0,255,163,0.28)`; }
          else         { e.currentTarget.style.borderColor = "rgba(255,255,255,0.14)"; }
        }}
      >
        {label}
      </button>
    );
  };

  return (
    <div ref={rootRef} style={{ background: C.bg, color: C.text, minHeight: "100vh", overflowX: "hidden" }}>

      {/* ── Backgrounds ──────────────────────────────────────────────────────── */}
      <div className="dot-grid" style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0 }} />
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0, background: "radial-gradient(ellipse 80% 50% at 50% -5%, rgba(0,255,163,0.09), transparent)" }} />
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0, background: "radial-gradient(ellipse 50% 30% at 80% 90%, rgba(79,172,254,0.06), transparent)" }} />

      <div style={{ position: "relative", zIndex: 1 }}>

        {/* ══ NAV ═════════════════════════════════════════════════════════════ */}
        <nav style={{
          position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
          backdropFilter: "blur(24px)", WebkitBackdropFilter: "blur(24px)",
          background: "rgba(3,11,20,0.78)", borderBottom: `1px solid ${C.border}`,
        }}>
          <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 28px", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="live-dot" style={{ display: "block", width: 7, height: 7, borderRadius: "50%", background: C.mint, boxShadow: `0 0 10px ${C.mint}` }} />
              <span style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: 17, letterSpacing: "-0.03em" }}>
                pulse<span style={{ color: C.mint }}>.</span>track
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
              {["Event Types", "Features"].map((l) => (
                <a key={l} href={`#${l.toLowerCase().replace(" ", "-")}`}
                  style={{ fontFamily: "var(--font-space-mono)", fontSize: 11, color: C.muted, textDecoration: "none", letterSpacing: "0.06em", transition: "color 0.2s" }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = C.text)}
                  onMouseLeave={(e) => (e.currentTarget.style.color = C.muted)}
                  className="hidden md:block"
                >
                  {l}
                </a>
              ))}
              <button onClick={() => router.push("/tracker")} style={{
                fontFamily: "var(--font-space-mono)", fontSize: 11, letterSpacing: "0.07em",
                background: "rgba(0,255,163,0.08)", border: `1px solid rgba(0,255,163,0.22)`,
                color: C.mint, padding: "9px 20px", borderRadius: 6, cursor: "pointer", transition: "all 0.2s",
              }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(0,255,163,0.16)"; e.currentTarget.style.borderColor = "rgba(0,255,163,0.5)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(0,255,163,0.08)"; e.currentTarget.style.borderColor = "rgba(0,255,163,0.22)"; }}
              >
                Track a User →
              </button>
            </div>
          </div>
        </nav>

        {/* ══ HERO ════════════════════════════════════════════════════════════ */}
        <section style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", padding: "120px 28px 80px" }}>
          <div style={{ maxWidth: 1280, margin: "0 auto", width: "100%" }}>

            <div className="hl" style={{ opacity: 0, fontFamily: "var(--font-space-mono)", fontSize: 11, letterSpacing: "0.22em", color: C.mint, marginBottom: 36, display: "flex", alignItems: "center", gap: 12 }}>
              <span className="live-dot" style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: C.mint }} />
              GITHUB ACTIVITY OBSERVATORY · 16 EVENT TYPES · REAL-TIME
            </div>

            <h1 style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "clamp(56px, 11vw, 148px)", lineHeight: 0.88, letterSpacing: "-0.05em", marginBottom: 44 }}>
              {(["TRACK", "EVERY", "PULSE."] as const).map((word, i) => (
                <div key={word} className="hw" style={{ opacity: 0, display: "block", color: i === 1 ? C.mint : C.text }}>
                  {word}
                </div>
              ))}
            </h1>

            <p className="hd" style={{ opacity: 0, maxWidth: 520, fontSize: 18, lineHeight: 1.75, color: C.muted, marginBottom: 52 }}>
              Monitor all 16 GitHub event types across your entire organization.
              From push commits to PR reviews — every action, instant and searchable.
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginBottom: 72 }}>
              {[["Start Tracking", true], ["View Demo ↓", false]].map(([l, p]) => (
                <div key={l as string} className="hb" style={{ opacity: 0 }}>
                  {btn(l as string, p as boolean)}
                </div>
              ))}
            </div>

            <div className="hr" style={{ opacity: 0, height: 1, background: `linear-gradient(90deg, ${C.mint}50, transparent)`, marginBottom: 36 }} />

            <div style={{ display: "flex", flexWrap: "wrap", gap: 48 }}>
              {[
                { n: "16",    label: "Event Types",    col: C.mint   },
                { n: "<100",  label: "ms Latency",     col: C.blue   },
                { n: "∞",     label: "Events Stored",  col: C.purple },
                { n: "0",     label: "Config Files",   col: C.yellow },
              ].map((s) => (
                <div key={s.label} className="hs" style={{ opacity: 0 }}>
                  <div style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: 36, color: s.col, lineHeight: 1, letterSpacing: "-0.04em" }}>{s.n}</div>
                  <div style={{ fontFamily: "var(--font-space-mono)", fontSize: 10, color: C.dim, marginTop: 7, letterSpacing: "0.1em" }}>{s.label}</div>
                </div>
              ))}
            </div>

          </div>
        </section>

        {/* ══ LIVE FEED ═══════════════════════════════════════════════════════ */}
        <section style={{ padding: "80px 28px" }}>
          <div style={{ maxWidth: 1280, margin: "0 auto" }}>
            <div style={{ marginBottom: 48 }}>
              <div className="fl" style={{ fontFamily: "var(--font-space-mono)", fontSize: 11, letterSpacing: "0.2em", color: C.mint, marginBottom: 18 }}>
                LIVE ACTIVITY STREAM
              </div>
              <h2 className="ft" style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "clamp(32px, 5vw, 60px)", letterSpacing: "-0.04em", lineHeight: 0.95 }}>
                Every event.<br />
                <span style={{ color: C.blue }}>Instantly.</span>
              </h2>
            </div>

            {/* Terminal window */}
            <div className="tw" style={{
              opacity: 0, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, overflow: "hidden",
              boxShadow: "0 48px 96px rgba(0,0,0,0.6), 0 0 0 1px rgba(0,255,163,0.04)",
            }}>
              {/* Title bar */}
              <div style={{ padding: "13px 20px", borderBottom: `1px solid ${C.border}`, background: "rgba(255,255,255,0.015)", display: "flex", alignItems: "center", gap: 8 }}>
                {["#ff5f57", "#ffbd2e", "#28c840"].map((c) => (
                  <div key={c} style={{ width: 10, height: 10, borderRadius: "50%", background: c }} />
                ))}
                <span style={{ marginLeft: 16, fontFamily: "var(--font-space-mono)", fontSize: 11, color: C.dim }}>
                  github-tracker — live event stream
                </span>
                <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 7 }}>
                  <span className="live-dot" style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: C.mint }} />
                  <span style={{ fontFamily: "var(--font-space-mono)", fontSize: 10, color: C.mint, letterSpacing: "0.1em" }}>LIVE</span>
                </div>
              </div>

              {/* Column headers */}
              <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "7px 20px", borderBottom: `1px solid ${C.border}`, background: "rgba(255,255,255,0.01)" }}>
                {(["#", "EVENT TYPE", "ACTOR", "REPOSITORY · DETAILS", "AGO"] as const).map((h, i) => (
                  <span key={h} style={{
                    fontFamily: "var(--font-space-mono)", fontSize: 9, color: C.dim, letterSpacing: "0.14em",
                    minWidth: i === 0 ? 24 : i === 1 ? 232 : i === 2 ? 148 : i === 4 ? 36 : undefined,
                    flex: i === 3 ? 1 : undefined, textAlign: (i === 4 ? "right" : "left") as "right" | "left",
                  }}>{h}</span>
                ))}
              </div>

              {/* Rows */}
              {events.map((ev, i) => {
                const isNew = ev.id === newIdRef.current && i === 0;
                return (
                  <div key={ev.id} className={isNew ? "event-row-new" : undefined} style={{
                    display: "flex", alignItems: "center", gap: 16, padding: "11px 20px",
                    borderBottom: `1px solid rgba(255,255,255,0.022)`,
                    borderLeft: `2px solid ${i === 0 ? ev.color : "transparent"}`,
                    opacity: Math.max(0.12, 1 - i * 0.1),
                    transition: "opacity 0.4s ease",
                  }}>
                    <span style={{ fontFamily: "var(--font-space-mono)", fontSize: 10, color: C.dim, minWidth: 24 }}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span style={{
                      fontFamily: "var(--font-space-mono)", fontSize: 10,
                      color: ev.color, background: `${ev.color}12`,
                      padding: "3px 9px", borderRadius: 4, border: `1px solid ${ev.color}28`,
                      minWidth: 232, textAlign: "center" as const, letterSpacing: "0.02em", flexShrink: 0,
                    }}>{ev.type}</span>
                    <span style={{ fontFamily: "var(--font-space-mono)", fontSize: 12, color: C.blue, minWidth: 148, flexShrink: 0 }}>
                      {ev.actor}
                    </span>
                    <span style={{ fontFamily: "var(--font-space-mono)", fontSize: 12, color: "#8892a4", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      <span style={{ color: C.dim }}>{ev.repo}</span>
                      {" · "}{ev.detail}
                    </span>
                    <span style={{ fontFamily: "var(--font-space-mono)", fontSize: 10, color: C.dim, minWidth: 36, textAlign: "right" as const, flexShrink: 0 }}>
                      {ev.time}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ══ STATS ═══════════════════════════════════════════════════════════ */}
        <section style={{ padding: "60px 28px" }}>
          <div style={{ maxWidth: 1280, margin: "0 auto" }}>
            <div style={{
              display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: 1, background: C.border, border: `1px solid ${C.border}`, borderRadius: 12, overflow: "hidden",
            }}>
              {[
                { t: 16,    s: "",    l: "Event Types Supported",  col: C.mint   },
                { t: 100,   s: "ms",  l: "Average Delivery Time",  col: C.blue   },
                { t: 5000,  s: "+",   l: "Events per Second Peak", col: C.purple },
                { t: 0,     s: " cfg",l: "Required Configuration", col: C.yellow },
              ].map((s) => (
                <div key={s.l} style={{ background: C.surface, padding: "40px 32px" }}>
                  <div style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: 52, lineHeight: 1, letterSpacing: "-0.05em", color: s.col, marginBottom: 12 }}>
                    <span className="sn" data-t={s.t}>0</span>
                    <span>{s.s}</span>
                  </div>
                  <div style={{ fontFamily: "var(--font-space-mono)", fontSize: 10, color: C.dim, letterSpacing: "0.1em" }}>{s.l}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ══ EVENT TYPES ═════════════════════════════════════════════════════ */}
        <section id="event-types" style={{ padding: "80px 28px" }}>
          <div style={{ maxWidth: 1280, margin: "0 auto" }}>
            <div style={{ marginBottom: 56, display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 28 }}>
              <div>
                <div style={{ fontFamily: "var(--font-space-mono)", fontSize: 11, letterSpacing: "0.2em", color: C.mint, marginBottom: 18 }}>
                  SUPPORTED EVENTS
                </div>
                <h2 style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "clamp(32px, 5vw, 60px)", letterSpacing: "-0.04em", lineHeight: 0.95 }}>
                  All 16 types.<br />
                  <span style={{ color: C.purple }}>Fully decoded.</span>
                </h2>
              </div>
              <p style={{ maxWidth: 340, color: C.muted, lineHeight: 1.75, fontSize: 15 }}>
                Every GitHub event type tracked, normalized, and delivered — including actor, repository, and full payload with all nested fields.
              </p>
            </div>

            <div className="eg" style={{
              display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(268px, 1fr))",
              gap: 1, background: C.border, border: `1px solid ${C.border}`, borderRadius: 12, overflow: "hidden",
            }}>
              {EVENT_CATALOG.map((evt) => {
                const col = EVENT_COLOR[evt.name] ?? C.slate;
                return (
                  <div key={evt.name} className="ec" style={{ opacity: 0, background: C.surface, padding: "26px", transition: "background 0.2s", cursor: "default" }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "#0d1628")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = C.surface)}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                      <span style={{ fontFamily: "var(--font-space-mono)", fontSize: 20, color: col, lineHeight: 1 }}>{evt.sym}</span>
                      <span style={{ fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: 13, letterSpacing: "-0.01em" }}>
                        <span style={{ color: col }}>{evt.name.replace("Event", "")}</span>
                        <span style={{ color: C.dim }}>Event</span>
                      </span>
                    </div>
                    <p style={{ fontSize: 12, color: C.muted, marginBottom: 16, lineHeight: 1.55 }}>{evt.desc}</p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                      {evt.fields.map((f) => (
                        <span key={f} style={{
                          fontFamily: "var(--font-space-mono)", fontSize: 9, color: C.muted,
                          background: "rgba(255,255,255,0.03)", padding: "2px 7px", borderRadius: 3,
                          border: `1px solid ${C.border}`, letterSpacing: "0.03em",
                        }}>{f}</span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ══ SCHEMA ══════════════════════════════════════════════════════════ */}
        <section style={{ padding: "60px 28px" }}>
          <div style={{ maxWidth: 1280, margin: "0 auto" }}>
            <div style={{
              display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: 52, alignItems: "center",
              background: "linear-gradient(135deg, rgba(0,255,163,0.04), rgba(79,172,254,0.04))",
              border: `1px solid rgba(0,255,163,0.1)`, borderRadius: 14, padding: "52px 52px",
            }}>
              <div className="st" style={{ opacity: 0 }}>
                <div style={{ fontFamily: "var(--font-space-mono)", fontSize: 11, letterSpacing: "0.2em", color: C.blue, marginBottom: 18 }}>
                  BASE EVENT STRUCTURE
                </div>
                <h3 style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: 36, letterSpacing: "-0.04em", lineHeight: 1.05, marginBottom: 20 }}>
                  Consistent schema<br />across every event.
                </h3>
                <p style={{ color: C.muted, lineHeight: 1.75, fontSize: 15 }}>
                  Every event object shares the same base fields, giving you a predictable API regardless of event type.
                  The <code style={{ color: C.mint, fontFamily: "var(--font-space-mono)", fontSize: 13 }}>payload</code> field holds event-specific data.
                </p>
              </div>

              <div className="sb" style={{ opacity: 0 }}>
                <div style={{
                  background: "#030b14", borderRadius: 10, padding: "26px 28px",
                  fontFamily: "var(--font-space-mono)", fontSize: 12, lineHeight: 2.1,
                  border: `1px solid ${C.border}`, letterSpacing: "0.02em",
                }}>
                  {COMMON_FIELDS.map((f) => (
                    <div key={f.key} style={{ display: "flex", gap: 0 }}>
                      <span style={{ color: C.mint, minWidth: 110 }}>{f.key}</span>
                      <span style={{ color: C.blue, minWidth: 90 }}>{f.type}</span>
                      <span style={{ color: C.dim }}>{f.desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ══ FEATURES ════════════════════════════════════════════════════════ */}
        <section id="features" style={{ padding: "80px 28px" }}>
          <div style={{ maxWidth: 1280, margin: "0 auto" }}>
            <div style={{ marginBottom: 64 }}>
              <div style={{ fontFamily: "var(--font-space-mono)", fontSize: 11, letterSpacing: "0.2em", color: C.mint, marginBottom: 18 }}>
                CAPABILITIES
              </div>
              <h2 style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "clamp(32px, 5vw, 60px)", letterSpacing: "-0.04em", lineHeight: 0.95 }}>
                Built for<br />
                <span style={{ color: C.yellow }}>production scale.</span>
              </h2>
            </div>

            <div className="fg" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 20 }}>
              {[
                { sym: "⚡", title: "Real-time Streaming",    col: C.yellow,  desc: "Sub-100ms event delivery via GitHub webhooks. Never miss a push, PR, or star across your entire organization."               },
                { sym: "⬡",  title: "Deep Payload Access",    col: C.blue,    desc: "Every field of every event — commit SHAs, PR states, review bodies, issue labels, actor login, and org context."           },
                { sym: "◈",  title: "Timeline Analytics",     col: C.purple,  desc: "Visualize activity patterns over time. Track velocity, spot bottlenecks, and understand your team's rhythm."               },
                { sym: "⊞",  title: "Org-wide Coverage",      col: C.mint,    desc: "All repositories and all members from one dashboard. Filter by event type, actor, repository, or date range."              },
                { sym: "◉",  title: "Secure by Default",      col: C.coral,   desc: "OAuth2 authentication, fine-grained scoped permissions, and encrypted at-rest storage. Zero trust architecture."           },
                { sym: "✦",  title: "Zero Configuration",     col: C.green,   desc: "Connect your GitHub account and events start flowing immediately. No webhooks to set up, no YAML, no DevOps required."     },
              ].map((f) => (
                <div key={f.title} className="fc" style={{
                  opacity: 0, background: C.surface, border: `1px solid ${C.border}`,
                  borderRadius: 12, padding: "32px", transition: "border-color 0.2s, transform 0.2s",
                }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = `${f.col}40`; e.currentTarget.style.transform = "translateY(-3px)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.transform = "translateY(0)"; }}
                >
                  <div style={{ fontFamily: "var(--font-space-mono)", fontSize: 26, color: f.col, marginBottom: 20, lineHeight: 1 }}>{f.sym}</div>
                  <div style={{ fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: 17, color: f.col, marginBottom: 12 }}>{f.title}</div>
                  <p style={{ color: C.muted, lineHeight: 1.7, fontSize: 14 }}>{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ══ CTA ═════════════════════════════════════════════════════════════ */}
        <section style={{ padding: "80px 28px 120px" }}>
          <div style={{ maxWidth: 1280, margin: "0 auto" }}>
            <div className="cb" style={{
              opacity: 0,
              background: "linear-gradient(135deg, rgba(0,255,163,0.07), rgba(79,172,254,0.07))",
              border: `1px solid rgba(0,255,163,0.18)`,
              borderRadius: 16, padding: "84px 52px", textAlign: "center", position: "relative", overflow: "hidden",
            }}>
              <div style={{ position: "absolute", top: -70, right: -70, width: 300, height: 300, borderRadius: "50%", background: "rgba(0,255,163,0.06)", filter: "blur(70px)", pointerEvents: "none" }} />
              <div style={{ position: "absolute", bottom: -70, left: -70, width: 300, height: 300, borderRadius: "50%", background: "rgba(79,172,254,0.06)", filter: "blur(70px)", pointerEvents: "none" }} />
              <div style={{ position: "relative", zIndex: 1 }}>
                <div style={{ fontFamily: "var(--font-space-mono)", fontSize: 11, letterSpacing: "0.22em", color: C.mint, marginBottom: 24 }}>
                  START NOW · FREE TO TRY
                </div>
                <h2 style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "clamp(40px, 7vw, 80px)", letterSpacing: "-0.05em", lineHeight: 0.92, marginBottom: 28 }}>
                  Your GitHub.<br />Every pulse.
                </h2>
                <p style={{ color: C.muted, fontSize: 18, lineHeight: 1.7, maxWidth: 420, margin: "0 auto 52px" }}>
                  Connect your GitHub account and start monitoring every event across your organization in seconds.
                </p>
                <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
                  <button onClick={() => router.push("/tracker")} style={{
                    fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: 16,
                    background: C.mint, color: C.bg, border: "none",
                    padding: "17px 44px", borderRadius: 8, cursor: "pointer",
                    boxShadow: `0 0 40px rgba(0,255,163,0.32)`,
                    transition: "transform 0.15s, box-shadow 0.15s",
                  }}
                    onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = `0 10px 50px rgba(0,255,163,0.5)`; }}
                    onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = `0 0 40px rgba(0,255,163,0.32)`; }}
                  >
                    Start Tracking Now
                  </button>
                  <button style={{
                    fontFamily: "var(--font-syne)", fontWeight: 600, fontSize: 16,
                    background: "transparent", border: "1px solid rgba(255,255,255,0.14)",
                    color: C.text, padding: "17px 44px", borderRadius: 8, cursor: "pointer",
                    transition: "border-color 0.2s",
                  }}
                    onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.35)")}
                    onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.14)")}
                  >
                    Read the Docs
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ══ FOOTER ══════════════════════════════════════════════════════════ */}
        <footer style={{ borderTop: `1px solid ${C.border}`, padding: "32px 28px" }}>
          <div style={{ maxWidth: 1280, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
            <span style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: 15, letterSpacing: "-0.03em" }}>
              pulse<span style={{ color: C.mint }}>.</span>track
            </span>
            <span style={{ fontFamily: "var(--font-space-mono)", fontSize: 10, color: C.dim, letterSpacing: "0.08em" }}>
              Powered by GitHub REST API v2026-03-10 · Built with Next.js
            </span>
            <div style={{ display: "flex", gap: 24 }}>
              {["Privacy", "Terms", "Status"].map((l) => (
                <a key={l} href="#" style={{ fontFamily: "var(--font-space-mono)", fontSize: 10, color: C.dim, textDecoration: "none", letterSpacing: "0.08em", transition: "color 0.2s" }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = C.muted)}
                  onMouseLeave={(e) => (e.currentTarget.style.color = C.dim)}
                >{l}</a>
              ))}
            </div>
          </div>
        </footer>

      </div>
    </div>
  );
}
