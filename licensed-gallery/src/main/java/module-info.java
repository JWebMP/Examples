module com.jwebmp.examples.gallery {
    requires com.guicedee.guicedinjection;
    requires jdk.httpserver;
    requires com.guicedee.nativeimage;
    requires com.jwebmp.webawesomepro;
    requires com.jwebmp.plugins.fontawesome5pro;
    opens com.jwebmp.examples.gallery to com.google.guice;
    provides com.guicedee.client.services.IGuiceDiscovery with com.jwebmp.examples.gallery.Gallery;
    provides com.guicedee.nativeimage.GuiceNativeConfiguration with com.jwebmp.examples.gallery.Gallery.NativeConfiguration;
}
