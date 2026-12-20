package es.huellitas.vocab;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import java.util.Random;

public class WordWidget extends AppWidgetProvider {
    public void onUpdate(Context context,AppWidgetManager manager,int[] ids) {
        update(context);
    }

    static String pick(Context context) {
        String[] words=context.getSharedPreferences("widget",0)
            .getString("list","VocPuppy · Practice with Milo").split("\n");
        return words[new Random().nextInt(words.length)];
    }

    static void update(Context context) {
        RemoteViews view=new RemoteViews(context.getPackageName(),android.R.layout.simple_list_item_1);
        view.setTextViewText(android.R.id.text1,pick(context));
        view.setTextColor(android.R.id.text1,0xff39262c);
        view.setInt(android.R.id.text1,"setBackgroundColor",0xffffe6db);
        view.setInt(android.R.id.text1,"setGravity",17);
        PendingIntent open=PendingIntent.getActivity(context,9,new Intent(context,MainActivity.class),0x04000000);
        view.setOnClickPendingIntent(android.R.id.text1,open);
        AppWidgetManager.getInstance(context).updateAppWidget(new ComponentName(context,WordWidget.class),view);
    }
}
