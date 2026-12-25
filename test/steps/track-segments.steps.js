import assert from 'node:assert/strict';
import { Given, When, Then } from '@cucumber/cucumber';

Given('an elevation control without optional integrations', async function () {
    await this.page.goto(this.base);
    await this.page.setContent('<div id="map" style="height:400px"></div><div id="elevation-div"></div>');
    await this.page.addStyleTag({ url: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css' });
    await this.page.addStyleTag({ url: `${this.base}/dist/leaflet-elevation.css` });
    await this.page.addScriptTag({ url: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js' });
    await this.page.addScriptTag({ url: `${this.base}/dist/leaflet-elevation.js` });
    this.elevationOptions = {
        srcFolder: `${this.base}/dist/`,
        almostOver: false,
        distanceMarkers: false,
        edgeScale: false,
        hotline: false,
        slope: true
    };
});

When('I load a track of {int} segments right after adding the control', async function (count) {
    // Every segment and every gap is 0.01 degrees of latitude long; every segment lies 100 m above the previous one
    const segments = Array.from({ length: count }, (_, segment) =>
        Array.from({ length: 11 }, (_, i) => [10, 45 + segment * 0.02 + i * 0.001, segment * 100]));
    await this.page.evaluate(({ options, coordinates }) => new Promise(resolve => {
        window.map = new L.Map('map').setView([45, 10], 12);
        window.controlElevation = L.control.elevation(options).addTo(map);
        controlElevation.once('eledata_loaded', resolve);
        controlElevation.load(JSON.stringify({
            type: 'FeatureCollection',
            features: [{ type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates } }]
        }));
    }), { options: this.elevationOptions, coordinates: segments });
    await this.page.waitForFunction(() => controlElevation._chart?._paths.altitude?.getAttribute('d')?.length > 10);
    this.segments = segments;
});

Then('the profile mask covers the {int} gaps and none of the segments', async function (gaps) {
    const { masked, expected } = await this.page.evaluate(length => {
        const chart = controlElevation._chart;
        const x = index => chart._x(chart._data[index][chart.options.xAttr]);
        return {
            masked: [...chart._mask.querySelectorAll('.gap')].map(rect =>
                [Number(rect.getAttribute('x')), Number(rect.getAttribute('x')) + Number(rect.getAttribute('width'))]),
            expected: Array.from({ length: chart._data.length / length - 1 }, (_, i) =>
                [x((i + 1) * length - 1), x((i + 1) * length)])
        };
    }, this.segments[0].length);
    assert.strictEqual(masked.length, gaps);
    masked.forEach((edges, i) => edges.forEach((edge, j) => assert.ok(Math.abs(edge - expected[i][j]) < 0.01)));
});
