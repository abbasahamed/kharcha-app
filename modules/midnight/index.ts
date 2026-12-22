import { requireOptionalNativeModule } from 'expo';

const Midnight = requireOptionalNativeModule<{ schedule(): void }>('KharchaMidnight');

/** Asks Android to redraw the widgets just after the next midnight ("Today" changes then). */
export const scheduleMidnightRefresh = () => Midnight?.schedule();
