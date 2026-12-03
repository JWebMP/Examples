module com.jwebmp.examples.product {
    requires com.jwebmp.java.generator;
    uses com.jwebmp.java.generator.client.JavaSourceExporter;
    exports com.jwebmp.examples.product;
    opens com.jwebmp.examples.product;
}
