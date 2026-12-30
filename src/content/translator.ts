import { applyOwnTerms, convertJin, hasChinese, parseGlossary, translateOffline } from '../shared/glossary';
import { askWorker, errorText } from '../shared/messages';
import type { Settings } from '../shared/settings';
import { SKIP } from './selectors';

type Options = Pick<Settings, 'lang' | 'bilingual' | 'glossary'>;
const BILINGUAL_MAX = 60;

/** Replaces the text of Chinese text nodes, nearest to the screen first, and can put every one back. */
export class PageTranslator {
  on = false;
  private options: Options = { lang: 'vi', bilingual: false, glossary: '' };
  private own = new Map<string, string>();
  private done = new Map<Text, { source: string; shown: string }>();
  private pending = new Set<Text>();
  private asked = new Set<Text>();
  private pausedUntil = 0;
  private run = 0;

  constructor(private onError: (message: string) => void) {}

  start(options: Options) {
    if (this.on) this.stop();
    this.options = options;
    this.own = parseGlossary(options.glossary);
    this.on = true;
    this.pausedUntil = 0;
    this.scan(document.body);
  }
  stop() {
    this.on = false;
    this.run++;
    for (const [node, { source, shown }] of this.done) if (node.data === shown) node.data = source;
    this.done.clear();
    this.pending.clear();
    this.asked.clear();
  }
  scan(root: Node) {
    if (!this.on) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node: Node | null = root instanceof Text ? root : walker.nextNode();
    for (; node; node = walker.nextNode()) this.add(node as Text);
    this.flush();
  }
  private add(node: Text) {
    const before = this.done.get(node);
    if (before) {
      if (before.shown === node.data) return;
      this.done.delete(node); // The page wrote new text here.
    }
    if (hasChinese(node.data) && !node.parentElement?.closest(SKIP)) this.pending.add(node);
  }
  /** Handles the waiting texts that are on or near the screen. The rest wait for a scroll. */
  flush() {
    if (!this.on) return;
    const online: Text[] = [];
    for (const node of this.pending) {
      if (!node.isConnected || !hasChinese(node.data)) { this.pending.delete(node); continue; }
      if (!isNear(node.parentElement!)) continue;
      const offline = translateOffline(node.data, this.options.lang, this.own);
      if (offline) { this.pending.delete(node); this.write(node, offline); }
      else if (!this.asked.has(node) && Date.now() > this.pausedUntil) online.push(node);
    }
    if (online.length) void this.ask(online.slice(0, 200));
    for (const node of this.done.keys()) if (!node.isConnected) this.done.delete(node);
  }
  private async ask(nodes: Text[]) {
    const run = this.run;
    const sources = nodes.map((node) => node.data);
    for (const node of nodes) this.asked.add(node);
    try {
      const answers = await askWorker<string[]>({ type: 'translate', texts: sources.map((s) => convertJin(applyOwnTerms(s, this.own))), from: 'zh-CN', to: this.options.lang });
      if (run !== this.run) return;
      nodes.forEach((node, i) => {
        if (node.data !== sources[i] || !answers[i]) return;
        this.pending.delete(node);
        this.write(node, answers[i]!);
      });
    } catch (error) {
      if (run !== this.run) return;
      this.pausedUntil = Date.now() + 30_000;
      this.onError(errorText(error));
      return;
    } finally {
      if (run === this.run) for (const node of nodes) this.asked.delete(node);
    }
    this.flush();
  }
  private write(node: Text, translated: string) {
    const source = node.data;
    const [, before = '', middle = '', after = ''] = /^(\s*)([\s\S]*?)(\s*)$/.exec(source) ?? [];
    const text = this.options.bilingual && middle.length <= BILINGUAL_MAX && middle !== translated ? `${middle} / ${translated}` : translated;
    const shown = before + text + after;
    this.done.set(node, { source, shown });
    node.data = shown;
  }
}

function isNear(element: Element): boolean {
  const box = element.getBoundingClientRect();
  if (!box.width && !box.height) return false;
  return box.bottom > -innerHeight / 2 && box.top < innerHeight * 1.5;
}
