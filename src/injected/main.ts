import { isInteresting } from '../shared/extract';
import { BRIDGE } from '../shared/messages';

// Runs in the page's own JavaScript world, before any site script. It only copies answers the page receives anyway.

function publish(body: unknown) {
  try {
    if (body && typeof body === 'object' && isInteresting(body)) window.postMessage({ channel: BRIDGE, body: JSON.parse(JSON.stringify(body)) }, location.origin);
  } catch {
    // Not plain data.
  }
}
const isApi = (url: string) => /\/h5\/mtop\./i.test(url);

const nativeFetch = window.fetch;
window.fetch = function (this: unknown, ...args: Parameters<typeof fetch>) {
  const result = Reflect.apply(nativeFetch, this ?? window, args) as Promise<Response>;
  const input = args[0];
  if (isApi(typeof input === 'string' ? input : input instanceof URL ? input.href : input?.url ?? '')) {
    result.then((response) => response.clone().json()).then(publish).catch(() => undefined);
  }
  return result;
};

const watched = new WeakSet<XMLHttpRequest>();
const nativeOpen = XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, ...args: any[]) {
  if (isApi(String(args[1]))) {
    if (!watched.has(this)) {
      this.addEventListener('load', () => {
        try {
          if (this.responseType === 'json') publish(this.response);
          else if (this.responseType === '' || this.responseType === 'text') publish(JSON.parse(this.responseText));
        } catch {
          // Not JSON.
        }
      });
    }
    watched.add(this);
  }
  return Reflect.apply(nativeOpen, this, args);
} as typeof nativeOpen;

/* JSONP: the page adds a <script> whose answer calls a global function. The observer runs before the script can load. */
type Callback = ((...args: unknown[]) => unknown) & { omnicart?: true };
function wrapCallback(script: HTMLScriptElement) {
  if (!isApi(script.src)) return;
  const name = new URL(script.src).searchParams.get('callback') ?? '';
  const globals = window as unknown as Record<string, Callback | undefined>;
  const native = globals[name];
  if (!/^\w+$/.test(name) || typeof native !== 'function' || native.omnicart) return;
  const wrapped: Callback = function (this: unknown, ...args) {
    publish(args[0]);
    return Reflect.apply(native, this, args);
  };
  wrapped.omnicart = true;
  globals[name] = wrapped;
}
new MutationObserver((records) => {
  for (const record of records) for (const node of record.addedNodes) if (node instanceof HTMLScriptElement) wrapCallback(node);
}).observe(document, { childList: true, subtree: true });

/* Data rendered into the page by the server. */
let sent: unknown = null;
const publishBuiltIn = () => {
  const context = (window as unknown as { __ICE_APP_CONTEXT__?: { loaderData?: unknown } }).__ICE_APP_CONTEXT__;
  const data = context?.loaderData ?? context;
  if (data && data !== sent) publish((sent = data));
};
document.addEventListener('DOMContentLoaded', publishBuiltIn);
window.addEventListener('load', publishBuiltIn);
