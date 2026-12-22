import { Redirect } from 'expo-router';
import { syncState } from '../account/store';
import { useApp } from '../store';

export default function Index() {
  const onboarded = useApp((s) => s.onboarded);
  return <Redirect href={onboarded ? '/home' : syncState.value.owner ? '/setup' : '/welcome'} />;
}
