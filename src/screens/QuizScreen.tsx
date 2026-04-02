import { useCallback, useMemo, useState } from "react";
import type { Quote } from "../types";
import { randomQuote, shuffle } from "../quoteHelpers";
import {
  answersMatchBlank,
  buildQuizMask,
  type QuizDifficulty,
  type QuizMask,
} from "../quizBlank";
import {
  applyQuizFilters,
  type QuizSetupFilters,
} from "../quizFilters";
import { uniqueCategories, uniqueTags } from "../quoteHelpers";
import { firstAlnumChar, secondHintPrefix } from "../quizHint";

type RoundCount = 5 | 10 | 20 | "all";

interface SessionStats {
  gotIt: number;
  struggled: number;
  closed: number;
  streak: number;
  maxStreak: number;
  struggledIds: string[];
}

interface Props {
  quotes: Quote[];
  categoryOptions: string[];
  onQuizStruggled: (id: string) => void;
}

function pickQuoteRandom(
  pool: Quote[],
  excludeId: string | null,
): Quote | null {
  if (pool.length === 0) return null;
  if (pool.length === 1) return pool[0] ?? null;
  let q: Quote | null = null;
  let guard = 0;
  while (guard < 50) {
    q = randomQuote(pool);
    if (q && q.id !== excludeId) return q;
    guard++;
  }
  return pool[0] ?? null;
}

const defaultQuizFilters = (): QuizSetupFilters => ({
  favoritesOnly: false,
  category: "",
  author: "",
  tag: "",
  dateFrom: "",
  dateTo: "",
});

export function QuizScreen({
  quotes,
  categoryOptions,
  onQuizStruggled,
}: Props) {
  const [filters, setFilters] = useState<QuizSetupFilters>(defaultQuizFilters);
  const [difficulty, setDifficulty] = useState<QuizDifficulty>("medium");
  const [roundCount, setRoundCount] = useState<RoundCount>(5);
  const [phase, setPhase] = useState<"setup" | "play" | "summary">("setup");
  const [roundIndex, setRoundIndex] = useState(0);
  const [totalRounds, setTotalRounds] = useState(0);
  const [deck, setDeck] = useState<Quote[]>([]);
  const [filteredPool, setFilteredPool] = useState<Quote[]>([]);
  const [sequential, setSequential] = useState(false);
  const [current, setCurrent] = useState<Quote | null>(null);
  const [mask, setMask] = useState<QuizMask | null>(null);
  const [inputs, setInputs] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(false);
  /** 0 = none, 1 = first letter, 2 = longer prefix */
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [stats, setStats] = useState<SessionStats>({
    gotIt: 0,
    struggled: 0,
    closed: 0,
    streak: 0,
    maxStreak: 0,
    struggledIds: [],
  });

  const mergedCategories = useMemo(() => {
    const set = new Set<string>([...categoryOptions, ...uniqueCategories(quotes)]);
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [categoryOptions, quotes]);

  const tagOptions = useMemo(() => uniqueTags(quotes), [quotes]);

  const filteredPreview = useMemo(
    () => applyQuizFilters(quotes, filters),
    [quotes, filters],
  );

  const loadRound = useCallback(
    (
      idx: number,
      pool: Quote[],
      seq: boolean,
      deckOrder: Quote[],
      excludeId: string | null,
    ) => {
      let q: Quote | null = null;
      if (seq && deckOrder.length > 0) {
        q = deckOrder[idx] ?? null;
      } else {
        q = pickQuoteRandom(pool, excludeId);
      }
      if (!q) {
        setCurrent(null);
        setMask(null);
        return;
      }
      setCurrent(q);
      const m = buildQuizMask(q.text, difficulty, `${q.id}-${idx}-${Date.now()}`);
      if (!m) {
        setMask(null);
        return;
      }
      setMask(m);
      setInputs(m.blanks.map(() => ""));
      setRevealed(false);
      setHintLevel(0);
    },
    [difficulty],
  );

  const startSession = useCallback(() => {
    const pool = applyQuizFilters(quotes, filters);
    if (pool.length === 0) return;

    const allMode = roundCount === "all";
    const requested =
      roundCount === "all" ? pool.length : roundCount;
    const total = Math.min(requested, pool.length);
    if (total <= 0) return;

    const seq = allMode;
    let order: Quote[] = [];
    if (seq) {
      order = shuffle(pool);
    }

    setFilteredPool(pool);
    setDeck(order);
    setSequential(seq);
    setTotalRounds(total);
    setStats({
      gotIt: 0,
      struggled: 0,
      closed: 0,
      streak: 0,
      maxStreak: 0,
      struggledIds: [],
    });
    setRoundIndex(0);
    setPhase("play");
    loadRound(0, pool, seq, order, null);
  }, [quotes, filters, roundCount, loadRound]);

  const advance = useCallback(
    (kind: "got" | "struggled" | "close") => {
      if (!current) return;

      setStats((s) => {
        let gotIt = s.gotIt;
        let struggled = s.struggled;
        let closed = s.closed;
        let streak = s.streak;
        let maxStreak = s.maxStreak;
        let struggledIds = s.struggledIds;

        if (kind === "got") {
          gotIt += 1;
          streak += 1;
          maxStreak = Math.max(maxStreak, streak);
        } else if (kind === "struggled") {
          struggled += 1;
          streak = 0;
          if (!struggledIds.includes(current.id)) {
            struggledIds = [...struggledIds, current.id];
          }
        } else {
          closed += 1;
        }

        return {
          gotIt,
          struggled,
          closed,
          streak,
          maxStreak,
          struggledIds,
        };
      });

      if (kind === "struggled") {
        onQuizStruggled(current.id);
      }

      const nextIdx = roundIndex + 1;
      if (nextIdx >= totalRounds) {
        setPhase("summary");
        return;
      }

      setRoundIndex(nextIdx);
      loadRound(
        nextIdx,
        filteredPool,
        sequential,
        deck,
        sequential ? null : current.id,
      );
    },
    [
      current,
      roundIndex,
      totalRounds,
      filteredPool,
      sequential,
      deck,
      loadRound,
      onQuizStruggled,
    ],
  );

  function applyHintLevel1() {
    if (!mask) return;
    setHintLevel(1);
    setInputs(mask.blanks.map((b) => firstAlnumChar(b.word)));
  }

  function applyHintLevel2() {
    if (!mask) return;
    setHintLevel(2);
    setInputs(mask.blanks.map((b) => secondHintPrefix(b.word)));
  }

  function checkAnswers(): boolean {
    if (!mask) return false;
    return mask.blanks.every((b, i) =>
      answersMatchBlank(inputs[i] ?? "", b.word),
    );
  }

  if (quotes.length === 0) {
    return (
      <div className="screen">
        <h1 className="screen-title">Quiz me</h1>
        <div className="empty">Add quotes to practice.</div>
      </div>
    );
  }

  if (phase === "setup") {
    return (
      <div className="screen quiz-setup">
        <h1 className="screen-title">Quiz me</h1>
        <div className="card quiz-setup-card">
          <h2 className="card-title">Difficulty</h2>
          <label className="field">
            <select
              className="input"
              value={difficulty}
              onChange={(e) =>
                setDifficulty(e.target.value as QuizDifficulty)
              }
            >
              <option value="easy">
                Easy — 1–2 meaningful words blanked
              </option>
              <option value="medium">
                Medium — 3–4 meaningful words blanked
              </option>
              <option value="hard">
                Hard — entire second half blanked
              </option>
            </select>
          </label>

          <h2 className="card-title">Filter quotes (optional)</h2>
          <label className="check-row">
            <input
              type="checkbox"
              checked={filters.favoritesOnly}
              onChange={(e) =>
                setFilters({ ...filters, favoritesOnly: e.target.checked })
              }
            />
            <span>Favorites only</span>
          </label>
          <label className="field">
            <span className="field-label">Category</span>
            <select
              className="input"
              value={filters.category}
              onChange={(e) =>
                setFilters({ ...filters, category: e.target.value })
              }
            >
              <option value="">Any</option>
              {mergedCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Author</span>
            <input
              className="input"
              value={filters.author}
              onChange={(e) =>
                setFilters({ ...filters, author: e.target.value })
              }
              placeholder="Contains…"
            />
          </label>
          <label className="field">
            <span className="field-label">Tag</span>
            <input
              className="input"
              value={filters.tag}
              onChange={(e) =>
                setFilters({ ...filters, tag: e.target.value })
              }
              placeholder="Matches any tag"
              list="quiz-tag-datalist"
            />
            <datalist id="quiz-tag-datalist">
              {tagOptions.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </label>
          <div className="field-row">
            <label className="field flex-grow">
              <span className="field-label">Date added from</span>
              <input
                type="date"
                className="input"
                value={filters.dateFrom}
                onChange={(e) =>
                  setFilters({ ...filters, dateFrom: e.target.value })
                }
              />
            </label>
            <label className="field flex-grow">
              <span className="field-label">To</span>
              <input
                type="date"
                className="input"
                value={filters.dateTo}
                onChange={(e) =>
                  setFilters({ ...filters, dateTo: e.target.value })
                }
              />
            </label>
          </div>

          <h2 className="card-title">Rounds</h2>
          <label className="field">
            <select
              className="input"
              value={roundCount === "all" ? "all" : String(roundCount)}
              onChange={(e) => {
                const v = e.target.value;
                setRoundCount(v === "all" ? "all" : (Number(v) as 5 | 10 | 20));
              }}
            >
              <option value="5">5</option>
              <option value="10">10</option>
              <option value="20">20</option>
              <option value="all">All (each matching quote once)</option>
            </select>
          </label>

          <p className="muted quiz-pool-hint">
            Matching quotes: {filteredPreview.length}
          </p>

          <button
            type="button"
            className="btn btn-primary"
            onClick={startSession}
            disabled={filteredPreview.length === 0}
          >
            Start quiz
          </button>
        </div>
      </div>
    );
  }

  if (phase === "summary") {
    return (
      <div className="screen screen-narrow">
        <h1 className="screen-title">Session summary</h1>
        <div className="card">
          <ul className="summary-list">
            <li>
              <strong>Score (Got it):</strong> {stats.gotIt} / {totalRounds}
            </li>
            <li>
              <strong>Struggled:</strong> {stats.struggled}
            </li>
            <li>
              <strong>Closed (neutral):</strong> {stats.closed}
            </li>
            <li>
              <strong>Best streak:</strong> {stats.maxStreak}
            </li>
            <li>
              <strong>Quotes to revisit:</strong>{" "}
              {stats.struggledIds.length > 0
                ? stats.struggledIds.length
                : "None"}
            </li>
          </ul>
          <p className="muted">
            Struggled quotes were added to your Review Queue.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setPhase("setup");
              setRoundIndex(0);
              setCurrent(null);
              setMask(null);
              setDeck([]);
            }}
          >
            New session
          </button>
        </div>
      </div>
    );
  }

  if (!current || !mask) {
    return (
      <div className="screen">
        <h1 className="screen-title">Quiz me</h1>
        <div className="empty">
          Could not build a puzzle. Try another difficulty or filter.
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setPhase("setup")}
        >
          Back to setup
        </button>
      </div>
    );
  }

  return (
    <div className="screen">
      <h1 className="screen-title">Quiz me</h1>
      <p className="quiz-round-label">
        Round {roundIndex + 1} of {totalRounds}
      </p>
      <div className="card quiz-card">
        <div className="quiz-prompt" aria-live="polite">
          {mask.segments.map((seg, i) => {
            if (seg.type === "text") {
              return <span key={i}>{seg.value}</span>;
            }
            const idx = seg.index;
            const word = mask.blanks[idx]?.word ?? "";
            const tw = word.trim();
            const firstLetter = firstAlnumChar(word);
            const prefix2 = secondHintPrefix(word);
            const prefixIsFull = prefix2.length >= tw.length;
            return (
              <span key={i} className="quiz-blank-block">
                <input
                  className="input quiz-blank-input"
                  type="text"
                  value={inputs[idx] ?? ""}
                  onChange={(e) => {
                    const next = [...inputs];
                    next[idx] = e.target.value;
                    setInputs(next);
                  }}
                  disabled={revealed}
                  autoComplete="off"
                  placeholder={"_".repeat(
                    Math.min(12, Math.max(4, word.length)),
                  )}
                  aria-label={`Blank ${idx + 1}`}
                />
                {!revealed && hintLevel === 1 && firstLetter ? (
                  <span className="quiz-hint-letter">
                    Starts with &quot;{firstLetter}&quot;
                  </span>
                ) : null}
                {!revealed && hintLevel >= 2 ? (
                  <span className="quiz-hint-letter quiz-hint-strong">
                    {prefixIsFull
                      ? `Shown: ${prefix2}`
                      : `Prefix: ${prefix2}…`}
                  </span>
                ) : null}
              </span>
            );
          })}
        </div>
        {!revealed ? (
          <div className="quiz-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={applyHintLevel1}
              disabled={hintLevel >= 1}
            >
              {hintLevel >= 1 ? "1st hint used" : "Hint (first letter)"}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={applyHintLevel2}
              disabled={hintLevel < 1 || hintLevel >= 2}
            >
              {hintLevel >= 2 ? "2nd hint used" : "More hint (prefix)"}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setRevealed(true)}
            >
              Reveal answer
            </button>
          </div>
        ) : (
          <>
            <div className="quiz-answer">
              <span className="field-label">Full quote</span>
              <p className="quiz-full-text">{mask.originalText}</p>
            </div>
            <p className="muted">
              Self-check: your blanks{" "}
              {checkAnswers() ? "match ✓" : "may differ — compare above."}
            </p>
            <div className="quiz-actions quiz-actions-result">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => advance("got")}
              >
                Got it
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => advance("close")}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => advance("struggled")}
              >
                Struggled
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
