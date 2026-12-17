import { useEffect, useState } from "react";
import { loadAppData, type AppData } from "./data";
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
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onHash = () => setRoute(routeFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    let alive = true;
    loadAppData().then(
      (d) => {
        if (alive) setData(d);
      },
      (err: unknown) => {
        if (alive) setError(err instanceof Error ? err.message : "Could not load data");
      },
    );
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className={route === "replay" && data !== null ? "app app-replay" : "app"}>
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

      <main className="site-main">
        {error ? (
          <p className="load-state">{error}</p>
        ) : data === null ? (
          <p className="load-state">Loading the record.</p>
        ) : route === "record" ? (
          <Record positions={data.positions} hearings={data.hearings} cards={data.replay.cards} />
        ) : route === "how-it-works" ? (
          <HowItWorks data={data.replay} />
        ) : (
          <Replay data={data.replay} />
        )}
      </main>

      <footer className="site-footer">
        <span>Transcripts: U.S. Government Publishing Office, govinfo.gov.</span>
      </footer>
    </div>
  );
}
