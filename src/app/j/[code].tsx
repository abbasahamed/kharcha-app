import { Redirect, useLocalSearchParams } from 'expo-router';
import { cleanCode } from '../../lib/codes';
import { useApp } from '../../store';
import { invite } from '../../trips/invite';

/** Deep link from a QR / share link: kharcha://j/CODE (or https://kharcha-topaz.vercel.app/j/CODE). */
export default function JoinLink() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const onboarded = useApp((s) => s.onboarded);
  if (!onboarded) {
    // New here: they come back to the trip after Setup.
    invite.keep(cleanCode(code ?? ''));
    return <Redirect href="/welcome" />;
  }
  return <Redirect href={{ pathname: '/trip/join', params: { code: cleanCode(code ?? '') } }} />;
}
