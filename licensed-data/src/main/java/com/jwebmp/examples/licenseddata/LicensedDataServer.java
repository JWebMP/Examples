package com.jwebmp.examples.licenseddata;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;

public final class LicensedDataServer {
    private static final Map<String, String> RESOURCES = Map.of(
            "/", "index.html", "/app.js", "app.js", "/models.json", "models.json");

    private static Map<String, Path> vendorFiles(Path modules) throws IOException {
        Map<String, Path> files = new HashMap<>();
        files.put("/vendor/grid.js", modules.resolve("ag-grid-enterprise/dist/ag-grid-enterprise.min.js"));
        files.put("/vendor/charts.js", modules.resolve("ag-charts-enterprise/dist/umd/ag-charts-enterprise.min.js"));
        for (String name : new String[]{"core", "premium-common", "resource", "scrollgrid", "timeline", "resource-timeline"}) {
            files.put("/vendor/" + name + ".js", modules.resolve("@fullcalendar/" + name + "/index.global.min.js"));
        }
        for (Path file : files.values()) {
            if (!Files.isRegularFile(file)) throw new IOException("Missing vendor asset: " + file.getFileName());
        }
        return Map.copyOf(files);
    }

    private static void serve(HttpExchange request, Map<String, Path> vendor) throws IOException {
        try (request) {
            if (!request.getRequestMethod().equals("GET")) {
                request.getResponseHeaders().set("Allow", "GET");
                request.sendResponseHeaders(405, -1);
                return;
            }
            String route = request.getRequestURI().getPath();
            String name = RESOURCES.get(route);
            Path file = vendor.get(route);
            if (name == null && file == null) {
                request.sendResponseHeaders(404, -1);
                return;
            }
            try (InputStream data = file == null ? LicensedDataServer.class.getResourceAsStream("/ordering/" + name)
                    : Files.newInputStream(file)) {
                if (data == null) throw new IOException("Missing packaged resource: " + name);
                String type = route.equals("/") ? "text/html; charset=utf-8" :
                        route.endsWith(".json") ? "application/json" : "text/javascript";
                request.getResponseHeaders().set("Content-Type", type);
                request.getResponseHeaders().set("Cache-Control", "no-store");
                request.sendResponseHeaders(200, 0);
                data.transferTo(request.getResponseBody());
            }
        }
    }

    public static void main(String[] args) throws IOException {
        if (args.length != 1) throw new IllegalArgumentException("Pass the licensed node_modules directory");
        var files = vendorFiles(Path.of(args[0]));
        var server = HttpServer.create(new InetSocketAddress(InetAddress.getByName("127.0.0.1"), 0), 0);
        server.createContext("/", request -> serve(request, files));
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            server.stop(0);
            System.out.println("Licensed data server stopped");
        }));
        server.start();
        System.out.println("Licensed data server started successfully on port " + server.getAddress().getPort());
    }
}
