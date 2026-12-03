package com.jwebmp.examples.catalog;

import com.guicedee.client.annotations.EnvironmentProperty;
import com.guicedee.client.annotations.GuiceOptions;
import com.guicedee.client.services.IGuiceDiscovery;
import com.guicedee.guicedinjection.GuiceApplication;
import com.guicedee.nativeimage.GuiceNativeConfiguration;
import com.guicedee.nativeimage.GuiceNativeRegistration;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

@GuiceOptions(discoveryMode = GuiceOptions.DiscoveryMode.SPI)
@EnvironmentProperty(name = "HTTP_ENABLED", value = "true")
@EnvironmentProperty(name = "HTTP_HOST", value = "127.0.0.1")
@EnvironmentProperty(name = "BIND_JW_PAGES", value = "false")
public final class CatalogServer implements IGuiceDiscovery<CatalogServer> {
    public static void main(String[] args) {
        if (args.length != 1 || !Files.isRegularFile(Path.of(args[0], "webroot/catalog/dist/jwebmp/browser/index.html"))) {
            throw new IllegalArgumentException("Pass the directory containing the production webroot");
        }
        System.setProperty("jwebmp.outputDirectory", Path.of(args[0]).toAbsolutePath().toString());
        GuiceApplication.run(CatalogServer.class);
    }

    @Override
    public List<Class<?>> classes() {
        return List.of(CatalogApp.class, CatalogHome.class, NotebookPage.class, StockEndpoint.class, ProductCardEndpoint.class);
    }

    public static final class NativeConfiguration implements GuiceNativeConfiguration {
        @Override
        public void configure(GuiceNativeRegistration registration) {
            registration.reflect(CatalogServer.class, CatalogApp.class, CatalogHome.class, NotebookPage.class, StockEndpoint.class, ProductCardEndpoint.class);
        }
    }
}
