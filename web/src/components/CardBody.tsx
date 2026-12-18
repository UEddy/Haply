import { useState } from "react";
import type { CardData } from "../types";
import { formatDate, formatMs } from "../format";
import { CopyButton } from "./CopyButton";
import { ExternalIcon } from "./Icons";

export function CardBody({ card }: { card: CardData }) {
  const { prior, current, latestConsistent } = card;
  const [latestOpen, setLatestOpen] = useState(false);
  return (
    <div className="card-body">
      <section className="quote-block quote-prior" aria-label="Earlier sworn statement">
        <div className="quote-meta">
          <span className="meta-date">{formatDate(prior.date)}</span>
          <span className="meta-hearing">{prior.hearingName}</span>
          {prior.committee ? <span className="meta-committee">{prior.committee}</span> : null}
          <span className="folio folio-paper">p. {prior.page}</span>
        </div>
        <p className="quote-text">{prior.text}</p>
        {latestConsistent ? (
          <div className="latest-consistent">
            <button
              type="button"
              className="latest-consistent-line"
              aria-expanded={latestOpen}
              onClick={() => setLatestOpen((open) => !open)}
            >
              Consistent with this record since {formatDate(latestConsistent.date)}, p.{" "}
              {latestConsistent.page}
            </button>
            {latestOpen ? (
              <div className="latest-consistent-quote">
                <p className="quote-text">{latestConsistent.text}</p>
                <a
                  className="pdf-link"
                  href={latestConsistent.govinfoUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span>Govinfo PDF</span>
                  <ExternalIcon />
                </a>
              </div>
            ) : null}
          </div>
        ) : null}
        <a
          className="pdf-link"
          href={prior.govinfoUrl}
          target="_blank"
          rel="noreferrer"
        >
          <span>Govinfo PDF</span>
          <ExternalIcon />
        </a>
      </section>

      <div className="quote-link" aria-hidden={true}>
        <span className="quote-link-rule" />
        <span className="quote-link-tag">This hearing</span>
        <span className="quote-link-rule" />
      </div>

      <section className="quote-block quote-current" aria-label="Current statement">
        <div className="quote-meta">
          <span className="meta-date">{formatDate(current.date)}</span>
          <span className="meta-hearing">{current.hearingName}</span>
          <span className="folio folio-paper">p. {current.page}</span>
        </div>
        <p className="quote-text">{current.text}</p>
      </section>

      <section className="followup" aria-label="Drafted follow-up">
        <div className="followup-head">
          <span className="followup-head-left">
            <span className="followup-label">Drafted follow-up</span>
            {card.followUpSource === "template" ? (
              <span className="followup-source">Template question</span>
            ) : null}
          </span>
          <CopyButton text={card.followUp} />
        </div>
        <p className="followup-text">{card.followUp}</p>
      </section>

      <footer className="card-foot">
        <span className="card-model">{card.model}</span>
        <span className="card-ms">{formatMs(card.msToCard)} to card</span>
      </footer>
    </div>
  );
}
