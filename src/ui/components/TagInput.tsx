import { useId, useRef, useState } from 'react';
import { Menu, type Option } from './Select';

const split = (text: string) => [...new Set(text.split(',').map((t) => t.trim()).filter(Boolean))];

/** Comma-separated tags. Tags already in use are suggested for the one being typed. */
export function TagInput({ value, known, onSave }: { value: string[]; known: string[]; onSave: (tags: string[]) => void }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(value.join(', '));
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const parts = text.split(',');
  const typing = parts.at(-1)!.trim().toLowerCase();
  const used = split(parts.slice(0, -1).join(','));
  const options: Option<string>[] = known.filter((t) => !used.includes(t) && t.toLowerCase() !== typing && t.toLowerCase().includes(typing)).slice(0, 8).map((t) => [t, t]);
  const shown = open && options.length > 0;

  const pick = (tag: string) => { setText(`${[...used, tag].join(', ')}, `); setActive(-1); };
  const save = () => {
    const tags = split(text).slice(0, 10);
    setOpen(false);
    setText(tags.join(', '));
    onSave(tags);
  };

  return (
    <>
      <input
        ref={input} className="field w-full" aria-label="Nhãn" placeholder="Nhãn, cách nhau bằng dấu phẩy" autoComplete="off" value={text}
        role="combobox" aria-autocomplete="list" aria-expanded={shown} aria-controls={shown ? id : undefined} aria-activedescendant={shown && active >= 0 ? `${id}-${active}` : undefined}
        onFocus={() => setOpen(true)} onBlur={save} onChange={(e) => { setText(e.target.value); setOpen(true); setActive(-1); }}
        onKeyDown={(e) => {
          if (!shown || e.nativeEvent.isComposing) return;
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.min(active + 1, options.length - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(active - 1, -1)); }
          else if (e.key === 'Enter' && options[active]) { e.preventDefault(); pick(options[active][0]); }
          else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
        }}
      />
      {shown && <Menu id={id} label="Nhãn đã dùng" anchor={input} options={options} active={active} onActive={setActive} onPick={pick} />}
    </>
  );
}
