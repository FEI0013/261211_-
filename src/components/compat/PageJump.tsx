import {NativeInput,NativeSelect,NativeButton} from "./NativeControls";
import { useEffect, useId, useState } from "react";


/** Controlled navigation: only the parent changes the page or loads data. */
export function PageJump({ page, pageCount, disabled = false, onPageChange, label = "页码", hint }: {
  page: number;
  pageCount: number;
  disabled?: boolean;
  onPageChange: (page: number) => void;
  label?: string;
  hint?: string;
}) {
  const id = useId();
  const [draft, setDraft] = useState(String(page));
  const [error, setError] = useState("");
  const last = Number.isSafeInteger(pageCount) && pageCount > 0 ? pageCount : 1;
  useEffect(() => { setDraft(String(page)); setError(""); }, [page, last, disabled]);
  function jump() {
    if (disabled) return;
    const value = draft.trim();
    const target = Number(value);
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(target) || target < 1 || target > last) {
      setError(`请输入 1–${last} 的整数页码`);
      return;
    }
    setError(""); setDraft(String(target));
    if (target !== page) onPageChange(target);
  }
  // No nested form: this control is also used inside editing workbenches.
  return <div className="page-jump ui-page-jump">
    <label htmlFor={id}>跳至</label>
    <NativeInput id={id} aria-label={label} type="text" inputMode="numeric" autoComplete="off"
      value={draft} disabled={disabled} aria-invalid={!!error}
      aria-describedby={error || hint ? `${id}-message` : undefined}
      onChange={event => { setDraft(event.target.value); setError(""); }}
      onKeyDown={event => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing) { event.preventDefault(); jump(); }
      }} />
    <span>页</span><NativeButton type="button" disabled={disabled} onClick={jump}>跳转</NativeButton>
    {error ? <span id={`${id}-message`} className="page-jump-error" role="alert">{error}</span>
      : hint ? <span id={`${id}-message`} className="page-jump-hint">{hint}</span> : null}
  </div>;
}
