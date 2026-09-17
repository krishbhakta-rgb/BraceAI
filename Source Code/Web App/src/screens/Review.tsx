import { FOOD_CATEGORIES, METRICS, type FoodCategory, type FoodRecord, type InMemoryFoodRepository, type RecordStatus, type Scores } from "@braceai/core";
import { useEffect, useMemo, useState } from "react";
import { getRepository } from "../app/db.js";
import { listProvisionalRecords } from "../app/storage.js";
import { navigate, showToast } from "../app/store.js";
import { IconBack } from "../ui/Icons.jsx";

interface Override {
  scores?: Partial<Scores>;
  status?: RecordStatus;
  note?: string;
}
const KEY = "braceai.review.overrides.v1";

function loadOverrides(): Record<string, Override> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, Override>;
  } catch {
    return {};
  }
}

/**
 * Prompt §4.4.4 step 4 — the internal review tool, as a page in the app (Deviation D13):
 * table, filters by status/category/score, inline edit, one-click approve/flag, keyboard
 * shortcuts (j/k move, a approve, f flag), and an export of `overrides.json` to commit into
 * Source Code/Food Database/data/. The scan-estimate queue from this device is listed first.
 */
export function Review() {
  const [repo, setRepo] = useState<InMemoryFoodRepository | null>(null);
  const [provisional, setProvisional] = useState<FoodRecord[]>([]);
  const [overrides, setOverrides] = useState<Record<string, Override>>(loadOverrides);
  const [status, setStatus] = useState<"all" | RecordStatus>("all");
  const [category, setCategory] = useState<"all" | FoodCategory>("all");
  const [minScore, setMinScore] = useState(0);
  const [q, setQ] = useState("");
  const [cursor, setCursor] = useState(0);
  const [page, setPage] = useState(0);
  const PAGE = 100;

  useEffect(() => {
    void getRepository().then(setRepo);
    void listProvisionalRecords().then(setProvisional).catch(() => setProvisional([]));
  }, []);

  const rows = useMemo(() => {
    if (!repo) return [];
    const all = repo.all();
    const norm = q.trim().toLowerCase();
    const filtered = all.filter((r) => {
      const st = overrides[r.id]?.status ?? r.status;
      if (status !== "all" && st !== status) return false;
      if (category !== "all" && r.category !== category) return false;
      const sc = { ...r.scores, ...overrides[r.id]?.scores };
      if (Math.max(sc.hard, sc.sticky, sc.corrosive) < minScore) return false;
      if (norm && !r.name.toLowerCase().includes(norm) && !(r.brand ?? "").toLowerCase().includes(norm)) return false;
      return true;
    });
    // Prompt §4.4.4: review the high-risk records first.
    filtered.sort((a, b) => {
      const pa = a.status === "provisional" ? 0 : 1;
      const pb = b.status === "provisional" ? 0 : 1;
      if (pa !== pb) return pa - pb;
      const ma = Math.max(a.scores.hard, a.scores.sticky);
      const mb = Math.max(b.scores.hard, b.scores.sticky);
      return mb - ma || a.name.localeCompare(b.name);
    });
    return filtered;
  }, [repo, overrides, status, category, minScore, q]);

  const visible = rows.slice(page * PAGE, page * PAGE + PAGE);

  const patch = (id: string, p: Override) => {
    setOverrides((o) => {
      const next = { ...o, [id]: { ...o[id], ...p, scores: { ...o[id]?.scores, ...p.scores } } };
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT" || (e.target as HTMLElement)?.tagName === "SELECT") return;
      const r = visible[cursor];
      if (e.key === "j") setCursor((c) => Math.min(visible.length - 1, c + 1));
      else if (e.key === "k") setCursor((c) => Math.max(0, c - 1));
      else if (e.key === "a" && r) patch(r.id, { status: "curated" });
      else if (e.key === "f" && r) patch(r.id, { status: "flagged" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, cursor]);

  const exportJson = () => {
    const clean: Record<string, Override> = {};
    for (const [id, o] of Object.entries(overrides)) {
      const scores = Object.fromEntries(Object.entries(o.scores ?? {}).filter(([, v]) => typeof v === "number")) as Partial<Scores>;
      const entry: Override = {};
      if (Object.keys(scores).length) entry.scores = scores;
      if (o.status) entry.status = o.status;
      if (o.note) entry.note = o.note;
      if (Object.keys(entry).length) clean[id] = entry;
    }
    const blob = new Blob([JSON.stringify(clean, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "overrides.json";
    a.click();
    showToast(`Exported ${Object.keys(clean).length} overrides — copy to Source Code/Food Database/data/overrides.json`);
  };

  const exportQueue = () => {
    const blob = new Blob([JSON.stringify(provisional, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "scan-estimates.json";
    a.click();
  };

  return (
    <div className="screen review">
      <div className="topbar">
        <button className="circle" aria-label="Back" onClick={() => navigate({ name: "settings" })}><IconBack size={20} /></button>
        <div className="topbar__title">Database review</div>
        <span />
      </div>
      <p className="caption" style={{ marginTop: 8 }}>
        {repo ? `${repo.size.toLocaleString()} records · ${rows.length.toLocaleString()} match · ${Object.keys(overrides).length} pending overrides` : "Loading…"} · keys: j/k move, a approve, f flag
      </p>
      <div className="review__filters">
        <input placeholder="Search name or brand" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} />
        <select value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setPage(0); }}>
          <option value="all">All statuses</option>
          <option value="curated">Curated</option>
          <option value="provisional">Provisional</option>
          <option value="flagged">Flagged</option>
        </select>
        <select value={category} onChange={(e) => { setCategory(e.target.value as typeof category); setPage(0); }}>
          <option value="all">All categories</option>
          {FOOD_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={minScore} onChange={(e) => { setMinScore(Number(e.target.value)); setPage(0); }}>
          <option value={0}>Any score</option>
          <option value={60}>Any score ≥ 60</option>
          <option value={80}>Any score ≥ 80</option>
        </select>
        <button className="pill pill--small pill--outline" onClick={exportJson}>Export overrides.json</button>
        {provisional.length > 0 && <button className="pill pill--small pill--outline" onClick={exportQueue}>Export scan estimates ({provisional.length})</button>}
      </div>

      <div className="review__wrap">
        <table>
          <thead>
            <tr><th>Name</th><th>Cat.</th><th>H</th><th>S</th><th>C</th><th>Status</th><th>Source</th><th></th></tr>
          </thead>
          <tbody>
            {visible.map((r, i) => {
              const o = overrides[r.id];
              const st = o?.status ?? r.status;
              return (
                <tr key={r.id} style={{ background: i === cursor ? "rgba(107,107,107,0.08)" : undefined }} onClick={() => setCursor(i)}>
                  <td title={r.id}>{r.name}</td>
                  <td>{r.category}</td>
                  {METRICS.map((m) => (
                    <td key={m}>
                      <input type="number" min={0} max={100} value={o?.scores?.[m] ?? r.scores[m]} onChange={(e) => patch(r.id, { scores: { [m]: Number(e.target.value) } })} />
                    </td>
                  ))}
                  <td><span className={`status status--${st}`}>{st}</span></td>
                  <td>{r.evidence.archetype_id ?? r.evidence.source}</td>
                  <td>
                    <button className="chip" style={{ height: 28 }} onClick={() => patch(r.id, { status: "curated" })}>✓</button>{" "}
                    <button className="chip" style={{ height: 28 }} onClick={() => patch(r.id, { status: "flagged" })}>flag</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button className="pill pill--small pill--outline" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</button>
        <span className="caption" style={{ alignSelf: "center" }}>Page {page + 1} of {Math.max(1, Math.ceil(rows.length / PAGE))}</span>
        <button className="pill pill--small pill--outline" disabled={(page + 1) * PAGE >= rows.length} onClick={() => setPage((p) => p + 1)}>Next</button>
      </div>
    </div>
  );
}
