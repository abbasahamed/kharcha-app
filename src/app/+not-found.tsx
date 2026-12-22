import { Redirect } from 'expo-router';

/** An address this version doesn't know (an old or mistyped link) opens the app from the start. */
export default function NotFound() {
  return <Redirect href="/" />;
}
