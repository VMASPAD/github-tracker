"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// ─── Design tokens (same as landing) ─────────────────────────────────────────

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

// ─── Types ────────────────────────────────────────────────────────────────────

interface GitHubUser {
  login:       string;
  name:        string | null;
  avatar_url:  string;
  bio:         string | null;
  company:     string | null;
  location:    string | null;
  blog:        string | null;
  followers:   number;
  following:   number;
  public_repos: number;
  public_gists: number;
  created_at:  string;
  html_url:    string;
}

interface GitHubEvent {
  id:         string;
  type:       string;
  actor:      { login: string; avatar_url: string };
  repo:       { name: string; url: string };
  payload:    Record<string, unknown>;
  public:     boolean;
  created_at: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60)  return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60)  return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24)  return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30)  return `${d}d ago`;
  const mo = Math.floor(d / 30);
  return `${mo}mo ago`;
}

function getEventDetail(type: string, payload: Record<string, unknown>): string {
  const p = payload;
  switch (type) {
    case "PushEvent": {
      const commits = (p.commits as unknown[])?.length ?? 0;
      const ref = (p.ref as string)?.replace("refs/heads/", "");
      return `pushed ${commits} commit${commits !== 1 ? "s" : ""} → ${ref}`;
    }
    case "PullRequestEvent": {
      const pr = p.pull_request as Record<string, unknown>;
      const title = (pr?.title as string ?? "").slice(0, 55);
      return `${p.action} PR #${p.number}: "${title}"`;
    }
    case "IssuesEvent": {
      const issue = p.issue as Record<string, unknown>;
      const title = (issue?.title as string ?? "").slice(0, 55);
      return `${p.action} issue #${(issue?.number as number)}: "${title}"`;
    }
    case "WatchEvent":
      return "starred the repository";
    case "ForkEvent": {
      const forkee = p.forkee as Record<string, unknown>;
      return `forked → ${forkee?.full_name as string}`;
    }
    case "CreateEvent":
      return `created ${p.ref_type}${p.ref ? ` "${p.ref}"` : ""}`;
    case "DeleteEvent":
      return `deleted ${p.ref_type} "${p.ref}"`;
    case "PullRequestReviewEvent": {
      const pr = p.pull_request as Record<string, unknown>;
      return `${p.action} review on PR #${pr?.number}`;
    }
    case "PullRequestReviewCommentEvent": {
      const pr = p.pull_request as Record<string, unknown>;
      return `commented on PR #${pr?.number} diff`;
    }
    case "IssueCommentEvent": {
      const issue = p.issue as Record<string, unknown>;
      return `commented on issue #${issue?.number}`;
    }
    case "CommitCommentEvent":
      return "commented on a commit";
    case "ReleaseEvent": {
      const release = p.release as Record<string, unknown>;
      return `published release ${release?.tag_name as string}`;
    }
    case "MemberEvent": {
      const member = p.member as Record<string, unknown>;
      return `${p.action} @${member?.login as string} as collaborator`;
    }
    case "PublicEvent":
      return "made the repository public";
    case "GollumEvent": {
      const pages = (p.pages as unknown[]) ?? [];
      return `${pages.length > 1 ? "updated" : "edited"} ${pages.length} wiki page${pages.length !== 1 ? "s" : ""}`;
    }
    case "DiscussionEvent":
      return `${p.action} a discussion`;
    default:
      return String(p.action ?? "triggered event");
  }
}

function formatJoinDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", { year: "numeric", month: "long" });
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function TrackerPage() {
  const rootRef    = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const inputRef   = useRef<HTMLInputElement>(null);

  const [input,   setInput]   = useState("");
  const [user,    setUser]    = useState<GitHubUser | null>(null);
  const [events,  setEvents]  = useState<GitHubEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");
  const [filter,  setFilter]  = useState("all");
  const [searched, setSearched] = useState("");

  // GSAP hero entrance
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.timeline({ delay: 0.1 })
        .fromTo(".search-label", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" })
        .fromTo(".search-title", { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out" }, "-=0.35")
        .fromTo(".search-sub",   { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, "-=0.5")
        .fromTo(".search-form",  { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }, "-=0.4");
    }, rootRef);
    return () => ctx.revert();
  }, []);

  // Animate results when they appear
  useEffect(() => {
    if (!user || !resultsRef.current) return;
    const ctx = gsap.context(() => {
      gsap.timeline()
        .fromTo(".result-user",  { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" })
        .fromTo(".result-breakdown", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, "-=0.4")
        .fromTo(".result-filters",   { opacity: 0 },        { opacity: 1, duration: 0.5, ease: "power2.out" }, "-=0.3")
        .fromTo(".result-feed",  { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, "-=0.3");
    }, resultsRef);
    return () => ctx.revert();
  }, [user]);

  // ── Fetch ────────────────────────────────────────────────────────────────────
  const handleSearch = useCallback(async (name: string) => {
    const username = name.trim();
    if (!username) return;

    setLoading(true);
    setError("");
    setUser(null);
    setEvents([]);
    setFilter("all");
    setSearched(username);

    try {
      const [userRes, eventsRes] = await Promise.all([
        fetch(`https://api.github.com/users/${encodeURIComponent(username)}`),
        fetch(`https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=100`),
      ]);

      if (userRes.status === 404) {
        setError(`User "@${username}" not found on GitHub.`);
        setLoading(false);
        return;
      }
      if (userRes.status === 403 || eventsRes.status === 403) {
        setError("GitHub API rate limit reached. Please wait a moment and try again.");
        setLoading(false);
        return;
      }
      if (!userRes.ok) {
        setError(`GitHub API error (${userRes.status}). Please try again.`);
        setLoading(false);
        return;
      }

      const userData: GitHubUser       = await userRes.json();
      const eventsData: GitHubEvent[]  = eventsRes.ok ? await eventsRes.json() : [];

      setUser(userData);
      setEvents(eventsData);
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch(input);
  };

  // ── Derived ───────────────────────────────────────────────────────────────────
  const visibleEvents = filter === "all" ? events : events.filter((e) => e.type === filter);

  const typeCounts = events.reduce<Record<string, number>>((acc, e) => {
    acc[e.type] = (acc[e.type] ?? 0) + 1;
    return acc;
  }, {});

  const sortedTypes = Object.entries(typeCounts).sort((a, b) => b[1] - a[1]);

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div ref={rootRef} style={{ background: C.bg, color: C.text, minHeight: "100vh", overflowX: "hidden" }}>

      {/* Backgrounds */}
      <div className="dot-grid" style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0 }} />
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0, background: "radial-gradient(ellipse 70% 45% at 50% 0%, rgba(79,172,254,0.09), transparent)" }} />
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0, background: "radial-gradient(ellipse 40% 30% at 10% 80%, rgba(0,255,163,0.05), transparent)" }} />

      <div style={{ position: "relative", zIndex: 1 }}>

        {/* ══ NAV ════════════════════════════════════════════════════════════ */}
        <nav style={{
          position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
          backdropFilter: "blur(24px)", WebkitBackdropFilter: "blur(24px)",
          background: "rgba(3,11,20,0.78)", borderBottom: `1px solid ${C.border}`,
        }}>
          <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 28px", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <Link href="/" style={{
                fontFamily: "var(--font-space-mono)", fontSize: 11, color: C.muted, textDecoration: "none",
                letterSpacing: "0.06em", display: "flex", alignItems: "center", gap: 8, transition: "color 0.2s",
              }}
                onMouseEnter={(e) => (e.currentTarget.style.color = C.text)}
                onMouseLeave={(e) => (e.currentTarget.style.color = C.muted)}
              >
                ← Home
              </Link>
              <div style={{ width: 1, height: 16, background: C.border }} />
              <Link href="/" style={{ textDecoration: "none" }}>
                <span style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: 17, letterSpacing: "-0.03em", color: C.text }}>
                  pulse<span style={{ color: C.mint }}>.</span>track
                </span>
              </Link>
            </div>
            {searched && (
              <span style={{ fontFamily: "var(--font-space-mono)", fontSize: 11, color: C.dim, letterSpacing: "0.08em" }}>
                tracking <span style={{ color: C.blue }}>@{searched}</span>
              </span>
            )}
          </div>
        </nav>

        {/* ══ SEARCH HERO ════════════════════════════════════════════════════ */}
        <section style={{ minHeight: user ? "auto" : "100vh", display: "flex", flexDirection: "column", justifyContent: "center", padding: user ? "100px 28px 60px" : "120px 28px 80px" }}>
          <div style={{ maxWidth: 800, margin: "0 auto", width: "100%", textAlign: "center" }}>

            <div className="search-label" style={{ opacity: 0, fontFamily: "var(--font-space-mono)", fontSize: 11, letterSpacing: "0.22em", color: C.blue, marginBottom: 32, display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
              <span className="live-dot" style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: C.blue }} />
              GITHUB ACTIVITY TRACKER
            </div>

            <h1 className="search-title" style={{ opacity: 0, fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: "clamp(40px, 8vw, 100px)", lineHeight: 0.9, letterSpacing: "-0.05em", marginBottom: 28 }}>
              <span style={{ color: C.text }}>WHO ARE YOU</span><br />
              <span style={{ color: C.blue }}>TRACKING?</span>
            </h1>

            <p className="search-sub" style={{ opacity: 0, color: C.muted, fontSize: 16, lineHeight: 1.7, marginBottom: 44 }}>
              Enter any GitHub username to see their public activity — all event types, repos, and timestamps.
            </p>

            {/* Search form */}
            <form className="search-form" onSubmit={onSubmit} style={{ opacity: 0, display: "flex", gap: 12, maxWidth: 560, margin: "0 auto" }}>
              <div style={{ flex: 1, position: "relative" }}>
                <span style={{ position: "absolute", left: 18, top: "50%", transform: "translateY(-50%)", fontFamily: "var(--font-space-mono)", fontSize: 14, color: C.dim, pointerEvents: "none" }}>@</span>
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="torvalds"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  style={{
                    width: "100%", padding: "15px 18px 15px 34px",
                    fontFamily: "var(--font-space-mono)", fontSize: 15, letterSpacing: "0.03em",
                    background: C.surface, color: C.text,
                    border: `1px solid rgba(79,172,254,0.25)`, borderRadius: 8,
                    outline: "none", transition: "border-color 0.2s, box-shadow 0.2s",
                  }}
                  onFocus={(e) => { e.currentTarget.style.borderColor = "rgba(79,172,254,0.6)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(79,172,254,0.1)"; }}
                  onBlur={(e)  => { e.currentTarget.style.borderColor = "rgba(79,172,254,0.25)"; e.currentTarget.style.boxShadow = "none"; }}
                />
              </div>
              <button
                type="submit"
                disabled={loading || !input.trim()}
                style={{
                  fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: 15,
                  background: loading ? "rgba(79,172,254,0.2)" : C.blue,
                  color: loading ? C.muted : C.bg,
                  border: "none", padding: "15px 28px", borderRadius: 8, cursor: loading ? "not-allowed" : "pointer",
                  transition: "all 0.2s", whiteSpace: "nowrap", flexShrink: 0,
                  boxShadow: loading ? "none" : "0 0 24px rgba(79,172,254,0.3)",
                }}
                onMouseEnter={(e) => { if (!loading && input.trim()) { e.currentTarget.style.boxShadow = "0 6px 32px rgba(79,172,254,0.5)"; e.currentTarget.style.transform = "translateY(-1px)"; } }}
                onMouseLeave={(e) => { e.currentTarget.style.boxShadow = "0 0 24px rgba(79,172,254,0.3)"; e.currentTarget.style.transform = "translateY(0)"; }}
              >
                {loading ? "Tracking…" : "Track →"}
              </button>
            </form>

            {/* Error */}
            {error && (
              <div style={{ marginTop: 24, padding: "14px 20px", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)", borderRadius: 8, fontFamily: "var(--font-space-mono)", fontSize: 13, color: C.coral }}>
                ⚠ {error}
              </div>
            )}

            {/* Loading dots */}
            {loading && (
              <div style={{ marginTop: 48, display: "flex", justifyContent: "center", gap: 8 }}>
                {[0, 1, 2].map((i) => (
                  <div key={i} style={{
                    width: 8, height: 8, borderRadius: "50%", background: C.blue,
                    animation: `livePulse 1.2s ease ${i * 0.2}s infinite`,
                  }} />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ══ RESULTS ════════════════════════════════════════════════════════ */}
        {user && (
          <div ref={resultsRef}>
            <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 28px 100px" }}>

              {/* ── User card ─────────────────────────────────────────────── */}
              <div className="result-user" style={{
                opacity: 0, display: "flex", gap: 32, alignItems: "flex-start", flexWrap: "wrap",
                background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "36px 40px", marginBottom: 28,
              }}>
                {/* Avatar */}
                <div style={{ flexShrink: 0 }}>
                  <div style={{ width: 88, height: 88, borderRadius: "50%", overflow: "hidden", border: `2px solid rgba(79,172,254,0.3)`, boxShadow: "0 0 24px rgba(79,172,254,0.2)" }}>
                    <Image
                      src={user.avatar_url}
                      alt={user.login}
                      width={88}
                      height={88}
                      style={{ objectFit: "cover" }}
                    />
                  </div>
                </div>

                {/* Info */}
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 14, flexWrap: "wrap", marginBottom: 6 }}>
                    {user.name && (
                      <span style={{ fontFamily: "var(--font-syne)", fontWeight: 800, fontSize: 26, letterSpacing: "-0.03em" }}>{user.name}</span>
                    )}
                    <a href={user.html_url} target="_blank" rel="noopener noreferrer"
                      style={{ fontFamily: "var(--font-space-mono)", fontSize: 14, color: C.blue, textDecoration: "none", letterSpacing: "0.02em" }}
                      onMouseEnter={(e) => (e.currentTarget.style.textDecoration = "underline")}
                      onMouseLeave={(e) => (e.currentTarget.style.textDecoration = "none")}
                    >
                      @{user.login}
                    </a>
                  </div>

                  {user.bio && (
                    <p style={{ color: C.muted, fontSize: 14, lineHeight: 1.6, marginBottom: 16, maxWidth: 520 }}>{user.bio}</p>
                  )}

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
                    {[
                      { n: user.followers.toLocaleString(),  l: "followers"    },
                      { n: user.following.toLocaleString(),  l: "following"    },
                      { n: user.public_repos.toLocaleString(), l: "repos"      },
                      { n: user.public_gists.toLocaleString(), l: "gists"      },
                    ].map((s) => (
                      <div key={s.l}>
                        <span style={{ fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: 18, color: C.text }}>{s.n}</span>
                        {" "}
                        <span style={{ fontFamily: "var(--font-space-mono)", fontSize: 11, color: C.dim, letterSpacing: "0.08em" }}>{s.l}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Meta */}
                <div style={{ display: "flex", flexDirection: "column", gap: 10, flexShrink: 0 }}>
                  {[
                    user.company  && { icon: "⊕", val: user.company                 },
                    user.location && { icon: "◎", val: user.location                },
                    user.blog     && { icon: "◈", val: user.blog.replace(/^https?:\/\//, "") },
                  ].filter(Boolean).map((m, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontFamily: "var(--font-space-mono)", fontSize: 12, color: C.dim }}>{(m as {icon:string;val:string}).icon}</span>
                      <span style={{ fontFamily: "var(--font-space-mono)", fontSize: 12, color: C.muted }}>{(m as {icon:string;val:string}).val}</span>
                    </div>
                  ))}
                  <div style={{ fontFamily: "var(--font-space-mono)", fontSize: 11, color: C.dim, marginTop: 4 }}>
                    Joined {formatJoinDate(user.created_at)}
                  </div>
                </div>
              </div>

              {/* ── Event type breakdown ───────────────────────────────────── */}
              {events.length > 0 && (
                <div className="result-breakdown" style={{ opacity: 0, marginBottom: 20 }}>
                  <div style={{ fontFamily: "var(--font-space-mono)", fontSize: 10, letterSpacing: "0.16em", color: C.dim, marginBottom: 14 }}>
                    {events.length} PUBLIC EVENTS · BREAKDOWN BY TYPE
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {sortedTypes.map(([type, count]) => {
                      const col = EVENT_COLOR[type] ?? C.slate;
                      return (
                        <div key={type} style={{
                          display: "flex", alignItems: "center", gap: 8,
                          background: `${col}10`, border: `1px solid ${col}28`,
                          padding: "6px 14px", borderRadius: 6,
                        }}>
                          <span style={{ fontFamily: "var(--font-space-mono)", fontSize: 10, color: col, letterSpacing: "0.04em" }}>
                            {type.replace("Event", "")}
                          </span>
                          <span style={{ fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: 14, color: col }}>{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ── Filter tabs ────────────────────────────────────────────── */}
              {events.length > 0 && (
                <div className="result-filters" style={{ opacity: 0, display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
                  {["all", ...sortedTypes.map(([t]) => t)].map((type) => {
                    const isActive = filter === type;
                    const col = type === "all" ? C.text : (EVENT_COLOR[type] ?? C.slate);
                    return (
                      <button key={type} onClick={() => setFilter(type)} style={{
                        fontFamily: "var(--font-space-mono)", fontSize: 10, letterSpacing: "0.06em",
                        color: isActive ? (type === "all" ? C.bg : C.bg) : col,
                        background: isActive ? col : "transparent",
                        border: `1px solid ${isActive ? col : `${col}40`}`,
                        padding: "5px 12px", borderRadius: 5, cursor: "pointer", transition: "all 0.15s",
                      }}>
                        {type === "all" ? `ALL (${events.length})` : type.replace("Event", "")}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* ── Event feed terminal ────────────────────────────────────── */}
              {events.length > 0 ? (
                <div className="result-feed" style={{
                  opacity: 0, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, overflow: "hidden",
                  boxShadow: "0 40px 80px rgba(0,0,0,0.5)",
                }}>
                  {/* Title bar */}
                  <div style={{ padding: "13px 20px", borderBottom: `1px solid ${C.border}`, background: "rgba(255,255,255,0.015)", display: "flex", alignItems: "center", gap: 8 }}>
                    {["#ff5f57", "#ffbd2e", "#28c840"].map((c) => (
                      <div key={c} style={{ width: 10, height: 10, borderRadius: "50%", background: c }} />
                    ))}
                    <span style={{ marginLeft: 16, fontFamily: "var(--font-space-mono)", fontSize: 11, color: C.dim }}>
                      @{user.login} — {visibleEvents.length} event{visibleEvents.length !== 1 ? "s" : ""}
                      {filter !== "all" && ` · filtered: ${filter}`}
                    </span>
                  </div>

                  {/* Col headers */}
                  <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "7px 20px", borderBottom: `1px solid ${C.border}`, background: "rgba(255,255,255,0.01)" }}>
                    {(["#", "EVENT TYPE", "REPOSITORY · DETAILS", "WHEN"] as const).map((h, i) => (
                      <span key={h} style={{
                        fontFamily: "var(--font-space-mono)", fontSize: 9, color: C.dim, letterSpacing: "0.14em",
                        minWidth: i === 0 ? 32 : i === 1 ? 236 : i === 3 ? 80 : undefined,
                        flex: i === 2 ? 1 : undefined,
                        textAlign: (i === 3 ? "right" : "left") as "right" | "left",
                      }}>{h}</span>
                    ))}
                  </div>

                  {/* Rows */}
                  {visibleEvents.map((ev, i) => {
                    const col = EVENT_COLOR[ev.type] ?? C.slate;
                    const detail = getEventDetail(ev.type, ev.payload);
                    return (
                      <div key={ev.id} style={{
                        display: "flex", alignItems: "center", gap: 16, padding: "11px 20px",
                        borderBottom: `1px solid rgba(255,255,255,0.022)`,
                        borderLeft: `2px solid ${i % 2 === 0 ? `${col}30` : "transparent"}`,
                        transition: "background 0.15s",
                      }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.02)")}
                        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                      >
                        <span style={{ fontFamily: "var(--font-space-mono)", fontSize: 10, color: C.dim, minWidth: 32, textAlign: "right" as const }}>
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span style={{
                          fontFamily: "var(--font-space-mono)", fontSize: 10,
                          color: col, background: `${col}12`,
                          padding: "3px 9px", borderRadius: 4, border: `1px solid ${col}28`,
                          minWidth: 236, textAlign: "center" as const, letterSpacing: "0.02em", flexShrink: 0,
                        }}>
                          {ev.type}
                        </span>
                        <span style={{ fontFamily: "var(--font-space-mono)", fontSize: 12, color: "#8892a4", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          <a href={`https://github.com/${ev.repo.name}`} target="_blank" rel="noopener noreferrer"
                            style={{ color: C.dim, textDecoration: "none" }}
                            onMouseEnter={(e) => (e.currentTarget.style.color = C.blue)}
                            onMouseLeave={(e) => (e.currentTarget.style.color = C.dim)}
                          >
                            {ev.repo.name}
                          </a>
                          {" · "}{detail}
                        </span>
                        <span style={{ fontFamily: "var(--font-space-mono)", fontSize: 10, color: C.dim, minWidth: 80, textAlign: "right" as const, flexShrink: 0 }}>
                          {timeAgo(ev.created_at)}
                        </span>
                      </div>
                    );
                  })}

                  {/* Empty filter state */}
                  {visibleEvents.length === 0 && (
                    <div style={{ padding: "48px 20px", textAlign: "center", fontFamily: "var(--font-space-mono)", fontSize: 12, color: C.dim }}>
                      No {filter} events in the last 90 days.
                    </div>
                  )}
                </div>
              ) : (
                !loading && (
                  <div style={{
                    padding: "60px", textAlign: "center",
                    background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12,
                  }}>
                    <div style={{ fontFamily: "var(--font-syne)", fontWeight: 700, fontSize: 20, color: C.muted, marginBottom: 10 }}>No public events</div>
                    <div style={{ fontFamily: "var(--font-space-mono)", fontSize: 12, color: C.dim }}>
                      @{user.login} has no public activity in the last 90 days.
                    </div>
                  </div>
                )
              )}

              {/* Rate limit notice */}
              <div style={{ marginTop: 20, fontFamily: "var(--font-space-mono)", fontSize: 10, color: C.dim, textAlign: "center", letterSpacing: "0.06em" }}>
                Data from GitHub REST API · Unauthenticated: 60 requests/hr · Last 90 days of public events
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
