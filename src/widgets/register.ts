import { Platform } from 'react-native';
import { registerWidgetTaskHandler, requestWidgetUpdate } from 'react-native-android-widget';
import { scheduleMidnightRefresh } from '../../modules/midnight';
import { seedDemoIfRequested } from '../demo';
import { useApp } from '../store';
import { runWidgetAction } from './actions';
import { drawWidget, WIDGETS } from './views';

/** Redraws every Kharcha widget on the home screen from the current data. */
async function refreshAll() {
  await Promise.all(
    Object.keys(WIDGETS).map((widgetName) =>
      requestWidgetUpdate({ widgetName, renderWidget: (info) => drawWidget(info, useApp.getState()) }).catch(() => {}),
    ),
  );
}

/**
 * Called once from index.ts. The app and the widget taps run the same JS and the same
 * store, so whichever one changes the data, the other sees it.
 */
export function setUpWidgets() {
  if (Platform.OS !== 'android') return;
  seedDemoIfRequested();

  registerWidgetTaskHandler(async ({ widgetInfo, widgetAction, clickAction, clickActionData, renderWidget }) => {
    if (widgetAction === 'WIDGET_DELETED') return;
    scheduleMidnightRefresh();
    if (widgetAction === 'WIDGET_CLICK' && clickAction) await runWidgetAction(clickAction, clickActionData);
    else useApp.getState().rollBills();
    renderWidget(drawWidget(widgetInfo, useApp.getState()));
    // The app may be closed, so don't rely on the debounced refresh below: finish it before this task ends.
    if (widgetAction === 'WIDGET_CLICK') await refreshAll();
  });

  scheduleMidnightRefresh();
  let timer: ReturnType<typeof setTimeout> | undefined;
  useApp.subscribe(() => {
    clearTimeout(timer);
    timer = setTimeout(refreshAll, 250);
  });
}
