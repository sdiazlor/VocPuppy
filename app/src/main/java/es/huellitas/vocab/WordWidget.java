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
    // Older versions cached a list without consent. Never display that preference.
    static final String PREVIEWS = "optedInPreviews";
    public void onUpdate(Context context,AppWidgetManager manager,int[] ids) {
        update(context);
    }

    static boolean active(Context context) {
        return AppWidgetManager.getInstance(context)
            .getAppWidgetIds(new ComponentName(context,WordWidget.class)).length > 0;
    }

    @Override public void onDisabled(Context context) {
        if (context.getSharedPreferences("widget",Context.MODE_PRIVATE).getString("alarm","").isEmpty())
            context.getSharedPreferences("widget",Context.MODE_PRIVATE).edit().remove(PREVIEWS).apply();
    }

    static String pick(Context context) {
        String[] words=context.getSharedPreferences("widget",Context.MODE_PRIVATE)
            .getString(PREVIEWS,"Time to practice").split("\n");
        return words[new Random().nextInt(words.length)];
    }

    static void update(Context context) {
        RemoteViews view=new RemoteViews(context.getPackageName(),android.R.layout.simple_list_item_1);
        view.setTextViewText(android.R.id.text1,pick(context));
        view.setTextColor(android.R.id.text1,0xff102d49);
        view.setInt(android.R.id.text1,"setBackgroundColor",0xff7fc8f8);
        view.setInt(android.R.id.text1,"setGravity",17);
        PendingIntent open=PendingIntent.getActivity(context,9,new Intent(context,MainActivity.class),PendingIntent.FLAG_IMMUTABLE);
        view.setOnClickPendingIntent(android.R.id.text1,open);
        AppWidgetManager.getInstance(context).updateAppWidget(new ComponentName(context,WordWidget.class),view);
    }
}
