package es.huellitas.vocab;

import android.app.*;
import android.content.*;

public class Reminder extends BroadcastReceiver {
    public void onReceive(Context context, Intent i) {
        NotificationManager m=(NotificationManager)context.getSystemService("notification");
        if (!m.areNotificationsEnabled()) return;
        m.createNotificationChannel(new NotificationChannel("study","Study",3));
        PendingIntent open=PendingIntent.getActivity(context,9,new Intent(context,MainActivity.class),0x04000000);
        Notification.Builder b=new Notification.Builder(context,"study");
        b.setSmallIcon(17301659);
        b.setColor(0xff5aa9e6);
        b.setContentTitle("VocPuppy");
        b.setContentText(WordWidget.pick(context));
        b.setContentIntent(open);
        b.setAutoCancel(true);
        m.notify(9,b.build());
    }
}
