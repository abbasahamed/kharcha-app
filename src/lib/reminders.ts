import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router } from 'expo-router';
import { AppState } from 'react-native';
import { untouchedExamples, useApp } from '../store';
import { C } from '../theme';
import { planKey, planReminders } from './reminderPlan';

/** Bill reminders, made and kept on this phone. Nothing is sent to a server. */
export const canRemind = true;
const CHANNEL = 'bills';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

const allowed = async () => (await Notifications.getPermissionsAsync()).granted;

let last: string | undefined;
let queue: Promise<unknown> = Promise.resolve();
/** Makes the waiting reminders match the bills. Runs one at a time. */
function refresh() {
  queue = queue
    .then(async () => {
      const s = useApp.getState();
      const real = s.keptExamples ? s.bills : s.bills.filter((b) => !untouchedExamples(s.bills).includes(b));
      const plan = s.reminders && (await allowed()) ? planReminders(real, new Date(), s.hideAmounts) : [];
      const key = planKey(plan);
      if (key === last) return;
      await Notifications.cancelAllScheduledNotificationsAsync();
      for (const r of plan)
        await Notifications.scheduleNotificationAsync({
          identifier: r.id,
          content: { title: r.title, body: r.body, data: { screen: '/bills' } },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: CHANNEL },
        });
      last = key;
    })
    .catch(() => {});
  return queue;
}

/** Asks the phone's permission. False if the person said no. */
export async function turnOnReminders(): Promise<boolean> {
  // Android only asks once a channel exists.
  await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Bill reminders', importance: AndroidImportance.DEFAULT, lightColor: C.tomato });
  if (!(await allowed()) && !(await Notifications.requestPermissionsAsync()).granted) return false;
  useApp.getState().setReminders(true);
  return true;
}

let handled: string | undefined;
function openFrom(r: Notifications.NotificationResponse | null) {
  const id = r?.notification.request.identifier;
  if (!id || id === handled || r.notification.request.content.data?.screen !== '/bills') return;
  handled = id;
  Notifications.clearLastNotificationResponse();
  // A tap can start the app; give the first screen a moment to appear.
  setTimeout(() => useApp.getState().onboarded && router.navigate('/bills'), 300);
}

export function startReminders() {
  void refresh();
  openFrom(Notifications.getLastNotificationResponse());
  const tap = Notifications.addNotificationResponseReceivedListener((r) => {
    handled = undefined;
    openFrom(r);
  });
  const store = useApp.subscribe((s, was) => {
    if (s.bills !== was.bills || s.reminders !== was.reminders || s.hideAmounts !== was.hideAmounts || s.keptExamples !== was.keptExamples) void refresh();
  });
  const app = AppState.addEventListener('change', (s) => s === 'active' && void refresh());
  return () => {
    tap.remove();
    store();
    app.remove();
  };
}
