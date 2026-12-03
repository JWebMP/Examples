package com.jwebmp.examples.showcase;

import com.guicedee.vertx.web.spi.VertxRouterConfigurator;
import io.vertx.core.buffer.Buffer;
import io.vertx.ext.web.Router;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.HashMap;
import java.util.Map;

public final class ShowcaseRoutes implements VertxRouterConfigurator<ShowcaseRoutes> {
    @Override public Router builder(Router router) {
        if (Boolean.getBoolean("showcase.generating")) return router;
        var assets = new HashMap<String, Buffer>();
        Map<String, String> types = Map.of("html", "text/html", "js", "text/javascript", "css", "text/css",
                "json", "application/json", "woff", "font/woff", "woff2", "font/woff2", "ttf", "font/ttf",
                "svg", "image/svg+xml", "png", "image/png", "eot", "application/octet-stream");
        try (var manifest = getClass().getResourceAsStream("/showcase/assets.txt")) {
            for (String name : new String(manifest.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8).lines().toList()) {
                try (var asset = getClass().getResourceAsStream("/showcase/" + name)) {
                    assets.put(name, Buffer.buffer(asset.readAllBytes()));
                }
            }
        } catch (IOException error) { throw new UncheckedIOException(error); }
        router.post("/showcase/identity").consumes("application/json").handler(StorageIdentity::reply);
        router.getWithRegex("^/showcase$").handler(ctx -> ctx.redirect("/showcase/"));
        router.get("/showcase/*").handler(ctx -> {
            String name = ctx.request().path().substring("/showcase/".length());
            if (name.isEmpty()) name = "index.html";
            Buffer data = assets.get(name);
            if (data == null) { ctx.response().setStatusCode(404).end(); return; }
            String extension = name.substring(name.lastIndexOf('.') + 1);
            ctx.response().putHeader("content-type", types.getOrDefault(extension, "application/octet-stream")).end(data);
        });
        return router;
    }
}
