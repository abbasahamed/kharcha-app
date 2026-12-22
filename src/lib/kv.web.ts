// Everything stays in this browser. Asking for persistence stops it being cleared when space runs low.
navigator.storage?.persist?.().catch(() => {});

let warned = false;

export const kv = {
  get: (k: string) => localStorage.getItem(k),
  set: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      if (!warned) window.alert('Kharcha couldn\u2019t save that. This browser is out of space or in private mode.');
      warned = true;
    }
  },
  remove: (k: string) => localStorage.removeItem(k),
};
