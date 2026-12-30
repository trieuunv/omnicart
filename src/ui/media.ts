import { zipSync } from 'fflate';
import { saveFile } from './components/controls';

const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' };
const safeName = (text: string) => text.replace(/[\\/:*?"<>|\u0000-\u001f~]+/g, ' ').replace(/\s+/g, ' ').replace(/^[.\s]+|[.\s]+$/g, '').slice(0, 60) || 'omnicart';

export interface MediaGroup { folder: string; files: { url: string; name?: string }[] }

/** Downloads pictures and packs them in one ZIP file, one folder per group. Returns how many could not be read. */
export async function savePictures(groups: MediaGroup[], name: string, onProgress: (done: number, total: number) => void): Promise<number> {
  const jobs = groups.flatMap((g) => g.files.map((file, i) => ({ ...file, path: `${g.folder}/${String(i + 1).padStart(2, '0')}${file.name ? ` ${safeName(file.name)}` : ''}` })));
  const total = jobs.length;
  const files: Record<string, Uint8Array<ArrayBuffer>> = {};
  let done = 0;
  let failed = 0;
  const work = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      try {
        const response = await fetch(job.url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
        const ext = TYPES[response.headers.get('content-type')?.split(';')[0] ?? ''];
        if (!response.ok || !ext) throw new Error('not an image');
        files[`${job.path}.${ext}`] = new Uint8Array(await response.arrayBuffer());
      } catch {
        failed++;
      }
      onProgress(++done, total);
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  if (!Object.keys(files).length) throw new Error('Không tải được ảnh nào. Kiểm tra mạng rồi thử lại.');
  saveFile(new Uint8Array(zipSync(files, { level: 0 })), `${safeName(name)}.zip`, 'application/zip');
  return failed;
}
export async function saveVideos(urls: string[], name: string): Promise<void> {
  for (const [i, url] of urls.entries()) await chrome.downloads.download({ url, filename: `OmniCart/${safeName(name)}_${i + 1}.mp4` });
}
