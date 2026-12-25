import assert from 'node:assert/strict';
import { When, Then } from '@cucumber/cucumber';

async function loadSegments(world, count, options) {
    await world.page.goto(world.base);
    await world.page.setContent('<div id="map" style="height:400px"></div>');
    await world.page.addStyleTag({ url: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css' });
    await world.page.addStyleTag({ url: `${world.base}/dist/leaflet-elevation.css` });
    await world.page.addScriptTag({ url: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js' });
    await world.page.addScriptTag({ url: `${world.base}/dist/leaflet-elevation.js` });
    // Every segment and every gap is 0.01 degrees of latitude long; every segment lies 100 m above the previous one
    const coordinates = Array.from({ length: count }, (_, segment) =>
        Array.from({ length: 11 }, (_, i) => [10, 45 + segment * 0.02 + i * 0.001, segment * 100]));
    world.totals = await world.page.evaluate(({ options, coordinates }) => new Promise(resolve => {
        window.map = new L.Map('map').setView([45, 10], 12);
        window.controlElevation = L.control.elevation(options).addTo(map);
        controlElevation.once('eledata_loaded', () => resolve({
            distance: controlElevation.track_info.distance,
            ascent: controlElevation.track_info.ascent || 0,
            part: L.latLng(45, 10).distanceTo([45.01, 10]) / 1000
        }));
        controlElevation.load(JSON.stringify({
            type: 'FeatureCollection',
            features: [{ type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates } }]
        }));
    }), {
        coordinates,
        options: {
            srcFolder: `${world.base}/dist/`,
            detached: false,
            almostOver: false,
            distanceMarkers: false,
            edgeScale: false,
            hotline: false,
            slope: true,
            ...options
        }
    });
}

When('I load {int} separate segments with the default options', async function (count) {
    await loadSegments(this, count, {});
});

When('I load {int} separate segments with bridgeGaps disabled', async function (count) {
    await loadSegments(this, count, { bridgeGaps: false });
});

Then('the total distance covers the {int} segments and the {int} gaps between them', function (segments, gaps) {
    assert.ok(Math.abs(this.totals.distance - (segments + gaps) * this.totals.part) < 0.001);
});

Then('the total ascent is {int} metres', function (metres) {
    assert.strictEqual(this.totals.ascent, metres);
});
