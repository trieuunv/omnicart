import { continuesPrice, findPrices } from '../shared/money';
import { SKIP } from './selectors';

const ATTR = 'data-omnicart';
/** Holds the label a holder was given, even when it had to be shortened or moved to a tooltip. */
const KEY = 'data-omnicart-for';
/** Marks text next to a price, such as the sales count, that is narrowed so the label fits. */
const YIELD = 'data-omnicart-yield';
const START = /[¥￥]|\d\s*万?元起?\s*$/;

export interface Label { full: string; short: string }
interface Job { holder: HTMLElement; label: Label; around: { el: Element; width: number; height: number }[] }

/** Writes the converted price next to each price under `root`. `convert` returns empty labels to show nothing. */
export function annotate(root: Element, convert: (cny: number) => Label) {
  const kept = new Set<Element>();
  const jobs: Job[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode() as Text | null;
  while (node) {
    if (!START.test(node.data) || !node.parentElement || node.parentElement.closest(SKIP)) { node = walker.nextNode() as Text | null; continue; }
    let text = node.data;
    let holder = node.parentElement;
    const top = node.parentElement.parentElement?.parentElement ?? root;
    let next = walker.nextNode() as Text | null;
    while (next && top.contains(next) && !/[¥￥]/.test(next.data) && continuesPrice(text, next.data)) {
      if (next.data.trim()) { text += next.data.trim(); holder = next.parentElement!; }
      next = walker.nextNode() as Text | null;
    }
    const labels = findPrices(text).slice(0, 4).map(convert).filter((l) => l.full);
    if (labels.length) {
      // Several prices in one text get one currency each, or the line gets too long.
      const label = labels.length > 1 ? { full: labels.map((l) => l.full.split(' | ')[0]).join('; '), short: labels.map((l) => l.short).join('; ') } : labels[0]!;
      kept.add(holder);
      if (holder.getAttribute(KEY) !== label.full) jobs.push({ holder, label, around: [] });
    }
    node = next;
  }
  for (const old of root.querySelectorAll(`[${KEY}]`)) if (!kept.has(old)) clear(old);
  fit(jobs);
}

/** How many levels up two labels count as sharing a box, such as one product card. */
const SHARED_LEVELS = 3;

/**
 * Price boxes are often just wide enough for the original price. Reads and writes are kept apart so that the
 * page is laid out a few times at most: full label, then the short one where it did not fit, then a tooltip.
 *
 * Labels that share a box, such as the price and the discount line of one card, are placed in turns with the
 * largest price first. Otherwise a discount line that runs out of room would also push the price label out.
 */
function fit(jobs: Job[]) {
  for (const { holder } of jobs) clear(holder);
  const size = new Map<Job, number>();
  for (const job of jobs) {
    let el: Element | null = job.holder;
    for (let i = 0; el && el !== document.body && i < 5; i++, el = el.parentElement) {
      job.around.push({ el, width: Math.max(el.clientWidth, el.scrollWidth), height: Math.max(el.clientHeight, el.scrollHeight) });
    }
    size.set(job, parseFloat(getComputedStyle(job.holder).fontSize) || 0);
  }
  const overflows = ({ around }: Job) => around.some(({ el, width, height }) =>
    (el.scrollWidth > el.clientWidth + 1 && el.scrollWidth > width + 1) || (el.scrollHeight > el.clientHeight + 4 && el.scrollHeight > height + 4));

  // Each round takes at most one label from every shared box.
  const rounds: Job[][] = [];
  const boxes = (job: Job) => job.around.slice(0, SHARED_LEVELS).map((a) => a.el);
  for (const job of [...jobs].sort((a, b) => size.get(b)! - size.get(a)!)) {
    const mine = boxes(job);
    const round = rounds.find((r) => !r.some((other) => boxes(other).some((el) => mine.includes(el))));
    if (round) round.push(job); else rounds.push([job]);
  }
  for (const round of rounds) {
    for (const { holder, label } of round) { holder.setAttribute(KEY, label.full); holder.setAttribute(ATTR, label.full); }
    const tight = round.filter(overflows);
    for (const { holder, label } of tight) holder.setAttribute(ATTR, label.short);
    // The price matters more than what shares its line, so that text is cut short with an ellipsis first.
    const crowded = tight.filter(overflows);
    for (const { holder } of crowded) for (const el of neighbours(holder)) el.setAttribute(YIELD, '');
    for (const job of crowded.filter(overflows)) {
      for (const el of neighbours(job.holder)) el.removeAttribute(YIELD);
      if (!job.holder.title) job.holder.title = job.label.full;
    }
  }
}
/** Text after the price on the same line, such as "1000+ đã mua". Never other prices or pictures. */
function neighbours(holder: Element): Element[] {
  const line = holder.parentElement;
  if (!line || line === document.body) return [];
  const after = [...line.children].slice([...line.children].indexOf(holder) + 1);
  return after.filter((el) => el.textContent!.trim() && !/[¥￥]/.test(el.textContent!) && !el.querySelector('img, svg, video'));
}

function clear(holder: Element) {
  for (const el of neighbours(holder)) el.removeAttribute(YIELD);
  if (holder instanceof HTMLElement && holder.title && holder.title === holder.getAttribute(KEY)) holder.removeAttribute('title');
  holder.removeAttribute(ATTR);
  holder.removeAttribute(KEY);
}
export const clearPrices = () => document.querySelectorAll(`[${KEY}]`).forEach(clear);
