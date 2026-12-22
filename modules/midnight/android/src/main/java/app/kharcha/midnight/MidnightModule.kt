package app.kharcha.midnight

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.Calendar

class MidnightModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("KharchaMidnight")

    Function("schedule") {
      appContext.reactContext?.let { MidnightReceiver.schedule(it.applicationContext) }
      Unit
    }
  }
}

/** Redraws every widget of this app, then books the next midnight. */
class MidnightReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val manager = AppWidgetManager.getInstance(context)
    val mine = manager.installedProviders.filter { it.provider.packageName == context.packageName }
    var any = false
    for (info in mine) {
      val ids = manager.getAppWidgetIds(info.provider)
      if (ids.isEmpty()) continue
      any = true
      context.sendBroadcast(
        Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
          .setComponent(info.provider)
          .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
      )
    }
    // No widgets on the home screen: stop. Adding one books the alarm again.
    if (any) schedule(context)
  }

  companion object {
    fun schedule(context: Context) {
      val next = Calendar.getInstance().apply {
        add(Calendar.DAY_OF_YEAR, 1)
        set(Calendar.HOUR_OF_DAY, 0)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 5)
        set(Calendar.MILLISECOND, 0)
      }
      val pending = PendingIntent.getBroadcast(
        context,
        0,
        Intent(context, MidnightReceiver::class.java),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      // Inexact on purpose: needs no special permission, and doesn't wake a sleeping phone.
      context.getSystemService(AlarmManager::class.java)
        .setWindow(AlarmManager.RTC, next.timeInMillis, 10 * 60 * 1000L, pending)
    }
  }
}
