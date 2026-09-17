import type { Verdict } from "@braceai/core";
import { useEffect, useState } from "react";
import { warmModel } from "../app/identify.js";
import { listScansForDay, localDay, type StoredScan } from "../app/storage.js";
import { navigate, useAppState } from "../app/store.js";
import { playTapFeedback } from "../motion/feedback.js";
import { IconCamera, IconGear, IconImage, IconPen, IconPlus } from "../ui/Icons.jsx";
import { useObjectUrl } from "../ui/hooks.js";

const VERDICT_BG: Record<Verdict, string> = { Safe: "bg-safe", Caution: "bg-caution", Avoid: "bg-avoid" };

/**
 * Home-lite: the entry point the scanner needs (build spec §4–5), not the full dashboard.
 * Today's log, a Braces Safety ring, the white "+" button with its menu, and the empty state.
 */
export function Home() {
  const [scans, setScans] = useState<StoredScan[]>([]);
  const [menu, setMenu] = useState(false);
  const db = useAppState((s) => s.db);

  useEffect(() => {
    void listScansForDay(localDay()).then(setScans).catch(() => setScans([]));
    void warmModel();
  }, []);

  const safeCount = scans.filter((s) => s.result.verdict === "Safe").length;
  const score = scans.length ? Math.round((scans.reduce((n, s) => n + s.result.braces_score_10, 0) / scans.length) * 10) : 100;
  const ring = scans.length ? score : 100;

  const go = (route: Parameters<typeof navigate>[0]) => {
    playTapFeedback();
    setMenu(false);
    navigate(route);
  };

  return (
    <div className="screen">
      <div className="topbar">
        <span />
        <div className="topbar__title">BraceAI</div>
        <button className="circle" aria-label="Settings" onClick={() => go({ name: "settings" })}><IconGear size={20} /></button>
      </div>

      <div className="card" style={{ marginTop: 20, textAlign: "center" }}>
        <h1 className="home__title">Braces Safety</h1>
        <Ring value={ring} verdictish={ring >= 70 ? "Safe" : ring >= 40 ? "Caution" : "Avoid"} />
        <div className="ring__label">{scans.length ? `${safeCount} of ${scans.length} foods safe today` : "Nothing logged yet today"}</div>
      </div>

      <div className="section">
        <div className="section__title">Today</div>
        {scans.length === 0 ? (
          <div className="empty">
            <p>Scan your first food</p>
            <button className="pill pill--solid" style={{ marginTop: 16 }} onClick={() => go({ name: "scan" })}>
              <IconCamera size={18} /> Scan food
            </button>
          </div>
        ) : (
          scans.map((s) => <ScanRow key={s.scan_id} scan={s} onClick={() => go({ name: "detail", scanId: s.scan_id })} />)
        )}
      </div>

      {db === "error" && <p className="caption" style={{ marginTop: 16 }}>The food database didn't load. Check your connection and reload.</p>}

      {menu && (
        <div className="fab-menu">
          <button className="pill pill--outline" style={{ animationDelay: "0ms" }} onClick={() => go({ name: "scan" })}><IconCamera size={18} /> Scan Food</button>
          <button className="pill pill--outline" style={{ animationDelay: "35ms" }} onClick={() => go({ name: "scan", mode: "barcode" })}>Scan Barcode</button>
          <button className="pill pill--outline" style={{ animationDelay: "70ms" }} onClick={() => go({ name: "coming-soon", what: "Label scanning" })}>Scan Label</button>
          <button className="pill pill--outline" style={{ animationDelay: "105ms" }} onClick={() => go({ name: "scan" })}><IconImage size={18} /> From Photos</button>
          <button className="pill pill--outline" style={{ animationDelay: "140ms" }} onClick={() => go({ name: "coming-soon", what: "Custom Food Builder" })}><IconPen size={18} /> Add Custom Food</button>
        </div>
      )}
      {menu && <div className="sheet-scrim" style={{ zIndex: 9 }} onClick={() => setMenu(false)} />}
      <button
        className={`fab ${menu ? "fab--open" : ""}`}
        aria-label={menu ? "Close menu" : "Add"}
        onClick={() => { playTapFeedback(); setMenu((m) => !m); }}
        onContextMenu={(e) => { e.preventDefault(); go({ name: "scan" }); }}
      >
        <IconPlus size={26} />
      </button>
    </div>
  );
}

function ScanRow({ scan, onClick }: { scan: StoredScan; onClick: () => void }) {
  const url = useObjectUrl(scan.thumb);
  const r = scan.result;
  const time = new Date(scan.logged_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return (
    <button className="scanrow" onClick={onClick}>
      {url ? <img className="scanrow__thumb" src={url} alt="" /> : <div className="scanrow__thumb" />}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="scanrow__name">{r.dish.name}</div>
        <div className="scanrow__meta">
          <span className={`verdict-dot ${VERDICT_BG[r.verdict]}`} />
          {r.verdict} · {time}
        </div>
      </div>
      <span className="caption">{r.braces_score_10}/10</span>
    </button>
  );
}

function Ring({ value, verdictish }: { value: number; verdictish: Verdict }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const color = verdictish === "Safe" ? "var(--safe)" : verdictish === "Caution" ? "var(--caution)" : "var(--avoid)";
  return (
    <svg className="ring" viewBox="0 0 120 120" aria-label={`Braces safety ${value}`}>
      <circle cx="60" cy="60" r={r} fill="none" stroke="var(--hairline)" strokeWidth="8" />
      <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} transform="rotate(-90 60 60)" style={{ transition: "stroke-dashoffset 600ms var(--ease-out)" }} />
      <text x="60" y="66" textAnchor="middle" fontSize="26" fontWeight="600" fill="var(--ink)">{value}</text>
    </svg>
  );
}
