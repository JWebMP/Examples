const byId = id => document.getElementById(id);
function valid(details) {
    return details?.valid && !details.expired && !details.trialExpired && !details.incorrectLicenseType;
}
byId('licenses').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('button');
    submit.disabled = true;
    try {
        const gridKey = byId('grid-key').value;
        const chartKey = byId('chart-key').value;
        const calendarKey = byId('calendar-key').value;
        if (!valid(agGrid.LicenseManager.getLicenseDetails(gridKey)) ||
            !valid(agCharts.AgCharts.getLicenseDetails(chartKey))) {
            byId('status').textContent = 'The AG license is invalid for this package version.';
            submit.disabled = false;
            return;
        }
        agGrid.LicenseManager.setLicenseKey(gridKey);
        agCharts.LicenseManager.setLicenseKey(chartKey);
        const response = await fetch('/models.json');
        if (!response.ok) throw new Error('Order models unavailable');
        const models = await response.json();
        byId('examples').hidden = false;
        agGrid.createGrid(byId('grid'), models.grid);
        const chart = agCharts.AgCharts.create({...models.chart, container: byId('chart'), animation: {enabled: false}});
        const calendar = new FullCalendar.Calendar(byId('calendar'), {
            ...models.calendar, schedulerLicenseKey: calendarKey,
            eventClick: ({event}) => {
                byId('booking').value = event.id + ' — ' + event.getResources().map(resource => resource.title).join(', ');
            }
        });
        calendar.render();
        await chart.waitForUpdate();
        byId('export').onclick = async () => {
            const link = byId('png');
            link.href = await chart.getImageDataURL();
            link.hidden = false;
        };
        form.hidden = true;
        byId('status').textContent = 'Order examples ready.';
    } catch {
        byId('status').textContent = 'Order examples could not load. Reload to retry.';
    } finally {
        form.reset();
    }
});
