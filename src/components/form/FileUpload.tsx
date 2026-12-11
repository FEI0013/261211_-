import { useEffect, useMemo, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { Button } from '../primitives';

export function FileUpload({ value, onChange, accept = '', maxFiles = 5, maxSizeMB = 10, disabled, label }: { value: File[]; onChange: (files: File[]) => void; accept?: string; maxFiles?: number; maxSizeMB?: number; disabled?: boolean; label: string }) {
  const input = useRef<HTMLInputElement>(null), [error, setError] = useState(''), [drag, setDrag] = useState(false);
  const previews = useMemo(() => value.map(file => ({ file, url: /^image\/(png|jpeg|webp|gif)$/.test(file.type) ? URL.createObjectURL(file) : '' })), [value]);
  useEffect(() => () => previews.forEach(item => { if (item.url) URL.revokeObjectURL(item.url); }), [previews]);
  const add = (files: File[]) => {
    if (disabled) return; setError('');
    const rules = accept.split(',').map(rule => rule.trim().toLowerCase()).filter(Boolean);
    for (const file of files) {
      if (file.size > maxSizeMB * 1024 * 1024) { setError(`${file.name} 超过 ${maxSizeMB} MB`); return; }
      if (rules.length && !rules.some(rule => rule.startsWith('.') ? file.name.toLowerCase().endsWith(rule) : rule.endsWith('/*') ? file.type.startsWith(rule.slice(0, -1)) : file.type === rule)) { setError(`${file.name} 的文件类型不支持`); return; }
    }
    const next = [...value]; for (const file of files) if (!next.some(existing => existing.name === file.name && existing.size === file.size && existing.lastModified === file.lastModified)) next.push(file);
    if (next.length > maxFiles) { setError(`最多选择 ${maxFiles} 个文件`); return; } onChange(next);
  };
  return <div className="ui-file-upload"><input hidden ref={input} type="file" aria-label={label} accept={accept} multiple={maxFiles > 1} disabled={disabled} onChange={event => { add(Array.from(event.target.files ?? [])); event.target.value = ''; }} /><div className={'ui-dropzone ' + (drag ? 'dragging' : '')} onDragOver={event => { event.preventDefault(); if (!disabled) setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={event => { event.preventDefault(); setDrag(false); add(Array.from(event.dataTransfer.files)); }}><Upload size={24} /><Button disabled={disabled} onClick={() => input.current?.click()}>选择文件</Button><span>支持拖入 · 最多 {maxFiles} 个 · 每个 {maxSizeMB} MB</span></div>{error && <p className="ui-field-error" role="alert">{error}</p>}<ul className="ui-file-list">{previews.map(({ file, url }, index) => <li key={file.name + file.lastModified}>{url && <img alt={file.name + '预览'} src={url} />}<span>{file.name}<small>{Math.ceil(file.size / 1024)} KB</small></span><Button size="sm" disabled={disabled} aria-label={'移除文件 ' + file.name} onClick={() => onChange(value.filter((_, i) => i !== index))}><X size={13} /></Button></li>)}</ul></div>;
}
