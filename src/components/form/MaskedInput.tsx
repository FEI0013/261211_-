import type { InputHTMLAttributes } from 'react';
export function formatMask(raw: string, mask: string): string {
  const characters = raw.replace(/[^a-z0-9]/gi, '').split(''); let result = '';
  for (const token of mask) {
    if (!characters.length) break;
    const rule = token === '9' ? /\d/ : token === 'a' ? /[a-z]/i : token === '*' ? /[a-z0-9]/i : undefined;
    if (!rule) { result += token; continue; }
    let character = characters.shift(); while (character && !rule.test(character)) character = characters.shift();
    if (character) result += character; else break;
  }
  return result;
}
export function MaskedInput({ mask, value, onChange, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & { mask: string; value: string; onChange: (value: string) => void }) { return <input {...props} value={value} placeholder={props.placeholder ?? mask.replace(/9/g, '_')} onChange={event => onChange(formatMask(event.target.value, mask))} />; }
