import type { Verdict } from "@braceai/core";
import { useEffect, useState } from "react";
import { deleteScan, getScan, type StoredScan } from "../app/storage.js";
import { navigate, showToast } from "../app/store.js";
import { playTapFeedback } from "../motion/feedback.js";
import { IconBack, IconTrash } from "../ui/Icons.jsx";
import { useObjectUrl } from "../ui/hooks.js";
import { shareResultCard } from "./share.js";

const VERDICT_CLASS: Record<Verdict, string> = { Safe: "c-safe", Caution: "c-caution", Avoid: "c-avoid" };

/** Food Detail (build spec §7), the parts that exist in this scope: photo, scores, why, delete. */
export function Detail({ scanId }: { scanId: string }) {
  const [scan, setScan] = useState<StoredScan | null | undefined>(undefined);
  useEffect(() => {
    void getScan(scanId).then((s) => setScan(s ?? null));
  }, [scanId]);
  const url = useObjectUrl(scan?.original ?? scan?.thumb ?? null);
  if (scan === undefined) return <div className="screen" />;
  if (!scan) {
    return (
      <div className="screen">
        <div className="topbar"><button className="circle" onClick={() => navigate({ name: "home" })} aria-label="Back"><IconBack size={20} /></button><div className="topbar__title">Not found</div><span /></div>
      </div>
    );
  }
  const r = scan.result;
  return (
    <div className="screen">
      <div className="topbar">
        <button className="circle" aria-label="Back" onClick={() => navigate({ name: "home" })}><IconBack size={20} /></button>
        <div className="topbar__title">{r.dish.name}</div>
        <button className="circle" aria-label="Delete" onClick={() => void deleteScan(scanId).then(() => { playTapFeedback(); showToast("Deleted"); navigate({ name: "home" }, true); })}><IconTrash size={20} /></button>
      </div>
      {url && <img src={url} alt="" style={{ width: "100%", borderRadius: 16, marginTop: 16, aspectRatio: "4 / 3", objectFit: "cover" }} />}
      <div className="card" style={{ marginTop: 16 }}>
        <div style={{ fontSize: 22, fontWeight: 600 }} className={VERDICT_CLASS[r.verdict]}>{r.verdict}</div>
        <p className="summary">{r.explanations.summary}</p>
        <div className="hairline" style={{ margin: "12px 0" }} />
        <p className="caption">{r.explanations.hard}</p>
        <p className="caption">{r.explanations.sticky}</p>
        <p className="caption">{r.explanations.corrosive}</p>
        <div className="hairline" style={{ margin: "12px 0" }} />
        <div className="scorebar__row">Braces score <span className="scorebar__value">{r.braces_score_10}/10</span></div>
      </div>
      <div className="sheet__actions">
        <button className="pill pill--outline" onClick={() => void shareResultCard(r, scan.thumb).catch(() => showToast("Sharing isn't available here", "warning"))}>Share</button>
        <button className="pill pill--solid" onClick={() => navigate({ name: "scan" })}>Rescan</button>
      </div>
      <div className="footer">Guidance for eating with braces — not medical advice.</div>
    </div>
  );
}
