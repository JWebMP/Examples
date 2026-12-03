package com.jwebmp.examples.showcase;

import com.jwebmp.core.base.angular.client.annotations.angularconfig.NgScript;
import com.jwebmp.core.base.angular.client.annotations.angularconfig.NgStyleSheet;
import com.jwebmp.core.base.html.inputs.InputTextType;
import com.jwebmp.plugins.bootstrap.dropdown.BSDropDown;
import com.jwebmp.plugins.datatable.options.DataTableOptions;
import com.jwebmp.plugins.easingeffects.JQEasingPageConfigurator;
import com.jwebmp.plugins.fontawesome5.icons.FontAwesomeIcons;
import com.jwebmp.plugins.glyphicons.*;
import com.jwebmp.plugins.google.sourceprettify.*;
import com.jwebmp.plugins.markdown.Markdown;
import com.jwebmp.plugins.materialdesignicons.*;
import com.jwebmp.plugins.materialicons.*;
import com.jwebmp.plugins.plusastab.*;
import com.jwebmp.plugins.prism.*;
import com.jwebmp.plugins.skycons.*;
import com.jwebmp.plugins.themify.icons.*;
import com.jwebmp.plugins.toastr.ToastrOptions;
import com.jwebmp.plugins.weathericons.*;
import com.jwebmp.webawesome.components.button.WaButton;
import com.jwebmp.webawesome.components.dialog.WaDialog;
import io.vertx.core.json.JsonObject;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;

final class GalleryFixtures {
    static void write(Path dir) throws Exception {
        var dropdown = new BSDropDown<>().setText("Order actions").addItem("Pack notebook");
        dropdown.getDropDownButton().addAttribute("data-bs-toggle", "dropdown").addClass("dropdown-toggle");
        dropdown.getDropDownMenu().addClass("dropdown-menu");
        var sky = new Skycon<>("weather-canvas", 64, SkyIcon.Clear_Day);
        var first = new InputTextType<>().setID("first-code").addAttribute("aria-label", "First code");
        PlusAsTabFeature.setFromComponent(first);
        var pretty = new Prettify<>().setSourceCodeLanguage(SourceCodeLanguages.Java).setText("int orders = 3;");
        var dialog = new WaDialog<>("details").setLabel("Notebook details").setText("48 numbered pages");
        var fixtures = new JsonObject()
                .put("dropdown", dropdown.toTinyString())
                .put("table", new JsonObject(new DataTableOptions<>().setOrdering(true).setSearching(true).setPaging(false).toJson()))
                .put("notification", new JsonObject(new ToastrOptions<>().setCloseButton(true).setTimeOut(0).toJson()))
                .put("firstInput", first.toTinyString()).put("pretty", pretty.toTinyString())
                .put("prism", new PrismCodeBlock<>("const units = 12;", PrismLanguage.JavaScript).toTinyString())
                .put("markdown", new Markdown<>("""
                        ## Packing guide

                        Read the [order details](#orders).

                        <small>Supplier note</small> with an [external reference](https://example.org/packing).
                        """).getMarkdownContent())
                .put("sky", sky.toTinyString()).put("condition", sky.getIcon().toString())
                .put("freeIcon", FontAwesomeIcons.utensils.toString())
                .put("glyph", new Glyphicon<>(Glyphicons.home).toTinyString())
                .put("material", new MaterialDesignIcon<>(MaterialDesignIconThemes.Outlined, MaterialDesignIcons.home, MaterialDesignIconSize.$36).toTinyString())
                .put("mdi", new MDIIcon<>(MDIIcons.home).toTinyString())
                .put("themify", new ThemifyIcon<>(ThemifyIcons.home).toTinyString())
                .put("weather", new WeatherIcons<>(WeatherIcon.day_sunny).toTinyString())
                .put("dialogButton", new WaButton<>("Show notebook details").setID("open-details").toTinyString())
                .put("dialog", dialog.toTinyString());
        Files.writeString(dir.resolve("gallery-model.json"), fixtures.encodePrettily());
        var assets = new JsonObject();
        for (Class<?> plugin : new Class<?>[]{
            java.util.ServiceLoader.load(com.jwebmp.core.services.IPageConfigurator.class).stream()
                    .map(java.util.ServiceLoader.Provider::type).filter(type -> type.getSimpleName().equals("JQueryPageConfigurator"))
                    .findFirst().orElseThrow(),
            com.jwebmp.plugins.jqueryui.JQUIPageConfigurator.class,
            com.jwebmp.plugins.easingeffects.JQEasingPageConfigurator.class,
            com.jwebmp.plugins.glyphicons.GlyphiconsPageConfigurator.class,
            com.jwebmp.plugins.materialdesignicons.MaterialDesignIconsPageConfigurator.class,
            com.jwebmp.plugins.materialicons.MaterialIconsPageConfigurator.class,
            com.jwebmp.plugins.plusastab.PlusAsTabPageConfigurator.class,
            com.jwebmp.plugins.google.sourceprettify.PrettifyPageConfigurator.class,
            com.jwebmp.plugins.skycons.configurator.SkyconPageConfigurator.class,
            com.jwebmp.plugins.themify.icons.ThemifyIconsPageConfigurator.class,
            com.jwebmp.plugins.toastr.ToastrPageConfigurator.class,
            com.jwebmp.plugins.waveseffect.WavesEffectPageConfigurator.class,
            com.jwebmp.plugins.waypoints.WayPointsPageConfigurator.class,
            com.jwebmp.plugins.weathericons.WeatherIconsPageConfigurator.class,
            com.jwebmp.plugins.globalize.cultures.GlobalizePageConfigurator.class
        }) {
            var scripts = Arrays.stream(plugin.getAnnotationsByType(NgScript.class)).map(NgScript::value).toList();
            var styles = Arrays.stream(plugin.getAnnotationsByType(NgStyleSheet.class)).map(NgStyleSheet::value).toList();
            assets.put(plugin.getSimpleName(), new JsonObject().put("scripts", scripts).put("styles", styles));
        }
        Files.writeString(dir.resolve("gallery-assets.json"), assets.encodePrettily());
    }
}
