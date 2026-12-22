// Lets `node --test` load the app's TypeScript logic: resolves extensionless imports and stubs react-native.
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

const STUB =
  'data:text/javascript,' +
  encodeURIComponent('export const Dimensions={get:()=>({width:390,height:844})};export const Platform={OS:"android",select:(o)=>o.android??o.default};');

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === 'react-native') return { url: STUB, shortCircuit: true };
    if (spec.startsWith('.') && ctx.parentURL?.startsWith('file:')) {
      const url = new URL(spec + '.ts', ctx.parentURL);
      if (existsSync(fileURLToPath(url))) return { url: url.href, format: 'module-typescript', shortCircuit: true };
    }
    return next(spec, ctx);
  },
});
