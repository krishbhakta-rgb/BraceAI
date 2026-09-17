import { applyUserOverrides, learnFromCorrection, type FoodRecord, type Scores } from "@braceai/core";
import { useState } from "react";
import { getRepository } from "../app/db.js";
import { chooseRecord } from "../app/scan.js";
import { saveCorrection, saveProvisionalRecord } from "../app/storage.js";
import { getState, navigate, setState, showToast, useAppState, type ScanSession } from "../app/store.js";
import { haptic, playTapFeedback } from "../motion/feedback.js";
import { IconBack } from "../ui/Icons.jsx";
import { FoodSearch } from "./FoodSearch.jsx";

/**
 * Build spec §6.6 Fix Results / Correction screen. Everything is local: the fix applies to the
 * card immediately, the correction is stored on this device, and a provisional record may move
 * by at most 10 points (prompt §4.4.5). Curated records never change here.
 */
export function FixResults({ session }: { session: ScanSession }) {
  const profile = useAppState((s) => s.profile);
  const result = session.result;
  const [wrongFood, setWrongFood] = useState(false);
  const [picked, setPicked] = useState<FoodRecord | null>(null);
  const [overrides, setOverrides] = useState<Partial<Scores>>({});
  const [note, setNote] = useState("");
  const [consent, setConsent] = useState(false);

  if (!result) {
    navigate({ name: "scan" }, true);
    return null;
  }

  const current = { ...result.scores, ...overrides };
  const setMetric = (m: keyof Scores, v: number) => setOverrides((o) => ({ ...o, [m]: v }));

  const submit = async () => {
    playTapFeedback();
    if (picked) await chooseRecord(picked);
    const latest = getState().session?.result ?? result;
    const touched: Partial<Scores> = {};
    for (const m of ["hard", "sticky", "corrosive"] as const) if (overrides[m] !== undefined && overrides[m] !== latest.scores[m]) touched[m] = overrides[m]!;
    if (Object.keys(touched).length) {
      const fixed = applyUserOverrides(latest, touched, profile);
      setState((s) => (s.session ? { session: { ...s.session, result: fixed } } : {}));
      // Bounded learning for provisional records only.
      const repo = await getRepository();
      const recId = latest.dish.record_id;
      const rec = recId ? repo.getById(recId) : undefined;
      if (rec && rec.status === "provisional") {
        const learned = learnFromCorrection(rec, touched);
        if (learned !== rec) {
          repo.upsert(learned);
          await saveProvisionalRecord(learned).catch(() => undefined);
        }
      }
    }
    await saveCorrection({
      scan_id: latest.scan_id,
      submitted_at: new Date().toISOString(),
      wrong_food: Boolean(picked),
      ...(picked ? { corrected_dish_name: picked.name } : {}),
      corrected_components: picked ? [{ name: picked.name, record_id: picked.id }] : [],
      overrides: touched,
      note: note.slice(0, 500),
      consent_to_store_image: consent,
      record_id: picked?.id ?? latest.dish.record_id,
    }).catch(() => undefined);
    haptic("notificationSuccess");
    showToast("Thanks — that helps BraceAI learn.");
    navigate({ name: "results" }, true);
  };

  return (
    <div className="screen" style={{ position: "fixed", inset: 0, zIndex: 20, overflowY: "auto" }}>
      <div className="topbar">
        <button className="circle" aria-label="Cancel" onClick={() => navigate({ name: "results" }, true)}><IconBack size={20} /></button>
        <div className="topbar__title">Fix Results</div>
        <span />
      </div>

      <div className="section">
        <button className={`chip ${wrongFood ? "chip--active" : ""}`} onClick={() => setWrongFood((w) => !w)}>This is a different food</button>
        {wrongFood && (
          <div style={{ marginTop: 12 }}>
            <FoodSearch autoFocus onSelect={(r) => { setPicked(r); playTapFeedback(); }} />
            {picked && <p className="caption" style={{ marginTop: 8 }}>Will be rated as <strong>{picked.name}</strong>.</p>}
          </div>
        )}
      </div>

      <div className="section">
        <div className="section__title">Ratings</div>
        {(["sticky", "corrosive", "hard"] as const).map((m) => (
          <div key={m} className="range-row">
            <label htmlFor={`fix-${m}`}>{m[0]!.toUpperCase() + m.slice(1)}</label>
            <input id={`fix-${m}`} className="slider" type="range" min={0} max={100} value={current[m]} onChange={(e) => setMetric(m, Number(e.target.value))} />
            <output>{current[m]}</output>
          </div>
        ))}
        <p className="caption">Drag a score to what you believe is right. Your change is flagged as user-corrected and shown with this scan.</p>
      </div>

      <div className="section">
        <div className="section__title">Describe what's wrong</div>
        <textarea className="field" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" maxLength={500} />
      </div>

      <div className="section">
        <label className="row" style={{ cursor: "pointer" }}>
          <span>Keep the photo with this correction (stays on this phone)</span>
          <button className={`switch ${consent ? "switch--on" : ""}`} role="switch" aria-checked={consent} onClick={(e) => { e.preventDefault(); setConsent((c) => !c); }} />
        </label>
      </div>

      <div className="sheet__actions">
        <button className="pill pill--solid" onClick={() => void submit()}>Submit Correction</button>
        <button className="pill pill--outline" onClick={() => navigate({ name: "results" }, true)}>Cancel</button>
      </div>
    </div>
  );
}
