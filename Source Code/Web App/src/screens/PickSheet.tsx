import type { FoodRecord } from "@braceai/core";
import { useEffect, useState } from "react";
import { getRepository } from "../app/db.js";
import { chooseRecord } from "../app/scan.js";
import { navigate, type ScanSession } from "../app/store.js";
import { playTapFeedback } from "../motion/feedback.js";
import { FoodSearch } from "./FoodSearch.jsx";
import { Sheet } from "./Sheets.jsx";

/**
 * Deviation D5: when the classifier is unsure (or the user asked to add manually) we ask instead
 * of failing — top candidates as chips, a search box, and Retake.
 */
export function PickSheet({ session, onRetake }: { session: ScanSession; onRetake: () => void }) {
  const [candidates, setCandidates] = useState<FoodRecord[]>([]);
  useEffect(() => {
    void getRepository().then((repo) => {
      const ids: string[] = [];
      const id = session.identification;
      if (id?.dish.record_id) ids.push(id.dish.record_id);
      for (const c of id?.candidates ?? []) ids.push(c.record_id);
      setCandidates(ids.map((x) => repo.getById(x)).filter((r): r is FoodRecord => Boolean(r)).slice(0, 5));
    });
  }, [session.identification]);

  const pick = async (r: FoodRecord) => {
    playTapFeedback();
    await chooseRecord(r);
    navigate({ name: "results" }, true);
  };

  return (
    <Sheet title="Which food is this?">
      {candidates.length > 0 && (
        <div className="chips" style={{ marginTop: 8, marginBottom: 12, flexWrap: "wrap" }}>
          {candidates.map((r) => (
            <button key={r.id} className="chip" onClick={() => void pick(r)}>
              {r.name}
            </button>
          ))}
        </div>
      )}
      <FoodSearch onSelect={(r) => void pick(r)} placeholder="Type the food's name" />
      <div className="sheet__actions">
        <button className="pill pill--outline" onClick={onRetake}>Retake</button>
      </div>
    </Sheet>
  );
}
