import { BRACES_TYPES, DEFAULT_PROFILE, personalize, verdictOf, type BracesType, type Sensitivity } from "@braceai/core";
import { rescoreCurrent } from "../app/scan.js";
import { clearPhotoCache } from "../app/storage.js";
import { navigate, setProfile, setSettings, showToast, useAppState } from "../app/store.js";
import { playTapFeedback } from "../motion/feedback.js";
import { IconBack } from "../ui/Icons.jsx";

const TYPE_LABEL: Record<BracesType, string> = { metal: "Metal braces", ceramic: "Ceramic braces", aligners: "Clear aligners", retainer: "Retainer", unknown: "I'm not sure" };
const SENS_LABEL: Record<Sensitivity, string> = { 1: "Relaxed", 2: "Balanced", 3: "Very careful" };
/** Build spec §3.4 live preview: popcorn raw 72/10/15. */
const POPCORN = { hard: 72, sticky: 10, corrosive: 15 };

/** Settings-lite: the braces profile that personalizes every rating, and the feel toggles. */
export function Settings() {
  const profile = useAppState((s) => s.profile);
  const settings = useAppState((s) => s.settings);

  const preview = verdictOf(personalize(POPCORN, profile), profile.sensitivity);

  return (
    <div className="screen">
      <div className="topbar">
        <button className="circle" aria-label="Back" onClick={() => navigate({ name: "home" })}><IconBack size={20} /></button>
        <div className="topbar__title">Settings</div>
        <span />
      </div>

      <div className="section">
        <div className="section__title">Braces profile</div>
        <div className="chips" style={{ flexWrap: "wrap" }}>
          {BRACES_TYPES.map((t) => (
            <button key={t} className={`chip ${profile.braces_type === t ? "chip--active" : ""}`} onClick={() => { playTapFeedback(); setProfile({ ...profile, braces_type: t }); void rescoreCurrent(); }}>
              {TYPE_LABEL[t]}
            </button>
          ))}
        </div>
        <div className="range-row" style={{ marginTop: 12 }}>
          <label htmlFor="sens">Sensitivity</label>
          <input id="sens" className="slider" type="range" min={1} max={3} step={1} value={profile.sensitivity} onChange={(e) => { setProfile({ ...profile, sensitivity: Number(e.target.value) as Sensitivity }); void rescoreCurrent(); }} />
          <output style={{ width: 96, textAlign: "right" }}>{SENS_LABEL[profile.sensitivity]}</output>
        </div>
        <div className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>Popcorn reads</span>
          <span className={`c-${preview.toLowerCase()}`} style={{ fontWeight: 600 }}>{preview}</span>
        </div>
        <p className="caption" style={{ marginTop: 8 }}>Past scans keep their original ratings.</p>
      </div>

      <div className="section">
        <div className="section__title">Feel</div>
        <Toggle label="Sound effects" on={settings.sounds} onChange={(v) => setSettings({ sounds: v })} />
        <Toggle label="Haptics" on={settings.haptics} onChange={(v) => setSettings({ haptics: v })} />
        <Toggle label="Animations" on={settings.animations} onChange={(v) => setSettings({ animations: v })} />
        <div className="row">
          <span>Theme</span>
          <div className="chips">
            {(["system", "light", "dark"] as const).map((t) => (
              <button key={t} className={`chip ${settings.theme === t ? "chip--active" : ""}`} onClick={() => setSettings({ theme: t })}>{t[0]!.toUpperCase() + t.slice(1)}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="section">
        <div className="section__title">Data</div>
        <button className="row" style={{ width: "100%" }} onClick={() => void clearPhotoCache().then((n) => showToast(n ? `Cleared ${n} cached photo${n === 1 ? "" : "s"}` : "Nothing to clear"))}>
          <span>Clear cached photos</span>
          <span className="caption">Ratings stay</span>
        </button>
        <button className="row" style={{ width: "100%" }} onClick={() => navigate({ name: "review" })}>
          <span>Food database review</span>
          <span className="caption">Owner tool</span>
        </button>
        <button className="row" style={{ width: "100%" }} onClick={() => { setProfile(DEFAULT_PROFILE); showToast("Profile reset"); }}>
          <span>Reset profile</span>
        </button>
      </div>

      <div className="footer">BraceAI is guidance for eating with braces — not medical advice. If something broke on your braces, contact your orthodontist.</div>
    </div>
  );
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="row">
      <span>{label}</span>
      <button className={`switch ${on ? "switch--on" : ""}`} role="switch" aria-checked={on} aria-label={label} onClick={() => { playTapFeedback(); onChange(!on); }} />
    </div>
  );
}
