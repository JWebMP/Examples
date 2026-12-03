import {AllCommunityModule, ModuleRegistry, createGrid} from 'ag-grid-community';
import {AgCharts, AllCommunityModule as ChartCommunity, ModuleRegistry as ChartModules} from 'ag-charts-community';
import {Calendar} from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import Chart from 'chart.js/auto';
import './data.css';
import EasyPieChart from 'easy-pie-chart';

async function showData() {
    const model = await (await fetch('data.json')).json();
    const el = id => document.getElementById(id);
    ModuleRegistry.registerModules([AllCommunityModule]);
    const grid = createGrid(el('grid'), model.grid);
    el('filter').oninput = event => grid.setGridOption('quickFilterText', event.target.value);

    ChartModules.registerModules([ChartCommunity]);
    const bars = AgCharts.create({...model.bars, container: el('bars')});
    el('toggle-bars').onclick = async event => {
        const options = bars.getOptions();
        const visible = options.series[0].visible === false;
        await bars.update({...options, series: options.series.map(series => ({...series, visible}))});
        event.target.textContent = visible ? 'Hide units' : 'Show units';
    };

    new Calendar(el('calendar'), {plugins: [dayGridPlugin], initialView: 'dayGridMonth',
        initialDate: model.event.start.slice(0, 10), events: [model.event],
        eventClick: ({event}) => { el('selected').value = event.id; }}).render();

    const sales = new Chart(el('sales'), {...model.sales, options: {responsive: false, animation: false}});
    el('toggle-sales').onclick = event => {
        sales.setDatasetVisibility(0, !sales.isDatasetVisible(0));
        sales.update();
        event.target.textContent = sales.isDatasetVisible(0) ? 'Hide sales' : 'Show sales';
    };

    const rows = model.grid.rowData;
    window.d3.select('#sizes').selectAll('rect').data(rows).join('rect')
        .attr('x', 0).attr('y', (_, i) => i * 30).attr('width', row => row.units * 12)
        .attr('height', 22).attr('fill', '#305e8c').append('title').text(row => row.item + ': ' + row.units);

    el('usage').innerHTML = model.gauge;
    new EasyPieChart(el('gauge'), {animate: false});

    const plot = window.jQuery.jqplot('revenue', model.points, {...model.revenue, highlighter: {show: true}});
    window.jQuery('#revenue').data('jqplot', plot);
    window.jQuery('#revenue').on('jqplotHighlighterHighlight', (_event, series, point) => {
        el('point').value = 'Revenue ' + plot.series[series].data[point][1];
    });
}
showData().catch(error => setTimeout(() => { throw error; }));
