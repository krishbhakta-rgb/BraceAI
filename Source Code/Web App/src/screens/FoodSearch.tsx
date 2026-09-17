import type { FoodRecord, InMemoryFoodRepository, SearchHit } from "@braceai/core";
import { useEffect, useState } from "react";
import { getRepository } from "../app/db.js";
import { IconSearch } from "../ui/Icons.jsx";

/** Live search over the food database (build spec `onFoodSearchChange` / `onFoodSearchSelect`). */
export function FoodSearch({ onSelect, placeholder = "Search foods", autoFocus = false }: { onSelect: (r: FoodRecord) => void; placeholder?: string; autoFocus?: boolean }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [repo, setRepo] = useState<InMemoryFoodRepository | null>(null);
  useEffect(() => {
    void getRepository().then(setRepo);
  }, []);
  useEffect(() => {
    if (!repo || q.trim().length < 2) {
      setHits([]);
      return;
    }
    setHits(repo.search(q, { limit: 8, minSimilarity: 0.3 }));
  }, [q, repo]);
  return (
    <div>
      <div style={{ position: "relative" }}>
        <input className="field" style={{ paddingLeft: 40 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} autoFocus={autoFocus} inputMode="search" />
        <IconSearch size={18} style={{ position: "absolute", left: 14, top: 15, color: "var(--ink-2)" }} />
      </div>
      {hits.length > 0 && (
        <div className="search-results">
          {hits.map((h) => (
            <button key={h.record.id} className="search-result" onClick={() => onSelect(h.record)}>
              <span>{h.record.name}</span>
              <span className="caption">{h.record.brand ?? h.record.category}</span>
            </button>
          ))}
        </div>
      )}
      {q.trim().length >= 2 && hits.length === 0 && repo && <p className="caption" style={{ marginTop: 8 }}>No match yet — BraceAI hasn't seen "{q.trim()}".</p>}
    </div>
  );
}
