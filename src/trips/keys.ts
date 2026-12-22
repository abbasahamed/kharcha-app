import { secret } from '../lib/secret';

/** A private key per trip, kept in secure storage. It lets this phone back into its trips after logging in or out. */
const name = (tripId: string) => `kharcha-trip-${tripId}`;
export const tripKeys = {
  get: (tripId: string) => secret.getItem(name(tripId)),
  set: (tripId: string, key: string) => secret.setItem(name(tripId), key),
  drop: (tripId: string) => secret.removeItem(name(tripId)),
};
