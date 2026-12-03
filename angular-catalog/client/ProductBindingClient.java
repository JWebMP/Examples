import com.guicedee.client.IGuiceContext;
import com.guicedee.guicedinjection.GuiceApplication;
import com.jwebmp.examples.catalog.generated.NotebookCard;
import com.jwebmp.examples.product.ProductExport;
import com.jwebmp.java.generator.client.JavaExportResult;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

public final class ProductBindingClient {
    private final URI base;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

    private ProductBindingClient(URI base) {
        this.base = base;
    }

    private String get(String path, int status) throws Exception {
        var request = HttpRequest.newBuilder(base.resolve(path)).timeout(Duration.ofSeconds(5)).GET().build();
        var response = http.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() != status) {
            throw new AssertionError(path + " returned " + response.statusCode() + ", expected " + status);
        }
        return response.body();
    }

    private void verify() throws Exception {
        JavaExportResult export = ProductExport.notebook();
        if (!export.javaSource().equals(get("/generated/source/NotebookCard.java", 200))) {
            throw new AssertionError("Server export differs from the local JavaSourceExporter result");
        }
        var card = NotebookCard.create();
        var sku = card.getAttributes().get("data-sku");
        if (!"notebook".equals(sku) || !card.toTinyString().equals(get("/generated/products/" + sku, 200))) {
            throw new AssertionError("The generated notebook binding differs from the served product");
        }
        get("/generated/products/missing", 404);
        System.out.println("Generated Java binding matched the served notebook, exporter source and missing-SKU status.");
    }

    public static void main(String[] args) throws Exception {
        GuiceApplication.run(ProductBindingClient.class);
        try {
            new ProductBindingClient(URI.create(args[0])).verify();
        } finally {
            IGuiceContext.instance().destroy();
        }
    }
}
