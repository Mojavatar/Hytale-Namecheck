import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import MouseTrail from "./MouseTrail";

type Status =
  | "available"
  | "taken"
  | "reserved"
  | "invalid"
  | "error"
  | "rate_limited"
  | "unconfigured";

type Tab = "check" | "results" | "profile" | "about" | "api";

interface NameResult {
  name: string;
  status: Status;
  valid: boolean;
  message?: string;
  tier: string;
  points: number;
  checkedAt: string;
}

interface CheckPayload {
  mode: "live" | "demo";
  source: string;
  results: NameResult[];
  checkedAt: string;
}

interface StatusPayload {
  mode: "live" | "demo";
  source: string;
  storage: string;
}

const MAX_NAMES = 25;
const BACKGROUND_VIDEO =
  "https://r2-bios.e-z.host/ee5b6a7b-3d99-48c7-9bf1-32714aeee80f/f7ahn0zznf.mp4";

const ProfilePanel = lazy(() => import("./ProfilePanel"));

const TABS: { id: Tab; label: string }[] = [
  { id: "check", label: "Check" },
  { id: "results", label: "Results" },
  { id: "profile", label: "Profile" },
  { id: "about", label: "About" },
  { id: "api", label: "API" },
];

const STATUS_LABEL: Record<Status, string> = {
  available: "Available",
  taken: "Taken",
  reserved: "Reserved",
  invalid: "Invalid name",
  error: "Unavailable",
  rate_limited: "Rate limited",
  unconfigured: "Not connected",
};

const STATUS_MARK: Record<Status, string> = {
  available: "○",
  taken: "×",
  reserved: "△",
  invalid: "!",
  error: "?",
  rate_limited: "…",
  unconfigured: "–",
};

const STATUS_DETAIL: Record<Status, string> = {
  available: "This name is still free",
  taken: "This name is already in use",
  reserved: "This name may be reserved",
  invalid: "Check Hytale's username rules",
  error: "Could not check this name right now",
  rate_limited: "Wait a moment, then try again",
  unconfigured: "No Hytale session is configured",
};

function parseNames(raw: string) {
  return [...new Set(raw.split(/[\n,、;]+/).map((name) => name.trim()).filter(Boolean))].slice(
    0,
    MAX_NAMES,
  );
}

export default function App() {
  const [rawInput, setRawInput] = useState("");
  const [results, setResults] = useState<NameResult[]>([]);
  const [mode, setMode] = useState<"live" | "demo">("live");
  const [source, setSource] = useState("hytaletracker");
  const [activeTab, setActiveTab] = useState<Tab>("check");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [welcome, setWelcome] = useState(true);
  const [profileUsername, setProfileUsername] = useState("Melonfr");
  const [now, setNow] = useState(() => new Date());
  const skipNextDebounce = useRef(false);

  const names = parseNames(rawInput);

  const runCheck = useCallback(async (nextNames: string[], silent = false) => {
    if (!nextNames.length) {
      setResults([]);
      return;
    }

    if (!silent) setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ names: nextNames }),
      });
      const data = (await response.json()) as CheckPayload & { error?: string };
      if (!response.ok) throw new Error(data.error || "check_failed");

      setResults(data.results);
      setMode(data.mode);
      setSource(data.source);
      setCheckedAt(data.checkedAt);
      if (!silent) setActiveTab("results");

      const params = new URLSearchParams(window.location.search);
      params.set("names", nextNames.join(","));
      window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? `Error: ${err.message}` : "Something went wrong");
      }
    } finally {
      if (!silent) setBusy(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shared = params.get("names");
    if (shared) {
      const sharedNames = shared.split(",").filter(Boolean).slice(0, MAX_NAMES);
      skipNextDebounce.current = true;
      setRawInput(sharedNames.join("\n"));
      void runCheck(sharedNames, true).then(() => setActiveTab("results"));
    }

    void fetch("/api/status")
      .then((response) => response.json())
      .then((data: StatusPayload) => {
        setMode(data.mode);
        setSource(data.source);
      })
      .catch(() => undefined);
  }, [runCheck]);

  useEffect(() => {
    if (skipNextDebounce.current) {
      skipNextDebounce.current = false;
      return;
    }
    if (names.length !== 1 || busy) return;

    const timer = window.setTimeout(() => void runCheck(names, true), 700);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawInput, busy, runCheck]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setWelcome(false), 3600);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const originalTitle = document.title;
    const awayTitle = "hey come back";

    const handleAway = () => {
      document.title = awayTitle;
    };
    const handleBack = () => {
      document.title = originalTitle;
    };
    const handleVisibility = () => {
      if (document.hidden) handleAway();
      else handleBack();
    };

    window.addEventListener("blur", handleAway);
    window.addEventListener("focus", handleBack);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("blur", handleAway);
      window.removeEventListener("focus", handleBack);
      document.removeEventListener("visibilitychange", handleVisibility);
      document.title = originalTitle;
    };
  }, []);

  const clock = new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);

  const modeLabel =
    mode === "live"
      ? source === "session"
        ? "LIVE / OFFICIAL"
        : "LIVE / PUBLIC"
      : "DEMO / LOCAL";

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Could not copy the link");
    }
  }

  function openProfile(name: string) {
    setProfileUsername(name);
    setActiveTab("profile");
  }

  return (
    <>
      <div className="background-video" aria-hidden="true">
        <video autoPlay muted loop playsInline preload="auto">
          <source src={BACKGROUND_VIDEO} type="video/mp4" />
        </video>
      </div>

      <MouseTrail />

      <div className="app-shell">
        {welcome && (
          <div className="welcome" onClick={() => setWelcome(false)} role="presentation">
            <div className="welcome__content">
              <h1 className="welcome__typing" lang="ja">名前を確認します。</h1>
              <p className="welcome__translation">Checking Hytale names.</p>
              <p className="welcome__sub">Hytale username availability / 名前確認</p>
            </div>
            <span className="welcome__skip">click to skip</span>
          </div>
        )}

        <header className="site-header">
          <time className="clock" dateTime={now.toISOString()}>
            <span>{clock}</span>
            <small>LOCAL TIME</small>
          </time>

          <nav className="site-nav" role="tablist" aria-label="Main tabs">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls={`panel-${tab.id}`}
                className={activeTab === tab.id ? "active" : undefined}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <span className="header-spacer" aria-hidden="true" />
        </header>

        <main>
          <section className="hero">
            <p className="eyebrow">NAME CHECK / AVAILABILITY</p>
            <h1>
              HYTALE<span>NAMES</span>
            </h1>
            <p className="hero__lede">
              Check whether a 3–16 character name is free.
              <br />
              No visitor login, no database, no waiting.
            </p>
            <div className="mode-row">
              <span className={`mode-badge ${mode}`}>
                <i aria-hidden="true" /> {modeLabel}
              </span>
            </div>
          </section>

          {activeTab === "check" && (
            <section
              id="panel-check"
              className="panel search-panel tab-panel"
              role="tabpanel"
              aria-labelledby="tab-check"
            >
              <span className="panel__vertical" aria-hidden="true">
                SEARCH
              </span>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void runCheck(names);
                }}
              >
                <label htmlFor="names">
                  Enter names <span>one per line or comma-separated</span>
                </label>
                <textarea
                  id="names"
                  value={rawInput}
                  onChange={(event) => setRawInput(event.target.value)}
                  placeholder="Melonfr, Notch, my_name"
                  rows={2}
                  spellCheck={false}
                  autoComplete="off"
                />
                <div className="form-actions">
                  <span className="counter">
                    {names.length}/{MAX_NAMES}
                  </span>
                  <button type="button" className="ghost-button" onClick={() => void copyLink()} disabled={!results.length}>
                    {copied ? "Copied ✓" : "Copy link"}
                  </button>
                  <button type="submit" className="primary-button" disabled={busy || !names.length}>
                    {busy ? "Checking…" : "Check names →"}
                  </button>
                </div>
              </form>

              {error && <p className="notice notice--error">{error}</p>}
              {mode === "demo" && (
                <p className="notice">
                  DEMO MODE — set <code>HYTALE_SESSION_COOKIE</code> in Vercel to query the official
                  Hytale availability endpoint. Demo results are deterministic and are not live.
                </p>
              )}
              {checkedAt && <p className="checked-at">last check / {new Date(checkedAt).toLocaleTimeString("en-GB")}</p>}
            </section>
          )}

          {activeTab === "results" && (
            <section
              id="panel-results"
              className="results-section tab-panel"
              role="tabpanel"
              aria-labelledby="tab-results"
            >
              <div className="section-heading">
                <span>STATUS</span>
                <h2>RESULTS</h2>
                <span>{String(results.length).padStart(2, "0")}</span>
              </div>
              {results.length === 0 ? (
                <div className="empty-state">
                  <span aria-hidden="true">○</span>
                  <h3>No results yet</h3>
                  <p>Enter a name on the Check tab to see availability here.</p>
                  <button type="button" className="ghost-button" onClick={() => setActiveTab("check")}>
                    Go to Check →
                  </button>
                </div>
              ) : (
                <div className="results-grid">
                  {results.map((result, index) => (
                    <article
                      key={`${result.name}-${index}`}
                      className={`result-card ${result.status}`}
                      role={result.valid ? "button" : undefined}
                      tabIndex={result.valid ? 0 : undefined}
                      aria-label={result.valid ? `View ${result.name}'s profile` : undefined}
                      onClick={result.valid ? () => openProfile(result.name) : undefined}
                      onKeyDown={
                        result.valid
                          ? (event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                openProfile(result.name);
                              }
                            }
                          : undefined
                      }
                    >
                      <span className="result-card__index">{String(index + 1).padStart(2, "0")}</span>
                      <div className="result-card__mark" aria-hidden="true">
                        {STATUS_MARK[result.status]}
                      </div>
                      <div className="result-card__body">
                        <h3>{result.name}</h3>
                        <p className="result-card__status">
                          {STATUS_LABEL[result.status]} — {STATUS_DETAIL[result.status]}
                        </p>
                        <div className="result-card__meta">
                          <span>{result.tier}</span>
                          <span>{result.points} PT</span>
                          <span>{result.name.length} chars</span>
                        </div>
                        {result.message && <p className="result-card__note">{result.message}</p>}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === "profile" && (
            <Suspense
              fallback={
                <section
                  id="panel-profile"
                  className="panel info-panel tab-panel"
                  role="tabpanel"
                  aria-labelledby="tab-profile"
                >
                  <span className="panel__vertical" aria-hidden="true">
                    PROFILE
                  </span>
                  <h2>Profile viewer</h2>
                  <p className="muted">Loading 3D viewer…</p>
                </section>
              }
            >
              <ProfilePanel username={profileUsername} />
            </Suspense>
          )}

          {activeTab === "about" && (
            <section
              id="panel-about"
              className="panel info-panel tab-panel"
              role="tabpanel"
              aria-labelledby="tab-about"
            >
              <span className="panel__vertical" aria-hidden="true">
                INFO
              </span>
              <h2>Username rules</h2>
              <ul>
                <li>3–16 characters</li>
                <li>Letters, numbers and underscores only</li>
                <li>No leading or trailing underscore</li>
              </ul>
              <p>
                Hytale identifies players by UUID and username. This site checks account-level username
                reservations, not the in-world Player component.
              </p>
            </section>
          )}

          {activeTab === "api" && (
            <section
              id="panel-api"
              className="panel info-panel tab-panel"
              role="tabpanel"
              aria-labelledby="tab-api"
            >
              <span className="panel__vertical" aria-hidden="true">
                API
              </span>
              <h2>Stateless API</h2>
              <p>
                <code>POST /api/check</code> — <code>{'{ "names": ["Melonfr"] }'}</code>
              </p>
              <p>
                <code>GET /api/status</code> — {mode} / source: {source} / storage: none
              </p>
              <p className="muted">
                Share links encode the names in the URL. Results are recomputed on every visit, so no
                database or history table is needed.
              </p>
              <p className="notice">
                Want your own API backend? Hytale now requires session logins. Set{" "}
                <code>HYTALE_SESSION_COOKIE</code> from <code>accounts.hytale.com</code> and this
                server will use Hytale&apos;s official availability endpoint instead. Visitors still
                never sign in.
              </p>
            </section>
          )}
        </main>

        <footer>
          <p>Not affiliated with Hypixel Studios or Hytale. Unofficial tool.</p>
          <p>
            <span aria-hidden="true">◦</span> monochrome / minimal / stateless
          </p>
        </footer>
      </div>
    </>
  );
}
