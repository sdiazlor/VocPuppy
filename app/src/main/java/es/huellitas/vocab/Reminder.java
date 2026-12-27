package es.huellitas.vocab;

import android.app.*;
import android.content.*;
import java.util.Calendar;

public class Reminder extends BroadcastReceiver {
    private static String time(Context context) {
        return context.getSharedPreferences("widget", Context.MODE_PRIVATE).getString("alarm","");
    }

    private static boolean enabled(Context context) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        NotificationChannel channel = manager.getNotificationChannel("study");
        return manager.areNotificationsEnabled() && (channel == null || channel.getImportance()!=NotificationManager.IMPORTANCE_NONE);
    }

    static String status(Context context) {
        if (time(context).isEmpty()) return "Reminders are off.";
        if (!enabled(context)) return "Notifications are blocked. Allow them in Android settings.";
        return "Daily reminder scheduled for " + time(context) + ".";
    }

    // One local-time alarm at a time keeps the chosen hour across daylight saving changes.
    static void schedule(Context context) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        PendingIntent alarm = PendingIntent.getBroadcast(context,21,new Intent(context,Reminder.class),
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        alarms.cancel(alarm);
        String time = time(context);
        if (time.isEmpty()) return;
        Calendar next = Calendar.getInstance();
        next.set(Calendar.HOUR_OF_DAY,Integer.parseInt(time.substring(0,2)));
        next.set(Calendar.MINUTE,Integer.parseInt(time.substring(3,5)));
        next.set(Calendar.SECOND,0);
        next.set(Calendar.MILLISECOND,0);
        if (next.getTimeInMillis()<=System.currentTimeMillis()) next.add(Calendar.DATE,1);
        alarms.set(AlarmManager.RTC_WAKEUP,next.getTimeInMillis(),alarm);
    }

    @Override public void onReceive(Context context, Intent intent) {
        if (Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) {
            context.getSharedPreferences("widget",Context.MODE_PRIVATE).edit().remove("list").apply();
            context.getSystemService(NotificationManager.class).cancel(9);
            WordWidget.update(context);
        }
        schedule(context);
        if (intent.getAction()!=null || time(context).isEmpty() || !enabled(context)) return;
        NotificationManager manager=context.getSystemService(NotificationManager.class);
        manager.createNotificationChannel(new NotificationChannel("study","Study",NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent open=PendingIntent.getActivity(context,9,new Intent(context,MainActivity.class),PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder builder=new Notification.Builder(context,"study")
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setColor(0xff5aa9e6).setContentTitle("VocPuppy")
            .setContentIntent(open).setAutoCancel(true)
            .setVisibility(Notification.VISIBILITY_PRIVATE);
        Notification generic=builder.setContentText("Time to practice").build();
        manager.notify(9,builder.setPublicVersion(generic).setContentText(WordWidget.pick(context)).build());
    }
}
