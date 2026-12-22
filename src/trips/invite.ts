import { kv } from '../lib/kv';

/** An invite opened by someone who hasn't set up Kharcha yet, kept until they finish. */
const KEY = 'kharcha-invite';
export const invite = {
  keep: (code: string) => kv.set(KEY, code),
  peek: () => kv.get(KEY) || undefined,
  take() {
    const code = this.peek();
    if (code) kv.remove(KEY);
    return code;
  },
};
