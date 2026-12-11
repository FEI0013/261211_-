import { useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";

const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value));

/** A full-width drag track drives the table's existing scrollport. */
export function HorizontalDragScrollbar({ targetRef, controls, label }: {
  targetRef: RefObject<HTMLDivElement>; controls: string; label: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointerId: number; startX: number; startScroll: number; travel: number; max: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [metrics, setMetrics] = useState({ left: 0, viewport: 0, content: 0, track: 0 });
  useEffect(() => {
    const target = targetRef.current, track = trackRef.current;
    if (!target || !track) return;
    const sync = () => {
      const next = { left: target.scrollLeft, viewport: target.clientWidth, content: target.scrollWidth, track: track.clientWidth };
      setMetrics(previous => Object.keys(next).every(key => previous[key as keyof typeof next] === next[key as keyof typeof next]) ? previous : next);
    };
    sync();
    target.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(sync);
    observer?.observe(target); observer?.observe(track);
    if (target.firstElementChild) observer?.observe(target.firstElementChild);
    return () => { observer?.disconnect(); target.removeEventListener("scroll", sync); window.removeEventListener("resize", sync); };
  }, [targetRef]);

  const max = Math.max(0, metrics.content - metrics.viewport);
  const thumb = metrics.content > 0 ? Math.min(metrics.track, Math.max(36, metrics.track * metrics.viewport / metrics.content)) : metrics.track;
  const travel = Math.max(0, metrics.track - thumb);
  const left = max > 0 ? clamp(metrics.left, max) / max * travel : 0;
  const moveTo = (value: number) => {
    const target = targetRef.current;
    if (!target) return;
    target.scrollLeft = clamp(value, Math.max(0, target.scrollWidth - target.clientWidth));
    setMetrics(previous => ({ ...previous, left: target.scrollLeft }));
  };
  const finish = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== drag.current?.pointerId) return;
    drag.current = null; setDragging(false);
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  return <div ref={trackRef} className="department-drag-scrollbar" role="scrollbar" aria-label={label}
    aria-controls={controls} aria-orientation="horizontal" aria-valuemin={0} aria-valuemax={max}
    aria-valuenow={Math.round(clamp(metrics.left, max))} aria-disabled={max <= 0} tabIndex={max > 0 ? 0 : -1}
    data-overflow={max > 0} data-dragging={dragging}
    onPointerDown={event => {
      if (event.button !== 0 || max <= 0 || travel <= 0 || !targetRef.current) return;
      event.preventDefault(); event.currentTarget.focus();
      const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
      if (x < left || x > left + thumb) moveTo((x - thumb / 2) / travel * max);
      drag.current = { pointerId: event.pointerId, startX: event.clientX, startScroll: targetRef.current.scrollLeft, travel, max };
      event.currentTarget.setPointerCapture(event.pointerId); setDragging(true);
    }}
    onPointerMove={event => {
      const active = drag.current;
      if (active && active.pointerId === event.pointerId) moveTo(active.startScroll + (event.clientX - active.startX) / active.travel * active.max);
    }}
    onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
    onKeyDown={event => {
      const current = targetRef.current?.scrollLeft ?? 0;
      const values: Record<string, number> = { ArrowLeft: current - 80, ArrowRight: current + 80, PageUp: current - metrics.viewport, PageDown: current + metrics.viewport, Home: 0, End: max };
      if (event.key in values && max > 0) { event.preventDefault(); moveTo(values[event.key]); }
    }}>
    <span className="department-drag-scrollbar-thumb" aria-hidden="true" style={{ width: thumb, transform: `translateX(${left}px)` }} />
  </div>;
}
