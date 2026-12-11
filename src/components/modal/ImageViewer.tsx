import { useEffect, useRef, useState } from 'react';
import { RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react';
export interface PreviewImage { id: string; src: string; alt: string }
export function ImageViewer({ images, initialIndex = 0, title = '图片预览', onClose }: { images: PreviewImage[]; initialIndex?: number; title?: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), [index, setIndex] = useState(Math.max(0, Math.min(initialIndex, images.length - 1))), [scale, setScale] = useState(1), [angle, setAngle] = useState(0);
  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => { setScale(1); setAngle(0); }, [index]);
  const current = images[index];
  const [failed,setFailed]=useState(false),[retry,setRetry]=useState(0);
  useEffect(()=>{setFailed(false);},[current?.src]);
  return <dialog ref={dialog} className="image-preview record-dialog" aria-label={title} onCancel={event => { event.stopPropagation(); onClose(); }} onClose={event => { event.stopPropagation(); onClose(); }} onKeyDown={event => { if (event.key === 'ArrowLeft') { event.preventDefault(); setIndex(index => Math.max(0, index - 1)); } if (event.key === 'ArrowRight') { event.preventDefault(); setIndex(index => Math.min(images.length - 1, index + 1)); } }}>
    <div className="record-heading"><h2>{current?.alt ?? '暂无图片'}</h2><button className="icon-button" aria-label="关闭图片预览" onClick={onClose}><X size={18} /></button></div><div className="image-stage">{current && !failed ? <img key={current.src+retry} alt={current.alt + ' 大图'} src={current.src} onError={()=>setFailed(true)} style={{ transform: `scale(${scale}) rotate(${angle}deg)` }} /> : <div className="record-image-error"><span>{failed?'图片加载失败':'暂无图片'}</span>{failed&&<button className="button" onClick={()=>{setFailed(false);setRetry(value=>value+1);}}>重新加载图片</button>}</div>}</div><div className="image-controls"><button className="button" aria-label="上一张图片" disabled={index <= 0} onClick={() => setIndex(index - 1)}>上一张</button><span>{images.length ? index + 1 : 0} / {images.length}</span><button className="button" aria-label="下一张图片" disabled={index >= images.length - 1} onClick={() => setIndex(index + 1)}>下一张</button><button className="icon-button" aria-label="缩小图片" disabled={scale <= 0.5} onClick={() => setScale(value => value - 0.25)}><ZoomOut size={16} /></button><span>{Math.round(scale * 100)}%</span><button className="icon-button" aria-label="放大图片" disabled={scale >= 2} onClick={() => setScale(value => value + 0.25)}><ZoomIn size={16} /></button><button className="icon-button" aria-label="旋转图片" onClick={() => setAngle(value => value + 90)}><RotateCw size={16} /></button></div>
  </dialog>;
}
