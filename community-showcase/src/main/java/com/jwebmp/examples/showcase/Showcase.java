package com.jwebmp.examples.showcase;

import com.guicedee.client.annotations.EnvironmentProperty;
import com.guicedee.client.annotations.GuiceOptions;
import com.guicedee.client.services.IGuiceDiscovery;
import com.guicedee.guicedinjection.GuiceApplication;
import java.util.Collection;
import java.util.List;

@GuiceOptions(discoveryMode = GuiceOptions.DiscoveryMode.SPI)
@EnvironmentProperty(name = "HTTP_ENABLED", value = "true")
@EnvironmentProperty(name = "HTTP_HOST", value = "127.0.0.1")
public final class Showcase implements IGuiceDiscovery<Showcase> {
    public static void main(String[] args) {
        GuiceApplication.run(Showcase.class);
    }

    @Override
    public Collection<Class<?>> classes() {
        return List.of(ShowcaseRoutes.class);
    }
}
