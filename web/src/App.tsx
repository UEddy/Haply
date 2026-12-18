import { useEffect, useState } from "react";
import { loadAppData, loadReplayFile, type AppData } from "./data";
import { HearingSwitcher, defaultReplayId } from "./components/HearingSwitcher";
import { Replay } from "./screens/Replay";
import { Record } from "./screens/Record";
import { HowItWorks } from "./screens/HowItWorks";

type Route = "replay" | "record" | "how-it-works";

function routeFromHash(): Route {
  const h = window.location.hash.replace(/^#\/?/, "");
  if (h === "record") return "record";
  if (h === "how-it-works") return "how-it-works";
  return "replay";
}

const NAV: { route: Route; label: string; href: string }[] = [
  { route: "replay", label: "Replay", href: "#/replay" },
  { route: "record", label: "Record", href: "#/record" },
  { route: "how-it-works", label: "How it works", href: "#/how-it-works" },
];

export function App() {
  const [route, setRoute] = useState<Route>(routeFromHash);
  const [data, setData] = useState<AppData | null>(null);
  const [selectedId, setSelectedId] = useState<string>("");
  const [loadingReplay, setLoadingReplay] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [switchError, setSwitchError] = useState<string | null>(null);

  useEffect(() => {
    const onHash = () => setRoute(routeFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    let alive = true;
    loadAppData().then(
      (d) => {
        if (!alive) return;
        setData(d);
        setSelectedId(defaultReplayId(d.replayIndex));
      },
      (err: unknown) => {
        if (alive) setError(err instanceof Error ? err.message : "Could not load data");
      },
    );
    return () => {
      alive = false;
    };
  }, []);

  const selectHearing = (id: string) => {
    if (!data) return;
    setSwitchError(null);
    if (data.replays[id]) {
      setSelectedId(id);
      return;
    }
    const entry = data.replayIndex.find((e) => e.id === id);
    if (!entry) return;
    setLoadingReplay(true);
    loadReplayFile(entry.file).then(
      (replay) => {
        setData((prev) =>
          prev ? { ...prev, replays: { ...prev.replays, [id]: replay } } : prev,
        );
        setSelectedId(id);
        setLoadingReplay(false);
      },
      (err: unknown) => {
        setSwitchError(err instanceof Error ? err.message : "Could not load the hearing");
        setLoadingReplay(false);
      },
    );
  };

  const selectedReplay =
    data !== null && selectedId ? data.replays[selectedId] ?? null : null;

  return (
    <div
      className={
        route === "replay" && data !== null && selectedReplay !== null
          ? "app app-replay"
          : "app"
      }
    >
      <header className="site-header">
        <div className="brand">
          <a className="wordmark" href="#/replay">
            Haply
          </a>
          <span className="tagline">Their own sworn words, while they testify.</span>
        </div>
        <nav className="site-nav" aria-label="Screens">
          {NAV.map((item) => (
            <a
              key={item.route}
              href={item.href}
              className={route === item.route ? "nav-link is-active" : "nav-link"}
              aria-current={route === item.route ? "page" : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </header>

      {data !== null ? (
        <div className="hearing-bar">
          <span className="hearing-bar-label mono">Hearing</span>
          <HearingSwitcher
            entries={data.replayIndex}
            selectedId={selectedId}
            onSelect={selectHearing}
          />
          {loadingReplay ? (
            <span className="hearing-bar-status mono">Loading the hearing.</span>
          ) : null}
          {switchError ? <span className="hearing-bar-status mono">{switchError}</span> : null}
        </div>
      ) : null}

      <main className="site-main">
        {error ? (
          <p className="load-state">{error}</p>
        ) : data === null ? (
          <p className="load-state">Loading the record.</p>
        ) : selectedReplay === null ? (
          <p className="load-state">
            {loadingReplay ? "Loading the hearing." : "Could not load the hearing."}
          </p>
        ) : route === "record" ? (
          <Record
            positions={data.positions}
            hearings={data.hearings}
            cards={selectedReplay.cards}
          />
        ) : route === "how-it-works" ? (
          <HowItWorks data={selectedReplay} />
        ) : (
          <Replay key={selectedId} data={selectedReplay} />
        )}
      </main>

      <footer className="site-footer">
        <span>Transcripts: U.S. Government Publishing Office, govinfo.gov.</span>
      </footer>
    </div>
  );
}
