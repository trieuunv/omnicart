import type { ReactNode } from 'react';

export function Switch({ checked, onChange, label, detail }: {
  checked: boolean; onChange: (checked: boolean) => void; label: string; detail?: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 py-2">
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{label}</span>
        {detail && <span className="block text-xs text-muted">{detail}</span>}
      </span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden className="relative h-[18px] w-8 shrink-0 rounded-full bg-muted/50 transition-colors after:absolute after:top-0.5 after:left-0.5 after:size-3.5 after:rounded-full after:bg-surface after:transition-transform peer-checked:bg-accent peer-checked:after:translate-x-3.5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent" />
    </label>
  );
}

export function Section({ id, title, note, children }: { id: string; title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 border-t border-line py-7 first:border-0 first:pt-0">
      <h2 className="text-lg font-semibold">{title}</h2>
      {note && <p className="mt-0.5 max-w-[68ch] text-muted">{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function Page({ name, sections, children }: { name: string; sections: Record<string, string>; children: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[940px] gap-12 px-8 py-10">
      <nav className="sticky top-10 hidden w-40 shrink-0 self-start md:block" aria-label="Mục cài đặt">
        <h1 className="mb-4 text-xl font-semibold">{name}</h1>
        {Object.entries(sections).map(([id, title]) => (
          <a key={id} href={`#${id}`} className="-mx-2 block rounded-md px-2 py-1.5 text-base text-muted hover:bg-raise hover:text-ink">{title}</a>
        ))}
      </nav>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="px-4 py-8">
      <p className="text-base font-semibold">{title}</p>
      <div className="mt-1 max-w-[46ch] text-muted">{children}</div>
    </div>
  );
}

export function saveFile(content: string | Uint8Array<ArrayBuffer>, filename: string, type: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
