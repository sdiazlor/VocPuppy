package es.huellitas.vocab;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;

/** Device-only credentials, separate from the vocabulary database and exports. */
final class AssistantKeys {
    private static final String ALIAS = "VocPuppyAssistant";

    private static SecretKey key(boolean create) throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        if (!create || store.containsAlias(ALIAS)) return (SecretKey) store.getKey(ALIAS, null);
        KeyGenerator generator = KeyGenerator.getInstance("AES", "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(ALIAS,
            KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return generator.generateKey();
    }

    static String handle(Context context, String request) throws Exception {
        SharedPreferences prefs = context.getSharedPreferences("assistant", Context.MODE_PRIVATE);
        JSONObject data = new JSONObject(request);
        String action = data.getString("action");
        if ("current".equals(action)) return prefs.getString("current", "");
        if ("clearCurrent".equals(action)) return prefs.edit().remove("current").commit() ? "ok" : null;
        String provider = data.getString("provider");
        if (!"router".equals(provider) && !"gemini".equals(provider) &&
            !"gpt".equals(provider) && !"claude".equals(provider)) throw new IllegalArgumentException();
        if ("has".equals(action)) return prefs.contains(provider) ? "yes" : "";
        if ("remove".equals(action)) {
            SharedPreferences.Editor edit = prefs.edit().remove(provider);
            if (provider.equals(prefs.getString("current", ""))) edit.remove("current");
            return edit.commit() ? "ok" : null;
        }
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        if ("save".equals(action)) {
            cipher.init(Cipher.ENCRYPT_MODE, key(true));
            cipher.updateAAD(provider.getBytes("UTF-8"));
            byte[] encrypted = cipher.doFinal(data.getString("token").getBytes("UTF-8"));
            String record = Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP) + "." +
                Base64.encodeToString(encrypted, Base64.NO_WRAP);
            return prefs.edit().putString(provider, record).putString("current", provider).commit() ? "ok" : null;
        }
        if ("read".equals(action)) {
            String[] record = prefs.getString(provider, "").split("\\.");
            cipher.init(Cipher.DECRYPT_MODE, key(false),
                new GCMParameterSpec(128, Base64.decode(record[0], Base64.NO_WRAP)));
            cipher.updateAAD(provider.getBytes("UTF-8"));
            return new String(cipher.doFinal(Base64.decode(record[1], Base64.NO_WRAP)), "UTF-8");
        }
        throw new IllegalArgumentException();
    }
}
