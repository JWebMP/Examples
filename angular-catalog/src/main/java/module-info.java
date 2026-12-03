open module com.jwebmp.examples.catalog {
    requires com.jwebmp.examples.product;
    requires com.jwebmp.java.generator.client;
    requires com.jwebmp.angular.forms;
    requires com.jwebmp.plugins.angular.material;
    requires com.jwebmp.angular.graphql;
    requires com.guicedee.nativeimage;
    requires com.graphqljava;
    provides com.guicedee.client.services.IGuiceDiscovery with com.jwebmp.examples.catalog.CatalogServer;
    provides com.guicedee.vertx.web.spi.VertxRouterConfigurator with com.jwebmp.examples.catalog.StockEndpoint, com.jwebmp.examples.catalog.ProductCardEndpoint;
    provides com.guicedee.nativeimage.GuiceNativeConfiguration with com.jwebmp.examples.catalog.CatalogServer.NativeConfiguration;
    exports com.jwebmp.examples.catalog;
}
