/** Reads the nested array returned by Google's translate endpoint. */
export function parseGoogle(data: unknown): string {
  const segments = Array.isArray(data) ? data[0] : null;
  if (!Array.isArray(segments)) throw new Error('Dịch vụ dịch trả về dữ liệu lạ.');
  return segments.map((s) => (Array.isArray(s) && typeof s[0] === 'string' ? s[0] : '')).join('');
}

/** Groups short texts into requests: one line each, within the size the service accepts. */
export function packLines(texts: string[], maxChars = 1800, maxLines = 40): string[][] {
  const groups: string[][] = [];
  let size = 0;
  for (const text of texts) {
    const last = groups.at(-1);
    if (last && last.length < maxLines && size + text.length < maxChars) { last.push(text); size += text.length; }
    else { groups.push([text]); size = text.length; }
  }
  return groups;
}
/** Splits the answer back into lines, or returns null when they no longer match one to one. */
export function unpackLines(answer: string, count: number): string[] | null {
  const lines = answer.split('\n').map((line) => line.trim());
  return lines.length === count && lines.every(Boolean) ? lines : null;
}
