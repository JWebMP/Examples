package com.jwebmp.examples.product;

import com.jwebmp.java.generator.JavaExportFiles;
import com.jwebmp.java.generator.client.JavaExportOptions;
import com.jwebmp.java.generator.client.JavaExportResult;
import com.jwebmp.java.generator.client.JavaSourceExporter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.ServiceLoader;

public final class ProductExport {
    private ProductExport() {}

    public static JavaExportResult notebook() throws IOException {
        try (var fixture = ProductExport.class.getResourceAsStream("/notebook.json")) {
            if (fixture == null) throw new IOException("Missing notebook.json");
            var exporter = ServiceLoader.load(JavaSourceExporter.class).findFirst().orElseThrow();
            var options = JavaExportOptions.defaults("com.jwebmp.examples.catalog.generated", "NotebookCard");
            return exporter.exportJson(new String(fixture.readAllBytes(), StandardCharsets.UTF_8), options);
        }
    }

    public static void main(String[] args) throws IOException {
        if (args.length != 1) throw new IllegalArgumentException("Pass the generated Java source directory");
        JavaExportFiles.write(notebook(), Path.of(args[0]), JavaExportFiles.ExistingFiles.OVERWRITE);
    }
}
