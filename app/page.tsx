"use client";

import { useState, useEffect, useCallback } from "react";

// ── Types ──────────────────────────────────────────────────────────────────
interface Job {
  title: string;
  company_name: string;
  location: string;
  description: string;
  detected_extensions?: {
    posted_at?: string;
    salary?: string;
    work_from_home?: boolean;
    schedule_type?: string;
  };
  job_highlights?: Array<{ title: string; items: string[] }>;
  apply_options?: Array<{ title: string; link: string }>;
  thumbnail?: string;
  job_id?: string;
}

interface ApiResponse {
  success: boolean;
  jobs: Job[];
  count: number;
  query: string;
  location?: string;
  error?: string;
}

// ── Constants ──────────────────────────────────────────────────────────────

const TECH_CATEGORIES = [
  { id: "software",      label: "Software Dev",    icon: "💻", color: "#3b82f6" },
  { id: "data",          label: "Data & Analytics", icon: "📊", color: "#8b5cf6" },
  { id: "product",       label: "Product",          icon: "🧩", color: "#06b6d4" },
  { id: "design",        label: "UI/UX Design",     icon: "🎨", color: "#ec4899" },
  { id: "devops",        label: "DevOps / Cloud",   icon: "☁️", color: "#10b981" },
  { id: "cybersecurity", label: "Cybersecurity",    icon: "🔐", color: "#f59e0b" },
];

const OTHER_CATEGORIES = [
  { id: "graduate",        label: "Graduate Trainee", icon: "🎓", color: "#3b82f6" },
  { id: "nysc",            label: "NYSC / Corper",    icon: "🇳🇬", color: "#10b981" },
  { id: "finance",         label: "Finance & Banking", icon: "🏦", color: "#8b5cf6" },
  { id: "marketing",       label: "Marketing",         icon: "📣", color: "#f59e0b" },
  { id: "sales",           label: "Sales / BD",        icon: "📈", color: "#ec4899" },
  { id: "engineering",     label: "Engineering",        icon: "⚙️", color: "#06b6d4" },
  { id: "healthcare",      label: "Healthcare",         icon: "🏥", color: "#10b981" },
  { id: "customer service",label: "Customer Service",   icon: "🎯", color: "#3b82f6" },
  { id: "hr",              label: "Human Resources",    icon: "👥", color: "#8b5cf6" },
  { id: "logistics",       label: "Logistics & SCM",    icon: "🚚", color: "#f59e0b" },
  { id: "law",             label: "Legal / Compliance", icon: "⚖️", color: "#ec4899" },
  { id: "media",           label: "Media & Content",    icon: "📝", color: "#06b6d4" },
];

const CITIES = [
  { id: "",                label: "🌍 All Nigeria" },
  { id: "Lagos",           label: "🏙️ Lagos" },
  { id: "Abuja",           label: "🏛️ Abuja" },
  { id: "Port Harcourt",   label: "⚓ Port Harcourt" },
  { id: "Ibadan",          label: "🌆 Ibadan" },
  { id: "Kano",            label: "🌇 Kano" },
  { id: "remote",          label: "🏠 Remote / WFH" },
];

const POPULAR_SEARCHES = [
  "Software Developer", "Data Analyst", "Graduate Trainee",
  "Product Manager", "UI UX Designer", "Business Analyst",
  "NYSC Placement", "Account Officer", "Customer Care", "DevOps Engineer",
];

// ── Helpers ────────────────────────────────────────────────────────────────
function getInitials(name: string): string {
  return name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
}

function timeAgo(posted?: string): string {
  if (!posted) return "";
  return posted;
}

function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max).trimEnd() + "…" : text;
}

function isEntryLevel(job: Job): boolean {
  const signals = [
    "entry level", "entry-level", "junior", "graduate trainee",
    "management trainee", "intern", "nysc", "corps member",
    "fresh graduate", "trainee", "associate", "assistant",
  ];
  const text = `${job.title} ${job.description}`.toLowerCase();
  return signals.some((s) => text.includes(s));
}

function isTechJob(job: Job): boolean {
  const techWords = [
    "software", "developer", "engineer", "data", "product", "design",
    "devops", "cloud", "cyber", "security", "ui", "ux", "frontend",
    "backend", "fullstack", "python", "javascript", "react", "node",
    "ai", "machine learning", "it ", "technology",
  ];
  const text = `${job.title} ${job.description}`.toLowerCase();
  return techWords.some((w) => text.includes(w));
}

// ── Skeleton Card ──────────────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="job-card" style={{ opacity: 0.6 }}>
      <div style={{ display: "flex", gap: 14, marginBottom: 14 }}>
        <div className="skeleton" style={{ width: 48, height: 48, borderRadius: 12, flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div className="skeleton" style={{ height: 17, width: "70%", marginBottom: 8 }} />
          <div className="skeleton" style={{ height: 13, width: "45%" }} />
        </div>
      </div>
      <div className="skeleton" style={{ height: 13, width: "90%", marginBottom: 7 }} />
      <div className="skeleton" style={{ height: 13, width: "78%", marginBottom: 16 }} />
      <div style={{ display: "flex", gap: 8 }}>
        {[80, 65, 75].map((w, i) => (
          <div key={i} className="skeleton" style={{ height: 22, width: w, borderRadius: 50 }} />
        ))}
      </div>
    </div>
  );
}

// ── Job Detail Modal ────────────────────────────────────────────────────────
function JobModal({ job, onClose }: { job: Job; onClose: () => void }) {
  const applyLink = job.apply_options?.[0]?.link;
  const tech = isTechJob(job);
  const entry = isEntryLevel(job);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog" aria-modal="true"
    >
      <div className="modal-content">
        {/* Gradient top bar */}
        <div
          style={{
            height: 4,
            background: tech
              ? "linear-gradient(90deg, #3b82f6, #8b5cf6, #06b6d4)"
              : "linear-gradient(90deg, #10b981, #3b82f6, #8b5cf6)",
            borderRadius: "20px 20px 0 0",
          }}
        />

        {/* Header */}
        <div style={{ padding: "24px 28px 0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, marginBottom: 18 }}>
            <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
              {job.thumbnail ? (
                <img
                  src={job.thumbnail} alt={job.company_name}
                  style={{ width: 60, height: 60, borderRadius: 14, objectFit: "contain", background: "rgba(255,255,255,0.05)", flexShrink: 0, border: "1px solid rgba(59,130,246,0.2)" }}
                />
              ) : (
                <div className="company-logo" style={{ width: 60, height: 60, fontSize: "1.4rem" }}>
                  {getInitials(job.company_name)}
                </div>
              )}
              <div>
                <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "1.3rem", fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.3, marginBottom: 5 }}>
                  {job.title}
                </h2>
                <p style={{ fontSize: "1rem", fontWeight: 600, color: "var(--accent-primary)", marginBottom: 4 }}>
                  {job.company_name}
                </p>
                <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>📍 {job.location}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, color: "var(--text-secondary)", width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: "1.2rem", flexShrink: 0 }}
              aria-label="Close"
            >×</button>
          </div>

          {/* Badges */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
            {entry && <span className="badge badge-green">✅ Entry Level</span>}
            {tech && <span className="badge badge-blue">💻 Tech</span>}
            {job.detected_extensions?.schedule_type && (
              <span className="badge badge-purple">🕐 {job.detected_extensions.schedule_type}</span>
            )}
            {job.detected_extensions?.work_from_home && (
              <span className="badge badge-cyan">🏠 Remote</span>
            )}
            {job.detected_extensions?.salary && (
              <span className="badge badge-orange">💰 {job.detected_extensions.salary}</span>
            )}
            {job.detected_extensions?.posted_at && (
              <span className="badge badge-purple">🕐 {timeAgo(job.detected_extensions.posted_at)}</span>
            )}
            <span className="badge badge-cyan">🇳🇬 Nigeria</span>
          </div>
        </div>

        <div className="divider" style={{ margin: "0 28px" }} />

        {/* Body */}
        <div style={{ padding: "0 28px 28px" }}>
          {/* Highlights */}
          {job.job_highlights?.map((h, i) => (
            <div key={i} style={{ marginBottom: 20 }}>
              <h3 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "0.85rem", fontWeight: 700, color: "var(--accent-primary)", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                {h.title}
              </h3>
              <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 7 }}>
                {h.items.map((item, j) => (
                  <li key={j} style={{ display: "flex", gap: 10, fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
                    <span style={{ color: "var(--accent-green)", flexShrink: 0 }}>✓</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {job.job_highlights && job.job_highlights.length > 0 && <div className="divider" />}

          {/* Description */}
          <div style={{ marginBottom: 28 }}>
            <h3 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "0.85rem", fontWeight: 700, color: "var(--accent-primary)", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.06em" }}>
              About This Role
            </h3>
            <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", lineHeight: 1.85, whiteSpace: "pre-line" }}>
              {job.description}
            </p>
          </div>

          {/* Apply options */}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {job.apply_options && job.apply_options.length > 0 ? (
              job.apply_options.map((opt, i) => (
                <a
                  key={i} href={opt.link} target="_blank" rel="noopener noreferrer"
                  className="apply-btn"
                  style={i > 0 ? { background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.3)", boxShadow: "none" } : {}}
                >
                  {i === 0 ? "🚀" : "🔗"} Apply via {opt.title}
                </a>
              ))
            ) : (
              <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", fontStyle: "italic" }}>
                No direct link — search on the company&apos;s website.
              </p>
            )}
          </div>

          {applyLink && (
            <p style={{ marginTop: 10, fontSize: "0.75rem", color: "var(--text-muted)" }}>
              🔒 You&apos;ll be redirected to the company&apos;s official application page
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Job Card ───────────────────────────────────────────────────────────────
function JobCard({ job, index, onClick }: { job: Job; index: number; onClick: () => void }) {
  const applyLink = job.apply_options?.[0]?.link;
  const tech = isTechJob(job);
  const entry = isEntryLevel(job);

  return (
    <article
      className="job-card"
      onClick={onClick}
      style={{ animationDelay: `${index * 0.04}s`, opacity: 0, animation: `fadeInUp 0.4s ease ${index * 0.04}s forwards` }}
      role="button" tabIndex={0} aria-label={`${job.title} at ${job.company_name}`}
      onKeyDown={(e) => e.key === "Enter" && onClick()}
    >
      {/* Top row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 12 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start", flex: 1, minWidth: 0 }}>
          {job.thumbnail ? (
            <img
              src={job.thumbnail} alt={job.company_name}
              style={{ width: 46, height: 46, borderRadius: 11, objectFit: "contain", background: "rgba(255,255,255,0.05)", flexShrink: 0, border: "1px solid rgba(59,130,246,0.15)" }}
            />
          ) : (
            <div className="company-logo">{getInitials(job.company_name)}</div>
          )}
          <div style={{ minWidth: 0 }}>
            <h3 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "0.975rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: 2, lineHeight: 1.35 }}>
              {job.title}
            </h3>
            <p style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--accent-primary)", marginBottom: 1 }}>
              {job.company_name}
            </p>
            <p style={{ fontSize: "0.77rem", color: "var(--text-secondary)" }}>
              📍 {job.location || "Nigeria"}
            </p>
          </div>
        </div>
        {job.detected_extensions?.posted_at && (
          <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", whiteSpace: "nowrap", flexShrink: 0, paddingTop: 2 }}>
            {timeAgo(job.detected_extensions.posted_at)}
          </span>
        )}
      </div>

      {/* Description preview */}
      <p style={{ fontSize: "0.82rem", color: "var(--text-secondary)", lineHeight: 1.65, marginBottom: 12 }}>
        {truncate(job.description, 150)}
      </p>

      {/* Tags */}
      <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginBottom: 14 }}>
        {entry && <span className="badge badge-green">Entry Level</span>}
        {tech && <span className="badge badge-blue">💻 Tech</span>}
        {job.detected_extensions?.schedule_type && (
          <span className="badge badge-purple">{job.detected_extensions.schedule_type}</span>
        )}
        {job.detected_extensions?.work_from_home && (
          <span className="badge badge-cyan">🏠 Remote</span>
        )}
        {job.detected_extensions?.salary && (
          <span className="badge badge-orange">💰 {job.detected_extensions.salary}</span>
        )}
      </div>

      {/* Footer */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 12, borderTop: "1px solid rgba(59,130,246,0.08)" }}>
        <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>View details →</span>
        {applyLink && (
          <a
            href={applyLink} target="_blank" rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            style={{ background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", color: "white", padding: "6px 14px", borderRadius: 8, fontSize: "0.78rem", fontWeight: 700, textDecoration: "none", transition: "all 0.2s ease" }}
          >
            Apply Now →
          </a>
        )}
      </div>
    </article>
  );
}

// ── Category Pill ──────────────────────────────────────────────────────────
function CategoryPill({
  id, label, icon, color, active, onClick,
}: { id: string; label: string; icon: string; color: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      id={`cat-${id || "all"}`}
      style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        padding: "7px 15px",
        borderRadius: 50,
        border: active ? `1px solid ${color}` : "1px solid rgba(59,130,246,0.15)",
        background: active
          ? `${color}1a`
          : "rgba(14,30,53,0.7)",
        color: active ? color : "var(--text-secondary)",
        fontWeight: 600,
        fontSize: "0.82rem",
        cursor: "pointer",
        whiteSpace: "nowrap",
        transition: "all 0.2s ease",
        boxShadow: active ? `0 0 12px ${color}33` : "none",
      }}
    >
      <span>{icon}</span> {label}
    </button>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function Home() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [city, setCity] = useState("");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "tech" | "non-tech">("all");
  const [searchLabel, setSearchLabel] = useState("");

  const fetchJobs = useCallback(
    async (q: string, cat: string, c: string) => {
      setLoading(true);
      setError(null);
      setHasSearched(true);

      try {
        const params = new URLSearchParams({ q, category: cat, city: c });
        const res = await fetch(`/api/jobs?${params}`);
        const data: ApiResponse = await res.json();
        if (!data.success) throw new Error(data.error || "Failed to fetch jobs");
        setJobs(data.jobs);
        setSearchLabel(data.location || "Nigeria");
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Something went wrong");
        setJobs([]);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Auto-load on mount
  useEffect(() => {
    fetchJobs("", "graduate", "");
  }, [fetchJobs]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCategory("");
    fetchJobs(query, "", city);
  };

  const handleCategory = (cat: string) => {
    setCategory(cat);
    setQuery("");
    fetchJobs("", cat, city);
  };

  const handleCity = (c: string) => {
    setCity(c);
    fetchJobs(query, category, c);
  };

  const handlePopular = (term: string) => {
    setQuery(term);
    setCategory("");
    fetchJobs(term, "", city);
  };

  // Filter by tab
  const displayedJobs = jobs.filter((job) => {
    if (activeTab === "tech") return isTechJob(job);
    if (activeTab === "non-tech") return !isTechJob(job);
    return true;
  });

  const techCount = jobs.filter(isTechJob).length;
  const nonTechCount = jobs.filter((j) => !isTechJob(j)).length;

  return (
    <>
      {/* Background orbs */}
      <div className="orb orb-1" />
      <div className="orb orb-2" />

      <div style={{ minHeight: "100vh", position: "relative", zIndex: 1, paddingBottom: 60 }}>

        {/* ── Nav ─────────────────────────────────────────────────────── */}
        <nav style={{ position: "sticky", top: 0, zIndex: 40, background: "rgba(5,11,24,0.88)", backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(59,130,246,0.1)", padding: "0 24px" }}>
          <div style={{ maxWidth: 1100, margin: "0 auto", height: 62, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <span style={{ fontSize: "1.4rem" }}>🇳🇬</span>
              <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "1.2rem", fontWeight: 800, background: "linear-gradient(135deg,#3b82f6,#8b5cf6)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                NaijaJobs
              </span>
              <span style={{ fontSize: "0.72rem", background: "rgba(59,130,246,0.15)", border: "1px solid rgba(59,130,246,0.3)", borderRadius: 4, padding: "2px 7px", color: "#60a5fa", fontWeight: 700 }}>BETA</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div className="pulse-dot" />
              <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>Live jobs</span>
            </div>
          </div>
        </nav>

        {/* ── Hero ─────────────────────────────────────────────────────── */}
        <div className="hero-gradient grid-pattern" style={{ padding: "52px 24px 44px" }}>
          <div style={{ maxWidth: 760, margin: "0 auto", textAlign: "center" }}>
            <div
              className="animate-fade-up"
              style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.25)", borderRadius: 50, padding: "5px 16px", marginBottom: 22, fontSize: "0.82rem", color: "#60a5fa", fontWeight: 600 }}
            >
              🔥 Entry-level & Graduate Jobs across Nigeria
            </div>

            <h1
              className="animate-fade-up"
              style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "clamp(1.9rem,5vw,3rem)", fontWeight: 800, lineHeight: 1.15, marginBottom: 14, animationDelay: "0.1s" }}
            >
              Find Your First{" "}
              <span style={{ background: "linear-gradient(135deg,#3b82f6,#8b5cf6,#06b6d4)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                Job in Nigeria
              </span>
            </h1>

            <p className="animate-fade-up" style={{ fontSize: "0.98rem", color: "var(--text-secondary)", marginBottom: 30, lineHeight: 1.7, animationDelay: "0.15s" }}>
              Discover entry-level &amp; graduate roles in <strong style={{ color: "var(--text-primary)" }}>Tech, Finance, Marketing, Engineering</strong> and more — across Lagos, Abuja, Port Harcourt &amp; beyond.
            </p>

            {/* Search form */}
            <form onSubmit={handleSearch} className="animate-fade-up" style={{ animationDelay: "0.2s" }}>
              <div className="search-container" style={{ display: "flex", alignItems: "center", padding: "8px 10px 8px 18px", gap: 10 }}>
                <span style={{ fontSize: "1.05rem", flexShrink: 0 }}>🔍</span>
                <input
                  type="text"
                  id="job-search-input"
                  className="search-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by role, skill or company… e.g. 'React Developer'"
                  style={{ flex: 1, padding: "6px 0" }}
                />
                {/* City selector */}
                <select
                  id="city-select"
                  value={city}
                  onChange={(e) => { setCity(e.target.value); }}
                  style={{ background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.2)", borderRadius: 9, color: "var(--text-secondary)", padding: "8px 10px", fontSize: "0.82rem", cursor: "pointer", flexShrink: 0, maxWidth: 130 }}
                >
                  {CITIES.map((c) => (
                    <option key={c.id} value={c.id} style={{ background: "#0a1628" }}>{c.label}</option>
                  ))}
                </select>
                <button id="search-submit-btn" type="submit" className="btn-primary" disabled={loading} style={{ flexShrink: 0 }}>
                  {loading ? "Searching…" : "Search"}
                </button>
              </div>
            </form>

            {/* Popular searches */}
            <div className="animate-fade-up" style={{ marginTop: 18, display: "flex", gap: 7, flexWrap: "wrap", justifyContent: "center", animationDelay: "0.3s" }}>
              <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", alignSelf: "center" }}>Trending:</span>
              {POPULAR_SEARCHES.map((term) => (
                <button
                  key={term}
                  onClick={() => handlePopular(term)}
                  id={`popular-${term.replace(/\s+/g, "-").toLowerCase()}`}
                  style={{ background: "rgba(59,130,246,0.07)", border: "1px solid rgba(59,130,246,0.14)", borderRadius: 50, padding: "3px 11px", fontSize: "0.77rem", color: "var(--text-secondary)", cursor: "pointer", transition: "all 0.2s ease" }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.color = "#60a5fa"; (e.currentTarget as HTMLElement).style.borderColor = "rgba(59,130,246,0.45)"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)"; (e.currentTarget as HTMLElement).style.borderColor = "rgba(59,130,246,0.14)"; }}
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Main Content ──────────────────────────────────────────────── */}
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 24px" }}>

          {/* ── Category Sections ────────────────────────────────────── */}
          <div style={{ marginBottom: 28 }}>
            {/* Tech section */}
            <div style={{ marginBottom: 16 }}>
              <p style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--accent-primary)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 10 }}>
                💻 Tech Roles
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {TECH_CATEGORIES.map((cat) => (
                  <CategoryPill
                    key={cat.id} {...cat}
                    active={category === cat.id}
                    onClick={() => handleCategory(cat.id)}
                  />
                ))}
              </div>
            </div>

            {/* Other section */}
            <div>
              <p style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--text-muted)", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 10 }}>
                🏢 Other Professions
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {OTHER_CATEGORIES.map((cat) => (
                  <CategoryPill
                    key={cat.id} {...cat}
                    active={category === cat.id}
                    onClick={() => handleCategory(cat.id)}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* ── City Quick-Filters ───────────────────────────────────── */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 24 }}>
            {CITIES.map((c) => (
              <button
                key={c.id}
                id={`city-btn-${c.id || "all"}`}
                onClick={() => handleCity(c.id)}
                style={{
                  background: city === c.id ? "rgba(59,130,246,0.12)" : "rgba(14,30,53,0.5)",
                  border: city === c.id ? "1px solid rgba(59,130,246,0.4)" : "1px solid rgba(59,130,246,0.1)",
                  borderRadius: 8, padding: "5px 13px", fontSize: "0.78rem",
                  color: city === c.id ? "#60a5fa" : "var(--text-muted)",
                  cursor: "pointer", fontWeight: city === c.id ? 600 : 400,
                  transition: "all 0.2s ease",
                }}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* ── Stats + Tab switcher ─────────────────────────────────── */}
          {hasSearched && !loading && jobs.length > 0 && (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16, marginBottom: 20, animation: "fadeIn 0.4s ease" }}>
              {/* Stats */}
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                {[
                  { label: "Total", val: jobs.length, color: "var(--accent-primary)" },
                  { label: "Tech", val: techCount, color: "#60a5fa" },
                  { label: "Non-Tech", val: nonTechCount, color: "#10b981" },
                  { label: "With Apply Link", val: jobs.filter((j) => j.apply_options?.length).length, color: "#a78bfa" },
                  { label: "Remote", val: jobs.filter((j) => j.detected_extensions?.work_from_home).length, color: "#22d3ee" },
                ].map(({ label, val, color }) => (
                  <div key={label} style={{ textAlign: "center" }}>
                    <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "1.4rem", fontWeight: 800, color, lineHeight: 1 }}>{val}</div>
                    <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: 3 }}>{label}</div>
                  </div>
                ))}
              </div>

              {/* Tab switcher */}
              <div style={{ display: "flex", background: "rgba(14,30,53,0.7)", border: "1px solid rgba(59,130,246,0.12)", borderRadius: 10, padding: 4, gap: 4 }}>
                {([["all", "All Jobs"], ["tech", `💻 Tech (${techCount})`], ["non-tech", `🏢 Other (${nonTechCount})`]] as const).map(([tab, label]) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    style={{
                      padding: "6px 14px", borderRadius: 7, border: "none",
                      background: activeTab === tab ? "rgba(59,130,246,0.2)" : "transparent",
                      color: activeTab === tab ? "#60a5fa" : "var(--text-muted)",
                      fontWeight: activeTab === tab ? 700 : 400,
                      fontSize: "0.8rem", cursor: "pointer", transition: "all 0.2s ease",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── Results ────────────────────────────────────────────────── */}
          {loading ? (
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24, color: "var(--text-secondary)", fontSize: "0.875rem" }}>
                <div className="spinner" />
                <span>Searching live jobs in {city || "Nigeria"}…</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(330px,1fr))", gap: 14 }}>
                {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
              </div>
            </div>
          ) : error ? (
            <div style={{ background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 16, padding: "40px 32px", textAlign: "center" }} className="animate-fade-in">
              <div style={{ fontSize: "2.5rem", marginBottom: 14 }}>⚠️</div>
              <h3 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "1.15rem", fontWeight: 700, marginBottom: 8, color: "#f87171" }}>Failed to load jobs</h3>
              <p style={{ color: "var(--text-secondary)", marginBottom: 22, fontSize: "0.875rem" }}>{error}</p>
              <button className="btn-primary" onClick={() => fetchJobs(query, category, city)}>Try Again</button>
            </div>
          ) : displayedJobs.length === 0 && hasSearched ? (
            <div className="empty-state animate-fade-in">
              <div style={{ fontSize: "3.5rem", marginBottom: 16 }}>🔎</div>
              <h3 style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "1.3rem", fontWeight: 700, marginBottom: 8 }}>No jobs found</h3>
              <p style={{ color: "var(--text-secondary)", marginBottom: 22 }}>Try a different keyword, category, or city</p>
              <button className="btn-primary" onClick={() => { setQuery(""); setCategory("graduate"); setCity(""); fetchJobs("", "graduate", ""); }}>
                Reset Search
              </button>
            </div>
          ) : (
            <>
              {hasSearched && (
                <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginBottom: 18 }}>
                  Showing <strong style={{ color: "var(--text-secondary)" }}>{displayedJobs.length}</strong> jobs
                  {searchLabel && <> in <strong style={{ color: "var(--text-secondary)" }}>{searchLabel}</strong></>}
                  {" "}— sorted by relevance
                </p>
              )}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(330px,1fr))", gap: 14 }}>
                {displayedJobs.map((job, i) => (
                  <JobCard
                    key={job.job_id || `${job.company_name}-${i}`}
                    job={job} index={i}
                    onClick={() => setSelectedJob(job)}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* ── Footer ────────────────────────────────────────────────────── */}
        <footer style={{ marginTop: 70, borderTop: "1px solid rgba(59,130,246,0.08)", padding: "28px 24px", textAlign: "center" }}>
          <p style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>
            🇳🇬 <strong style={{ color: "var(--text-secondary)" }}>NaijaJobs</strong> — Powered by Google Jobs · Helping Nigerian graduates find their first opportunity
          </p>
        </footer>
      </div>

      {/* ── Modal ─────────────────────────────────────────────────────────── */}
      {selectedJob && <JobModal job={selectedJob} onClose={() => setSelectedJob(null)} />}
    </>
  );
}
