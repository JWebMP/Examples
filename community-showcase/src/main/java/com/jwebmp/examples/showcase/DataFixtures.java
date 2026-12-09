package com.jwebmp.examples.showcase;

import com.jwebmp.core.base.angular.client.annotations.angularconfig.NgScript;
import com.jwebmp.core.base.angular.client.annotations.angularconfig.NgStyleSheet;
import com.jwebmp.plugins.agcharts.options.AgChartOptions;
import com.jwebmp.plugins.agcharts.options.series.AgBarSeriesOptions;
import com.jwebmp.plugins.aggrid.options.AgGridColumnDef;
import com.jwebmp.plugins.aggrid.options.AgGridOptions;
import com.jwebmp.plugins.c3.C3;
import com.jwebmp.plugins.c3.options.data.C3GraphTypeOptions;
import com.jwebmp.plugins.d3.D3PageConfigurator;
import com.jwebmp.plugins.easypiechart.EasyPieChart;
import com.jwebmp.plugins.fullcalendar.options.FullCalendarEvent;
import com.jwebmp.plugins.graphing.chartjs.BarChart;
import com.jwebmp.plugins.graphing.chartjs.dataset.BarDataset;
import com.jwebmp.plugins.jqplot.graphs.JQPlotLineGraph;
import io.vertx.core.json.JsonArray;
import com.jwebmp.plugins.jqplot.JQPlotPageConfigurator;
import io.vertx.core.json.JsonObject;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public final class DataFixtures {
    public static void main(String[] args) throws Exception {
        System.setProperty("showcase.generating", "true");
        System.setProperty("HTTP_ENABLED", "false");
        System.setProperty("HTTPS_ENABLED", "false");
        try {
            generate(Path.of(args[0]));
        } finally {
            com.guicedee.client.IGuiceContext.instance().destroy();
        }
    }

    private static void generate(Path output) throws Exception {
        var dir = Files.createDirectories(output);
        GalleryFixtures.write(dir);
        var orders = List.of(Map.of("item", "Notebook", "units", 12), Map.of("item", "Pencil", "units", 8),
                Map.of("item", "Ruler", "units", 4));
        var grid = new AgGridOptions<>().setRowData(orders).setColumnDefs(List.of(
                new AgGridColumnDef<>().setField("item").setSortable(true).setFilter(true),
                new AgGridColumnDef<>().setField("units").setSortable(true)));
        var series = new AgBarSeriesOptions<>().setXKey("item").setYKey("units").setYName("Units").setData(orders.subList(0, 2));
        var bars = new AgChartOptions<>().setSeries(List.of(series));
        var calendar = new FullCalendarEvent<>().setId("stocktake").setTitle("Stock count")
                .setStart(LocalDateTime.of(2026, 12, 3, 10, 0));
        var sales = new BarChart(BarChart.data().setLabels("Notebook", "Pencil")
                .addDataset(new BarDataset().setLabel("Units sold").setData(12, 8)));
        var traffic = new C3();
        traffic.getOptions().getData().setType(C3GraphTypeOptions.Line);
        var gauge = new EasyPieChart(65);
        gauge.setID("gauge");
        gauge.setText("65%");
        var revenue = new JQPlotLineGraph();
        revenue.getOptions().getTitle().setText("Daily revenue");
        revenue.addLine(new Object[]{1, 12, 2, 8});
        var gridModel = new JsonObject(grid.toJson()).put("rowData", grid.getRowData()).put("columnDefs",
                grid.getColumnDefs().stream().map(column -> new JsonObject(column.toJson())).toList());
        var data = new JsonObject().put("grid", gridModel).put("bars", new JsonObject(bars.toJson()))
                .put("event", new JsonObject(calendar.toJson())).put("sales", new JsonObject(sales.toJson()))
                .put("traffic", new JsonObject(traffic.getOptions().toJson()))
                .put("gauge", gauge.toTinyString()).put("revenue", new JsonObject(revenue.getOptions().toJson()))
                .put("points", new JsonArray(revenue.getDataPointRender().toString()));
        Files.writeString(dir.resolve("data.json"), data.encodePrettily());
        Files.writeString(dir.resolve("plugin-assets.json"), new JsonObject()
                .put("d3", D3PageConfigurator.class.getAnnotation(NgScript.class).value())
                .put("jqplot", java.util.Arrays.stream(JQPlotPageConfigurator.class.getAnnotationsByType(NgScript.class))
                        .min(java.util.Comparator.comparingInt(NgScript::sortOrder)).orElseThrow().value())
                .put("jqplotStyle", JQPlotPageConfigurator.class.getAnnotation(NgStyleSheet.class).value()).encode());
    }
}
