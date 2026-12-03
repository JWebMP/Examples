package com.jwebmp.examples.catalog;

import com.jwebmp.core.base.angular.client.annotations.angular.NgComponent;
import com.jwebmp.core.base.angular.client.annotations.references.NgImportModule;
import com.jwebmp.core.base.angular.client.annotations.references.NgImportReference;
import com.jwebmp.core.base.angular.client.services.interfaces.INgComponent;
import com.jwebmp.core.base.angular.services.RouterOutlet;
import com.jwebmp.core.base.html.DivSimple;
import com.jwebmp.core.base.html.Link;
import com.jwebmp.core.base.angular.client.annotations.boot.NgBootImportProvider;
import com.jwebmp.core.base.angular.client.annotations.boot.NgBootImportReference;

@NgBootImportReference(value = "provideHttpClient", reference = "@angular/common/http")
@NgBootImportReference(value = "provideApollo", reference = "apollo-angular")
@NgBootImportReference(value = "HttpLink", reference = "apollo-angular/http")
@NgBootImportReference(value = "InMemoryCache", reference = "@apollo/client")
@NgBootImportReference(value = "inject", reference = "@angular/core")
@NgBootImportProvider("provideHttpClient()")
@NgBootImportProvider("provideApollo(() => ({cache: new InMemoryCache(), link: inject(HttpLink).create({uri: '/graphql'})}))")
@NgComponent("catalog-app")
@NgImportReference(value = "RouterLink", reference = "@angular/router")
@NgImportModule("RouterLink")
public class CatalogHome extends DivSimple<CatalogHome> implements INgComponent<CatalogHome> {
    public CatalogHome() {
        var link = new Link<>();
        link.setText("Field notebook");
        link.addAttribute("routerLink", "/products/notebook");
        add(link);
        var productCard = new Link<>();
        productCard.setText("Generated product card");
        productCard.addAttribute("href", "/generated/products/notebook");
        add(productCard);
        add(new RouterOutlet<>());
    }
}
