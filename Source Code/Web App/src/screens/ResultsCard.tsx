import { METRIC_INFO, METRIC_LABEL, type FoodRecord, type Metric, type ScanResult, type Verdict } from "@braceai/core";
import { useEffect, useMemo, useRef, useState } from "react";
import { getRepository } from "../app/db.js";
import { chooseRecord } from "../app/scan.js";
import { localDay, saveScan } from "../app/storage.js";
import { getState, navigate, setState, showToast, useAppState, type ScanSession } from "../app/store.js";
import { haptic, playTapFeedback } from "../motion/feedback.js";
import { IconBack, IconChevron, IconCitrus, IconDiamond, IconDroplet, IconHeart, IconMinus, IconMore, IconPen, IconPlus, IconShield, IconSparkle } from "../ui/Icons.jsx";
import { useCountUp } from "../ui/hooks.js";
import { displayName } from "../ui/text.js";
import { placeLabels } from "./labels.js";
import { shareResultCard } from "./share.js";
import { MenuSheet, Sheet } from "./Sheets.jsx";

const VERDICT_CLASS: Record<Verdict, string> = { Safe: "c-safe", Caution: "c-caution", Avoid: "c-avoid" };
const VERDICT_BG: Record<Verdict, string> = { Safe: "bg-safe", Caution: "bg-caution", Avoid: "bg-avoid" };
const CATEGORY_CHIP: Record<ScanResult["dish"]["category"], string> = { meal: "Meal", snack: "Snack", drink: "Drink", dessert: "Dessert" };

/**
 * Prompt §5 — the photo stays the hero (it is the frozen frame behind this component), labels
 * float over it, and the white sheet rises from the bottom with the four tiles, the braces score,
 * the breakdown and Fix Results / Log It.
 */
export function ResultsCard({ session, onRetake }: { session: ScanSession; onRetake: () => void }) {
  const result = session.result!;
  const profile = useAppState((s) => s.profile);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(result.dish.name);
  const [portion, setPortion] = useState(1);
  const [menuOpen, setMenuOpen] = useState(false);
  const [detail, setDetail] = useState<Metric | "verdict" | "estimated" | null>(null);
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [pulseRow, setPulseRow] = useState<string | null>(null);
  const [logging, setLogging] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef(new Map<string, HTMLDivElement>());

  useEffect(() => setName(result.dish.name), [result.dish.name]);

  const photoH = Math.round(window.innerHeight * 0.45);
  const labels = useMemo(
    () => placeLabels(result.components, { width: window.innerWidth, height: photoH, topInset: 16 + 44 + 8 }),
    [result.components, photoH],
  );

  const jumpToRow = (n: string) => {
    setBreakdownOpen(true);
    setPulseRow(n);
    window.setTimeout(() => rowRefs.current.get(n)?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
    window.setTimeout(() => setPulseRow(null), 800);
  };

  const commitName = async () => {
    setEditing(false);
    const trimmed = name.trim();
    if (!trimmed || trimmed === result.dish.name) {
      setName(result.dish.name);
      return;
    }
    const repo = await getRepository();
    const hit = repo.search(trimmed, { limit: 1, minSimilarity: 0.6 })[0];
    if (hit) {
      await chooseRecord(hit.record);
      showToast(`Rated as ${hit.record.name}`);
    } else {
      setState((s) => (s.session?.result ? { session: { ...s.session, result: { ...s.session.result, dish: { ...s.session.result.dish, name: trimmed, name_editable_hint: false } } } } : {}));
    }
  };

  const onLog = async () => {
    if (logging) return;
    setLogging(true);
    playTapFeedback();
    const r = getState().session?.result ?? result;
    try {
      await saveScan({
        scan_id: r.scan_id,
        logged_at: new Date().toISOString(),
        day: localDay(),
        result: { ...r, images: { thumb: null, original: null } },
        thumb: session.thumb,
        original: session.original,
        status: "logged",
      });
      haptic("notificationSuccess");
      showToast("Logged");
      onRetake();
      navigate({ name: "home" }, true);
    } catch (e) {
      setLogging(false);
      showToast("Couldn't save that scan", "error");
      console.error(e);
    }
  };

  const onVariant = async (record_id: string) => {
    playTapFeedback();
    const repo = await getRepository();
    const rec = repo.getById(record_id);
    if (rec) await chooseRecord(rec);
  };

  const showChips = result.variants.length > 1 || (result.dish.name_editable_hint && result.candidates.length > 0);
  const provisional = new Set(result.provisional_metrics);

  return (
    <>
      <div className="res__top">
        <button className="circle circle--chrome" aria-label="Back" onClick={onRetake}>
          <IconBack size={20} />
        </button>
        <div className="cam__title">Braces Safety</div>
        <button className="circle circle--chrome" aria-label="More" onClick={() => setMenuOpen(true)}>
          <IconMore size={20} />
        </button>
      </div>

      {labels.map((l, i) => (
        <button key={l.name} className="label" style={{ left: l.x, top: l.y, maxWidth: l.w, animationDelay: `${200 + i * 40}ms` }} onClick={() => jumpToRow(l.name)}>
          <div className="label__name">{displayName(l.name)}</div>
          <div className="label__verdict">
            <span className={`verdict-dot ${VERDICT_BG[l.verdict]}`} />
            {l.verdict}
          </div>
        </button>
      ))}

      <div className="res__sheet">
        <div className="res__scroll" ref={scrollRef}>
          <span className="catchip">{CATEGORY_CHIP[result.dish.category]}</span>
          <div className="res__head">
            {editing ? (
              <input
                className="res__title-input"
                value={name}
                autoFocus
                onChange={(e) => setName(e.target.value)}
                onBlur={() => void commitName()}
                onKeyDown={(e) => e.key === "Enter" && void commitName()}
              />
            ) : (
              <button className="res__title" style={{ textAlign: "left" }} onClick={() => setEditing(true)} aria-label="Edit food name">
                {displayName(result.dish.name)}
              </button>
            )}
            <div className="stepper" aria-label="Portion">
              <button aria-label="Fewer" onClick={() => setPortion((p) => Math.max(1, p - 1))}><IconMinus size={16} /></button>
              <span>{portion}</span>
              <button aria-label="More" onClick={() => setPortion((p) => Math.min(20, p + 1))}><IconPlus size={16} /></button>
            </div>
          </div>
          {result.dish.name_editable_hint && !editing && (
            <button className="res__hint" onClick={() => setEditing(true)}>Is this right?</button>
          )}

          {showChips && (
            <div className="chips" style={{ marginTop: 12 }}>
              {result.variants.length > 1 &&
                result.variants.map((v) => (
                  <button key={v.record_id} className={`chip ${v.record_id === result.dish.record_id ? "chip--active" : ""}`} onClick={() => void onVariant(v.record_id)}>
                    {v.name}
                  </button>
                ))}
              {result.variants.length <= 1 &&
                result.candidates.slice(0, 5).map((c) => (
                  <button key={c.record_id} className="chip" onClick={() => void onVariant(c.record_id)}>
                    {c.name}
                  </button>
                ))}
            </div>
          )}

          <div className="tiles">
            <Tile index={0} label="Verdict" icon={<IconShield size={22} />} tint="var(--tint-verdict)" hue={`var(--${result.verdict.toLowerCase()})`} onEdit={() => setDetail("verdict")} onTap={() => setDetail("verdict")}>
              <VerdictWord verdict={result.verdict} />
            </Tile>
            <Tile index={1} label="Sticky" icon={<IconDroplet size={22} />} tint="var(--tint-sticky)" hue="var(--hue-sticky)" estimated={provisional.has("sticky")} onEdit={() => navigate({ name: "fix" })} onTap={() => setDetail("sticky")}>
              <Count value={result.scores.sticky} delay={35} />
            </Tile>
            <Tile index={2} label="Corrosive" icon={<IconCitrus size={22} />} tint="var(--tint-corrosive)" hue="var(--hue-corrosive)" estimated={provisional.has("corrosive")} onEdit={() => navigate({ name: "fix" })} onTap={() => setDetail("corrosive")}>
              <Count value={result.scores.corrosive} delay={70} />
            </Tile>
            <Tile index={3} label="Hard" icon={<IconDiamond size={22} />} tint="var(--tint-hard)" hue="var(--hue-hard)" estimated={provisional.has("hard")} onEdit={() => navigate({ name: "fix" })} onTap={() => setDetail("hard")}>
              <Count value={result.scores.hard} delay={105} />
            </Tile>
          </div>

          <button className="scorebar" onClick={() => setBreakdownOpen((o) => !o)}>
            <div className="scorebar__row">
              <IconHeart size={20} className={VERDICT_CLASS[result.verdict]} />
              Braces score
              <span className="scorebar__value">{result.braces_score_10}/10</span>
            </div>
            <div className="scorebar__track">
              <div className={`scorebar__fill ${VERDICT_BG[result.verdict]}`} style={{ transform: `scaleX(${result.braces_score_10 / 10})` }} />
            </div>
          </button>

          <p className="summary">{result.explanations.summary}</p>
          {result.has_provisional && (
            <button className="est-hint" onClick={() => setDetail("estimated")}>Some of this is estimated — BraceAI hasn't seen part of this food before.</button>
          )}

          {result.verdict !== "Safe" && result.safe_swaps.length > 0 && (
            <div className="swaps">
              <button className="pill pill--text" style={{ paddingLeft: 0 }} onClick={() => playTapFeedback()}>Find a safe swap</button>
              <div className="swaps__row">
                {result.safe_swaps.map((s) => (
                  <button key={s.record_id} className="swap" onClick={() => void onVariant(s.record_id)}>
                    <div className="swap__name">{s.name}</div>
                    <div className="swap__verdict c-safe"><span className="verdict-dot bg-safe" />Safe</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <button className="disclosure" onClick={() => setBreakdownOpen((o) => !o)} aria-expanded={breakdownOpen}>
            Why this rating
            <IconChevron size={18} style={{ transform: breakdownOpen ? "rotate(90deg)" : undefined, transition: "transform 200ms" }} />
          </button>
          {breakdownOpen && (
            <div className="breakdown">
              {result.components.map((c) => (
                <div
                  key={c.name}
                  ref={(el) => {
                    if (el) rowRefs.current.set(c.name, el);
                  }}
                  className={`brow ${pulseRow === c.name ? "brow--pulse" : ""}`}
                >
                  <div className="brow__head">
                    <span className={`verdict-dot ${VERDICT_BG[c.verdict]}`} />
                    {c.name}
                    <span className="brow__role">{c.role}</span>
                    <span className="brow__nums">
                      <span>H {c.scores.hard}</span>
                      <span>S {c.scores.sticky}</span>
                      <span>C {c.scores.corrosive}</span>
                    </span>
                  </div>
                  <div className="brow__why">
                    {c.rationale[result.summary_driver]}
                    {c.record_status === "provisional" && " · estimated"}
                  </div>
                </div>
              ))}
              <div className="brow__why" style={{ paddingTop: 10 }}>
                Rated for {profile.braces_type === "unknown" ? "metal" : profile.braces_type} braces, {["", "relaxed", "balanced", "very careful"][profile.sensitivity]} sensitivity.
              </div>
            </div>
          )}

          <div className="footer">Guidance for eating with braces — not medical advice.</div>
        </div>

        <div className="res__buttons">
          <button className="pill pill--outline" onClick={() => { playTapFeedback(); navigate({ name: "fix" }); }}>
            <IconSparkle size={16} />
            Fix Results
          </button>
          <button className="pill pill--solid" disabled={editing || logging} onClick={() => void onLog()}>
            Log It
          </button>
        </div>
      </div>

      {menuOpen && (
        <MenuSheet
          onClose={() => setMenuOpen(false)}
          items={[
            { label: "Retake", onClick: onRetake },
            { label: "Save to list", onClick: () => navigate({ name: "coming-soon", what: "Saved lists" }) },
            { label: "Share", onClick: () => void shareResultCard(result, session.thumb).catch(() => showToast("Sharing isn't available here", "warning")) },
          ]}
        />
      )}

      {detail && detail !== "estimated" && <MetricSheet result={result} metric={detail} onClose={() => setDetail(null)} />}
      {detail === "estimated" && (
        <Sheet title="Estimated" onClose={() => setDetail(null)}>
          <p className="caption">This food is new to BraceAI, so part of its rating comes from similar foods and the description. If it looks off, tap Fix Results.</p>
          <div className="sheet__actions">
            <button className="pill pill--solid" onClick={() => { setDetail(null); navigate({ name: "fix" }); }}>Fix Results</button>
          </div>
        </Sheet>
      )}
    </>
  );
}

function Tile({ index, label, icon, tint, hue, estimated, onEdit, onTap, children }: { index: number; label: string; icon: React.ReactNode; tint: string; hue: string; estimated?: boolean; onEdit: () => void; onTap: () => void; children: React.ReactNode }) {
  return (
    <div className="tile" style={{ animationDelay: `${320 + index * 35}ms` }}>
      <button className="tile__icon" style={{ background: tint, color: hue }} onClick={onTap} aria-label={`${label} details`}>
        {icon}
      </button>
      <button style={{ textAlign: "left", flex: 1 }} onClick={onTap}>
        <div className="tile__label">{label}</div>
        <div className="tile__value">
          {children}
          {estimated && <span className="tile__est">estimated</span>}
        </div>
      </button>
      <button className="tile__edit" aria-label={`Edit ${label}`} onClick={onEdit}>
        <IconPen size={12} />
      </button>
    </div>
  );
}

function Count({ value, delay }: { value: number; delay: number }) {
  const n = useCountUp(value, 600, 400 + delay);
  return <>{n}</>;
}

function VerdictWord({ verdict }: { verdict: Verdict }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setShown(true), 700);
    return () => window.clearTimeout(t);
  }, [verdict]);
  return <span className={VERDICT_CLASS[verdict]} style={{ transition: "opacity 200ms", opacity: shown ? 1 : 0.35 }}>{verdict}</span>;
}

/** `onStickyDetailTap` etc.: explanation line, driving component, and what the metric means. */
function MetricSheet({ result, metric, onClose }: { result: ScanResult; metric: Metric | "verdict"; onClose: () => void }) {
  if (metric === "verdict") {
    return (
      <Sheet title={result.verdict} onClose={onClose}>
        <p>{result.explanations.summary}</p>
        <p className="caption" style={{ marginTop: 8 }}>
          {result.verdict === "Avoid" ? "At least one score crosses your Avoid line." : result.verdict === "Caution" ? "At least one score is above your Safe line." : "Every score is under your Safe line."}
        </p>
      </Sheet>
    );
  }
  return (
    <Sheet title={`${METRIC_LABEL[metric]} ${result.scores[metric]}`} onClose={onClose}>
      <p>{result.explanations[metric]}</p>
      <p className="caption" style={{ marginTop: 8 }}>Driven by {result.drivers[metric]}.</p>
      <div className="hairline" style={{ margin: "14px 0" }} />
      <p className="caption">{METRIC_INFO[metric]}</p>
    </Sheet>
  );
}

export type { FoodRecord };
