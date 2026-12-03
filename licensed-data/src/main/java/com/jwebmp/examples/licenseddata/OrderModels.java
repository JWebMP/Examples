package com.jwebmp.examples.licenseddata;

import com.guicedee.client.IGuiceContext;
import com.guicedee.guicedinjection.GuiceApplication;
import com.jwebmp.plugins.agcharts.options.AgChartOptions;
import com.jwebmp.plugins.agchartsenterprise.options.series.AgHeatmapSeriesOptions;
import com.jwebmp.plugins.aggridenterprise.options.AgGridEnterpriseColumnDef;
import com.jwebmp.plugins.fullcalendar.options.FullCalendarEvent;
import com.jwebmp.plugins.fullcalendar.options.resources.FullCalendarResourceItem;
import com.jwebmp.plugins.fullcalendar.options.resources.FullCalendarResourceItemsList;
import com.jwebmp.plugins.fullcalendarpro.FullCalendarPro;
import io.vertx.core.json.JsonObject;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class OrderModels {
    static final LocalDate DAY = LocalDate.of(2026, 12, 3);
    static final UUID BAY = UUID.fromString("0140d275-038c-43d8-83d2-3aa81abb783d");

    private static final class DeliveryCalendar extends FullCalendarPro<DeliveryCalendar> {
        DeliveryCalendar() {
            super("deliveries");
            getOptions().setInitialView("resourceTimelineDay").setInitialDate(DAY);
        }

        @Override
        public FullCalendarResourceItemsList getInitialResources() {
            var rooms = new FullCalendarResourceItemsList();
            rooms.getResources().add(new FullCalendarResourceItem().setId(BAY).setTitle("Dispatch bay"));
            return rooms;
        }
    }

    public static void main(String[] args) throws Exception {
        System.setProperty("HTTP_ENABLED", "false");
        System.setProperty("HTTPS_ENABLED", "false");
        GuiceApplication.run(OrderModels.class);
        try {
            var orders = List.of(Map.of("region", "South", "item", "Field notebook", "units", 12),
                    Map.of("region", "South", "item", "Pencil", "units", 8));
            var region = new AgGridEnterpriseColumnDef<>("region").setEnableRowGroup(true).setRowGroup(true).setHide(true);
            var item = new AgGridEnterpriseColumnDef<>("item", "Order item");
            var grid = new JsonObject().put("rowData", orders)
                    .put("columnDefs", List.of(new JsonObject(region.toJson()), new JsonObject(item.toJson())));
            var heatmap = new AgHeatmapSeriesOptions<>().setxKey("item").setyKey("region").setColorKey("units").setData(orders);
            var chart = new AgChartOptions<>().setSeries(List.of(heatmap));
            var calendar = new DeliveryCalendar();
            var event = new FullCalendarEvent<>().setId("delivery-12").setTitle("Notebook delivery")
                    .setStart(DAY.atTime(10, 0)).setEnd(DAY.atTime(11, 0)).setResourceId(List.of(BAY.toString()));
            var booking = new JsonObject(event.toJson());
            var schedule = new JsonObject().put("initialView", calendar.getOptions().getInitialView())
                    .put("initialDate", calendar.getOptions().getInitialDate().toString()).put("timeZone", "UTC")
                    .put("resources", calendar.getInitialResources().getResources().stream()
                            .map(room -> new JsonObject(room.toJson())).toList())
                    .put("events", List.of(booking));
            Files.writeString(Path.of(args[0]), new JsonObject().put("grid", grid)
                    .put("chart", new JsonObject(chart.toJson())).put("calendar", schedule).encode());
        } finally {
            IGuiceContext.instance().destroy();
        }
    }
}
