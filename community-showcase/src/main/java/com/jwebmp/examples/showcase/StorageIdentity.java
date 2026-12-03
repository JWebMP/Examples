package com.jwebmp.examples.showcase;

import com.google.inject.Key;
import com.google.inject.name.Names;
import com.guicedee.client.IGuiceContext;
import com.guicedee.client.scopes.CallScoper;
import com.jwebmp.core.base.ajax.AjaxCall;
import io.vertx.core.json.JsonObject;
import io.vertx.ext.web.RoutingContext;
import java.util.UUID;
import static com.jwebmp.interception.services.StaticStrings.*;

final class StorageIdentity {
    static void reply(RoutingContext context) {
        var scope = IGuiceContext.get(CallScoper.class);
        scope.enter();
        try {
            var body = context.body().asJsonObject();
            if (body == null) { context.response().setStatusCode(400).end(); return; }
            var device = UUID.fromString(body.getString("device", ""));
            var tab = UUID.fromString(body.getString("tab", ""));
            var call = IGuiceContext.get(AjaxCall.class);
            call.getLocalStorage().put(LOCAL_STORAGE_PARAMETER_KEY, device.toString());
            call.getSessionStorage().put(SESSION_STORAGE_PARAMETER_KEY, tab.toString());
            context.json(new JsonObject().put("device", injectedId("localstorage")).put("tab", injectedId("sessionstorage")));
        } catch (IllegalArgumentException malformed) {
            context.response().setStatusCode(400).end();
        } finally {
            scope.exit();
        }
    }

    private static String injectedId(String name) {
        return IGuiceContext.get(Key.get(UUID.class, Names.named(name))).toString();
    }
}
