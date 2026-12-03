package com.jwebmp.examples.catalog;

import com.guicedee.vertx.web.spi.VertxRouterConfigurator;
import com.jwebmp.examples.catalog.generated.NotebookCard;
import com.jwebmp.examples.product.ProductExport;
import io.vertx.ext.web.Router;

public final class ProductCardEndpoint implements VertxRouterConfigurator<ProductCardEndpoint> {
    @Override
    public Router builder(Router router) {
        router.get("/generated/products/:sku").handler(context -> {
            if (!"notebook".equals(context.pathParam("sku"))) {
                context.response().setStatusCode(404).end();
                return;
            }
            context.response().putHeader("content-type", "text/html; charset=utf-8")
                    .end(NotebookCard.create().toTinyString());
        });
        router.get("/generated/source/NotebookCard.java").blockingHandler(context -> {
            try {
                context.response().putHeader("content-type", "text/plain; charset=utf-8")
                        .end(ProductExport.notebook().javaSource());
            } catch (Exception failure) {
                context.fail(failure);
            }
        });
        return router;
    }
}
