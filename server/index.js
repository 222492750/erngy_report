const express = require('express');
const fs = require('fs');
const csv = require('csv-parser');
const app = express();

// Sample fallback datasets to keep the app running without external files.
const sampleBuildings = [
  { id: 'B1', name: 'Civic Centre', lat: -33.9249, lon: 18.4241, energy_intensity_kwh_m2: 120, total_kwh: 1250000, municipality: 'Cape Town', province: 'Western Cape' },
  { id: 'B2', name: 'eThekwini HQ', lat: -29.8587, lon: 31.0218, energy_intensity_kwh_m2: 185, total_kwh: 980000, municipality: 'Durban', province: 'KwaZulu-Natal' },
  { id: 'B3', name: 'Tshwane Civic', lat: -25.7479, lon: 28.2293, energy_intensity_kwh_m2: 160, total_kwh: 1120000, municipality: 'Pretoria', province: 'Gauteng' },
  { id: 'B4', name: 'Bloem Offices', lat: -29.0852, lon: 26.1596, energy_intensity_kwh_m2: 140, total_kwh: 520000, municipality: 'Bloemfontein', province: 'Free State' },
  { id: 'B5', name: 'Nelson Mandela Bay', lat: -33.9608, lon: 25.6022, energy_intensity_kwh_m2: 210, total_kwh: 780000, municipality: 'Gqeberha', province: 'Eastern Cape' },
];

const sampleTimeseries = [
  { municipality: 'Cape Town', year: 2024, month: 1, total_kwh: 210000, grid_kwh: 150000, gas_kwh: 10000, solid_kwh: 5000, liquid_kwh: 5000, renewable_kwh: 40000, smart_meters: 1800, buildings: 400 },
  { municipality: 'Cape Town', year: 2024, month: 2, total_kwh: 190000, grid_kwh: 135000, gas_kwh: 8000, solid_kwh: 5000, liquid_kwh: 5000, renewable_kwh: 37000, smart_meters: 1810, buildings: 400 },
  { municipality: 'Durban', year: 2024, month: 1, total_kwh: 160000, grid_kwh: 115000, gas_kwh: 7000, solid_kwh: 4000, liquid_kwh: 4000, renewable_kwh: 30000, smart_meters: 1200, buildings: 320 },
  { municipality: 'Durban', year: 2024, month: 2, total_kwh: 155000, grid_kwh: 110000, gas_kwh: 6500, solid_kwh: 3500, liquid_kwh: 4000, renewable_kwh: 31000, smart_meters: 1210, buildings: 320 },
  { municipality: 'Pretoria', year: 2024, month: 1, total_kwh: 180000, grid_kwh: 140000, gas_kwh: 6000, solid_kwh: 5000, liquid_kwh: 4500, renewable_kwh: 24500, smart_meters: 1400, buildings: 350 },
  { municipality: 'Bloemfontein', year: 2024, month: 1, total_kwh: 120000, grid_kwh: 90000, gas_kwh: 4000, solid_kwh: 2500, liquid_kwh: 3000, renewable_kwh: 20500, smart_meters: 600, buildings: 180 },
  { municipality: 'Gqeberha', year: 2024, month: 1, total_kwh: 130000, grid_kwh: 95000, gas_kwh: 4500, solid_kwh: 2600, liquid_kwh: 3200, renewable_kwh: 24500, smart_meters: 750, buildings: 200 },
];

const sampleSummary = [
  { municipality: 'Cape Town', total_kwh: 400000, buildings: 400, smart_meters: 1810, renewable_kwh: 77000 },
  { municipality: 'Durban', total_kwh: 315000, buildings: 320, smart_meters: 1210, renewable_kwh: 61000 },
  { municipality: 'Pretoria', total_kwh: 180000, buildings: 350, smart_meters: 1400, renewable_kwh: 24500 },
  { municipality: 'Bloemfontein', total_kwh: 120000, buildings: 180, smart_meters: 600, renewable_kwh: 20500 },
  { municipality: 'Gqeberha', total_kwh: 130000, buildings: 200, smart_meters: 750, renewable_kwh: 24500 },
];

function readCSV(path){
  return new Promise((resolve, reject) => {
    const rows = [];
    fs.createReadStream(path)
      .pipe(csv())
      .on('data', data => rows.push(data))
      .on('end', () => resolve(rows))
      .on('error', err => reject(err));
  });
}

app.get('/api/map/buildings', async (req, res) => {
  const rows = await readCSV('buildings_for_mapping_geocoded.csv').catch(()=>sampleBuildings);
  res.json(rows);
});

app.get('/api/map/province-heat', async (req, res) => {
  // Expect a file provinces.geojson in server folder, generated from PostGIS or elsewhere
  if (fs.existsSync('provinces.geojson')) {
    res.json(JSON.parse(fs.readFileSync('provinces.geojson')));
  } else {
    // lightweight synthetic GeoJSON so the UI can render a heat layer
    const features = [
      { name: 'Western Cape', center: [18.4, -33.9], total_kwh: 400000 },
      { name: 'KwaZulu-Natal', center: [31.0, -29.5], total_kwh: 315000 },
      { name: 'Gauteng', center: [28.2, -25.7], total_kwh: 180000 },
      { name: 'Free State', center: [26.2, -29.1], total_kwh: 120000 },
      { name: 'Eastern Cape', center: [25.6, -33.9], total_kwh: 130000 },
    ].map(f => ({
      type: 'Feature',
      properties: { name: f.name, total_kwh: f.total_kwh },
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [f.center[0]-1.2, f.center[1]-1.2],
          [f.center[0]+1.2, f.center[1]-1.2],
          [f.center[0]+1.2, f.center[1]+1.2],
          [f.center[0]-1.2, f.center[1]+1.2],
          [f.center[0]-1.2, f.center[1]-1.2],
        ]]
      }
    }));
    res.json({ type: 'FeatureCollection', features });
  }
});

app.get('/api/reports/municipality_summary', async (req, res) => {
  const rows = await readCSV('municipality_summary.csv').catch(()=>sampleSummary);
  res.json(rows);
});

app.get('/api/reports/municipality_timeseries', async (req, res) => {
  const { year, period } = req.query;
  const yearNum = year ? Number(year) : null;
  const useRows = sampleTimeseries.filter(r => (yearNum ? r.year === yearNum : true));

  if (period === 'annual') {
    const agg = {};
    useRows.forEach(r => {
      const key = `${r.municipality}-${r.year}`;
      if (!agg[key]) {
        agg[key] = { municipality: r.municipality, year: r.year, month: null, total_kwh: 0, grid_kwh: 0, gas_kwh: 0, solid_kwh: 0, liquid_kwh: 0, renewable_kwh: 0, smart_meters: 0, buildings: 0 };
      }
      agg[key].total_kwh += Number(r.total_kwh) || 0;
      agg[key].grid_kwh += Number(r.grid_kwh) || 0;
      agg[key].gas_kwh += Number(r.gas_kwh) || 0;
      agg[key].solid_kwh += Number(r.solid_kwh) || 0;
      agg[key].liquid_kwh += Number(r.liquid_kwh) || 0;
      agg[key].renewable_kwh += Number(r.renewable_kwh) || 0;
      agg[key].smart_meters = Math.max(agg[key].smart_meters, Number(r.smart_meters) || 0);
      agg[key].buildings = Math.max(agg[key].buildings, Number(r.buildings) || 0);
    });
    return res.json(Object.values(agg));
  }

  res.json(useRows);
});

app.listen(3000, () => console.log('Server running on http://localhost:3000'));
