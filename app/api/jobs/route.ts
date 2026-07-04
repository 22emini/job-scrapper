import { NextRequest, NextResponse } from "next/server";
import { getJson } from "serpapi";

const SERPAPI_KEY =process.env.API_KEY;

// ── Job type returned by SerpAPI ──────────────────────────────────────────
type SerpJob = {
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
};

// ── Category → smart query builder ───────────────────────────────────────
const CATEGORY_QUERIES: Record<string, string[]> = {
  // --- Tech ---
  software: [
    "software developer entry level",
    "junior software engineer",
    "frontend developer entry level",
    "backend developer entry level",
  ],
  data: [
    "data analyst entry level",
    "data science graduate trainee",
    "business intelligence analyst entry level",
  ],
  product: [
    "product manager entry level",
    "product associate graduate",
    "product analyst",
  ],
  devops: [
    "devops engineer junior",
    "cloud engineer entry level",
    "system administrator entry level",
  ],
  cybersecurity: [
    "cybersecurity analyst entry level",
    "information security officer junior",
  ],
  design: [
    "UI UX designer entry level",
    "graphic designer entry level",
    "product designer junior",
  ],
  // --- Non-Tech ---
  finance: [
    "graduate trainee finance",
    "account officer entry level",
    "financial analyst entry level",
    "banking graduate trainee",
  ],
  marketing: [
    "digital marketing executive entry level",
    "marketing officer entry level",
    "social media manager entry level",
  ],
  sales: [
    "sales executive entry level",
    "field sales representative entry level",
    "business development officer entry level",
  ],
  engineering: [
    "civil engineer entry level",
    "mechanical engineer graduate trainee",
    "electrical engineer entry level",
  ],
  healthcare: [
    "pharmacist entry level",
    "nurse entry level",
    "medical officer entry level",
    "laboratory scientist entry level",
  ],
  "customer service": [
    "customer service representative entry level",
    "call centre agent",
    "customer support officer",
  ],
  logistics: [
    "supply chain analyst entry level",
    "logistics coordinator entry level",
    "procurement officer entry level",
  ],
  hr: [
    "human resources officer entry level",
    "HR assistant entry level",
    "recruitment officer",
  ],
  law: [
    "legal officer entry level",
    "compliance officer entry level",
    "paralegal entry level",
  ],
  media: [
    "journalist entry level Nigeria",
    "content writer entry level",
    "broadcast producer trainee",
  ],
  nysc: ["NYSC primary assignment", "corps member placement Nigeria"],
  graduate: [
    "graduate trainee Nigeria",
    "management trainee Nigeria",
    "graduate scheme Nigeria",
  ],
};

// ── Nigerian cities for location rotation ─────────────────────────────────
const NIGERIA_LOCATIONS = [
  "Lagos, Nigeria",
  "Abuja, Nigeria",
  "Port Harcourt, Nigeria",
  "Ibadan, Nigeria",
  "Kano, Nigeria",
];

// ── Single SerpAPI call (Promise-wrapped) ─────────────────────────────────
function fetchSerpJobs(
  q: string,
  location: string
): Promise<SerpJob[]> {
  return new Promise((resolve) => {
    getJson(
      {
        engine: "google_jobs",
        q,
        location,
        google_domain: "google.com.ng",
        hl: "en",
        gl: "ng",
        api_key: SERPAPI_KEY,
      },
      (json: Record<string, unknown>) => {
        if (json && json["error"]) {
          // Don't reject — return empty so other queries still succeed
          console.warn(`SerpAPI error for "${q}":`, json["error"]);
          resolve([]);
        } else {
          resolve((json["jobs_results"] as SerpJob[]) || []);
        }
      }
    );
  });
}

// ── Deduplicate by job_id or title+company ────────────────────────────────
function deduplicateJobs(jobs: SerpJob[]): SerpJob[] {
  const seen = new Set<string>();
  return jobs.filter((job) => {
    const key = job.job_id || `${job.title}|${job.company_name}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ── Score jobs by relevance (entry-level signals) ─────────────────────────
const ENTRY_SIGNALS = [
  "entry level", "entry-level", "junior", "graduate trainee",
  "management trainee", "intern", "nysc", "corps member", "0-2 years",
  "0 - 2 years", "fresh graduate", "no experience", "trainee",
  "associate", "assistant",
];

const SENIORITY_PENALTY = [
  "senior", "lead", "manager", "director", "head of", "principal",
  "architect", "vp", "chief", "5 years", "7 years", "10 years",
];

function scoreJob(job: SerpJob): number {
  const text = `${job.title} ${job.description}`.toLowerCase();
  let score = 50;
  ENTRY_SIGNALS.forEach((sig) => { if (text.includes(sig)) score += 15; });
  SENIORITY_PENALTY.forEach((sig) => { if (text.includes(sig)) score -= 20; });
  if (job.apply_options && job.apply_options.length > 0) score += 10;
  if (job.detected_extensions?.posted_at) score += 5;
  return score;
}

// ── Route handler ─────────────────────────────────────────────────────────
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawQuery = searchParams.get("q")?.trim() || "";
  const category = searchParams.get("category")?.trim() || "";
  const city = searchParams.get("city")?.trim() || "";

  // Resolve location
  const location = city
    ? `${city}, Nigeria`
    : NIGERIA_LOCATIONS[0]; // Default: Lagos

  // Build search queries list
  let queries: string[] = [];

  if (category && CATEGORY_QUERIES[category]) {
    // Category-driven: use smart pre-built queries
    queries = CATEGORY_QUERIES[category].slice(0, 3); // max 3 concurrent calls
  } else if (rawQuery) {
    // Free-text: build smart variants
    const base = rawQuery.toLowerCase();
    const hasLevel = ENTRY_SIGNALS.some((s) => base.includes(s));
    queries = hasLevel
      ? [`${rawQuery} Nigeria`]
      : [
          `${rawQuery} entry level Nigeria`,
          `${rawQuery} graduate trainee Nigeria`,
          `junior ${rawQuery} Nigeria`,
        ];
  } else {
    // Default: broad entry-level sweep
    queries = [
      "entry level jobs Nigeria 2024 2025",
      "graduate trainee Nigeria",
      "junior software developer Nigeria",
    ];
  }

  try {
    // Fire all queries in parallel
    const results = await Promise.all(
      queries.map((q) => fetchSerpJobs(q, location))
    );

    const allJobs = results.flat();
    const uniqueJobs = deduplicateJobs(allJobs);

    // Score and sort — highest relevance first
    const sortedJobs = uniqueJobs
      .map((job) => ({ job, score: scoreJob(job) }))
      .sort((a, b) => b.score - a.score)
      .map(({ job }) => job);

    return NextResponse.json({
      success: true,
      query: queries.join(" | "),
      location,
      count: sortedJobs.length,
      jobs: sortedJobs,
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: errMsg, jobs: [] },
      { status: 500 }
    );
  }
}
