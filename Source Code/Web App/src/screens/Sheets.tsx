import type { ReactNode } from "react";
import { playTapFeedback } from "../motion/feedback.js";

/** Bottom sheet with scrim; tap outside or drag down (build spec onSheetDragDismiss) closes it. */
export function Sheet({ children, onClose, title }: { children: ReactNode; onClose?: () => void; title?: string }) {
  let startY = 0;
  return (
    <>
      <div className="sheet-scrim" onClick={onClose} />
      <div
        className="sheet"
        role="dialog"
        aria-label={title}
        onTouchStart={(e) => (startY = e.touches[0]?.clientY ?? 0)}
        onTouchEnd={(e) => {
          const dy = (e.changedTouches[0]?.clientY ?? 0) - startY;
          if (onClose && dy > window.innerHeight * 0.2) onClose();
        }}
      >
        <div className="sheet__grab" />
        {title && <div className="sheet__title">{title}</div>}
        {children}
      </div>
    </>
  );
}

export function MenuSheet({ items, onClose }: { items: Array<{ label: string; onClick: () => void; icon?: ReactNode }>; onClose: () => void }) {
  return (
    <Sheet onClose={onClose}>
      {items.map((it) => (
        <button
          key={it.label}
          className="menu-row"
          onClick={() => {
            playTapFeedback();
            onClose();
            it.onClick();
          }}
        >
          {it.icon}
          {it.label}
        </button>
      ))}
    </Sheet>
  );
}

/** Prompt §3.6: "We couldn't read that." — Retake · Try Barcode · Add Manually. No error codes. */
export function FailureSheet({ onRetake, onBarcode, onManual }: { onRetake: () => void; onBarcode: () => void; onManual: () => void }) {
  return (
    <Sheet title="We couldn't read that.">
      <p className="caption">Try again with more light and the food filling the frame.</p>
      <div className="sheet__actions">
        <button className="pill pill--solid" onClick={onRetake}>Retake</button>
        <button className="pill pill--outline" onClick={onBarcode}>Try Barcode</button>
        <button className="pill pill--outline" onClick={onManual}>Add Manually</button>
      </div>
    </Sheet>
  );
}

/** Prompt §4.8: not food → never score it. */
export function NotFoodSheet({ onRetake, onGallery }: { onRetake: () => void; onGallery: () => void }) {
  return (
    <Sheet title="That doesn't look like food">
      <p className="caption">Point the camera at what you're about to eat, then tap the shutter.</p>
      <div className="sheet__actions">
        <button className="pill pill--solid" onClick={onRetake}>Retake</button>
        <button className="pill pill--outline" onClick={onGallery}>Choose a photo</button>
      </div>
    </Sheet>
  );
}

/** Prompt §3.8 offline path. */
export function QueuedSheet({ onDone }: { onDone: () => void }) {
  return (
    <Sheet title="Queued">
      <p className="caption">We'll rate this when you're back online. The photo stays on your phone.</p>
      <div className="sheet__actions">
        <button className="pill pill--solid" onClick={onDone}>Done</button>
      </div>
    </Sheet>
  );
}
