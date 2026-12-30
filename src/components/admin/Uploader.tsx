'use client';
import { useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, RotateCw, Star, Trash2 } from 'lucide-react';
import { ApiFail, call } from './api';
import { Photo } from '@/components/ui/Photo';

export interface Pic { mediaId: string; url: string; isPrimary?: boolean }
interface Pending { key: string; file: File; preview: string; error?: string }
const OK = ['image/jpeg', 'image/png', 'image/webp'];

/** Phone photos are often 8 to 15 MB. Shrink big ones in the browser so uploads are quick and pages stay light. */
async function shrink(file: File): Promise<File> {
  if (file.size < 1_500_000) return file;
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', 0.86));
    return blob && blob.type === 'image/webp' && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, '') + '.webp', { type: 'image/webp' }) : file;
  } catch { return file; }
}

export function Uploader({ label, pics, onChange, max = 1, primary = false, error, alt, onBusy }: { label: string; pics: Pic[]; onChange: (f: (p: Pic[]) => Pic[]) => void; max?: number; primary?: boolean; error?: string; alt: string; onBusy?: (d: number) => void }) {
  const [pending, setPending] = useState<Pending[]>([]);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null), id = useId();
  const drop = (key: string) => setPending((p) => p.filter((x) => { if (x.key === key) URL.revokeObjectURL(x.preview); return x.key !== key; }));

  const send = async (item: Pending) => {
    setPending((p) => p.map((x) => (x.key === item.key ? { ...x, error: undefined } : x)));
    onBusy?.(1);
    try {
      if (!OK.includes(item.file.type)) throw new ApiFail('Please choose a JPG, PNG or WebP photo.', 415);
      const small = await shrink(item.file);
      if (small.size > 10 * 1024 * 1024) throw new ApiFail('This photo is larger than 10 MB. Please choose a smaller one.', 413);
      const f = new FormData(); f.set('file', small); f.set('altText', alt);
      const m = await call<{ id: string; url: string }>('media', { method: 'POST', body: f });
      onChange((old) => (max === 1 ? [{ mediaId: m.id, url: m.url }] : [...old, { mediaId: m.id, url: m.url, isPrimary: primary && !old.some((o) => o.isPrimary) }].slice(0, max)));
      drop(item.key);
    } catch (e) { setPending((p) => p.map((x) => (x.key === item.key ? { ...x, error: (e as Error).message } : x))); }
    finally { onBusy?.(-1); }
  };
  const take = async (files: FileList | null) => {
    const list = Array.from(files || []).slice(0, max === 1 ? 1 : Math.max(0, max - pics.length)).map((file) => ({ key: crypto.randomUUID(), file, preview: URL.createObjectURL(file) }));
    setPending((p) => [...p, ...list]);
    for (const x of list) await send(x);
  };
  const move = (i: number, d: number) => onChange((p) => { const n = [...p]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; });
  const remove = (i: number) => onChange((p) => { const n = p.filter((_, k) => k !== i); if (primary && n.length && !n.some((x) => x.isPrimary)) n[0] = { ...n[0], isPrimary: true }; return n; });
  const b = 'grid h-11 w-11 place-items-center rounded-full text-navy hover:bg-navy-tint disabled:opacity-30';
  return (
    <div>
      <p id={id} className="mb-2 font-semibold text-navy">{label}</p>
      <div className="flex flex-wrap gap-4">
        {pics.map((p, i) => (
          <figure key={p.mediaId} data-testid="uploaded" className={max === 1 ? 'w-[150px]' : 'w-[180px]'}>
            <div className="relative"><Photo src={p.url} alt={`${label} ${i + 1}`} sizes="180px" className={`aspect-[4/5] rounded-[10px] ${p.isPrimary ? 'shadow-[0_0_0_3px_#f58220]' : ''}`} />{p.isPrimary && <span className="absolute left-2 top-2 rounded-full bg-saffron px-2.5 py-0.5 text-[.88rem] font-bold">Main</span>}</div>
            <figcaption className="mt-1 flex justify-between">
              {primary && <button type="button" className={b} disabled={p.isPrimary} onClick={() => onChange((all) => all.map((x, k) => ({ ...x, isPrimary: k === i })))} aria-label={`Make photo ${i + 1} the main photo`} title="Make main"><Star size={18} fill={p.isPrimary ? 'currentColor' : 'none'} /></button>}
              {max > 1 && <><button type="button" className={b} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move photo ${i + 1} earlier`}><ArrowLeft size={18} /></button><button type="button" className={b} disabled={i === pics.length - 1} onClick={() => move(i, 1)} aria-label={`Move photo ${i + 1} later`}><ArrowRight size={18} /></button></>}
              <button type="button" className={`${b} !text-sindoor`} onClick={() => remove(i)} aria-label={`Remove photo ${i + 1}`} title="Remove"><Trash2 size={18} /></button>
            </figcaption>
          </figure>
        ))}
        {pending.map((p) => (
          <div key={p.key} className="w-[180px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.preview} alt="" className={`aspect-[4/5] w-full rounded-[10px] bg-khadi object-cover ${p.error ? 'opacity-40' : 'opacity-70'}`} />
            {p.error ? <div role="alert"><p className="mt-2 text-[.95rem] font-semibold text-sindoor">{p.error}</p><div className="flex"><button type="button" className={b} aria-label="Try upload again" onClick={() => send(p)}><RotateCw size={18} /></button><button type="button" className={b} aria-label="Discard this photo" onClick={() => drop(p.key)}><Trash2 size={18} /></button></div></div> : <div role="status" aria-label="Uploading" className="thread-bar mt-2" />}
          </div>
        ))}
        {(pics.length < max || max === 1) && (
          <button type="button" aria-describedby={error ? `${id}-e` : undefined} aria-label={`${pics.length && max === 1 ? 'Replace' : 'Add'}: ${label}`} onClick={() => input.current?.click()} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}
            className={`grid min-h-[130px] w-[150px] place-content-center justify-items-center gap-2 self-start rounded-[10px] border-2 border-dashed px-3 py-6 text-center font-semibold text-navy ${error ? 'border-sindoor' : 'border-[#8587ab]'} ${over ? 'bg-saffron-tint' : 'hover:bg-saffron-tint'}`}><ImagePlus size={26} />{pics.length && max === 1 ? 'Replace photo' : 'Add photo'}</button>
        )}
      </div>
      <input ref={input} type="file" accept={OK.join(',')} multiple={max > 1} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => { take(e.target.files); e.target.value = ''; }} />
      {error && <p id={`${id}-e`} className="mt-2 font-semibold text-sindoor">{error}</p>}
    </div>
  );
}
