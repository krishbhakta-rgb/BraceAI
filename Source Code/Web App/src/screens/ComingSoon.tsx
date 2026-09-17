import { back, navigate } from "../app/store.js";
import { IconBack } from "../ui/Icons.jsx";

/** Prompt Assumption 3 / §9: out-of-scope destinations get a clean stub, never a dead tap. */
export function ComingSoon({ what }: { what: string }) {
  return (
    <div className="screen">
      <div className="topbar">
        <button className="circle" aria-label="Back" onClick={() => (history.length > 1 ? back() : navigate({ name: "home" }))}><IconBack size={20} /></button>
        <div className="topbar__title">{what}</div>
        <span />
      </div>
      <div className="empty">
        <p style={{ fontSize: 20, fontWeight: 600, color: "var(--ink)" }}>Coming soon</p>
        <p style={{ marginTop: 8 }}>{what} isn't part of this build yet. Food scanning works today.</p>
        <button className="pill pill--solid" style={{ marginTop: 20 }} onClick={() => navigate({ name: "scan" })}>Scan food</button>
      </div>
    </div>
  );
}
