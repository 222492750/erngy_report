const express = require('express');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const xlsx = require('xlsx');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const app = express();

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(o => o.trim()).filter(Boolean)
  : null;

app.use(helmet());
app.use(cors({ origin: allowedOrigins ?? true }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 300 }));

const DATA_DIR = __dirname;
const ISSUED_XLSX = path.join(DATA_DIR, 'Building Issued with EPCs.xlsx');
const REGISTERED_XLSX = path.join(DATA_DIR, 'Building Registered on the NBEPR.xlsx');
const BUILDINGS_CSV = path.join(DATA_DIR, 'buildings_for_mapping_geocoded.csv');
const PROVINCES_GEOJSON = path.join(DATA_DIR, 'provinces.geojson');
const SUMMARY_CSV = path.join(DATA_DIR, 'municipality_summary.csv');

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

const cityCoords = {
  johannesburg: [-26.2041, 28.0473],
  pretoria: [-25.7479, 28.2293],
  tshwane: [-25.7479, 28.2293],
  'cape town': [-33.9249, 18.4241],
  durban: [-29.8587, 31.0218],
  gqeberha: [-33.9608, 25.6022],
  'port elizabeth': [-33.9608, 25.6022],
  bloemfontein: [-29.0852, 26.1596],
  kimberley: [-28.7282, 24.7499],
  polokwane: [-23.9045, 29.4689],
  mbombela: [-25.4658, 30.9853],
  nelspruit: [-25.4658, 30.9853],
  mahikeng: [-25.8654, 25.6442],
  mmabatho: [-25.8500, 25.6500],
  pietermaritzburg: [-29.6006, 30.3794],
  rustenburg: [-25.6672, 27.2424],
  middelburg: [-25.7751, 29.4645],
  germiston: [-26.2259, 28.1700],
  benoni: [-26.1884, 28.3200],
  boksburg: [-26.2128, 28.2596],
  centurion: [-25.8400, 28.1800],
  soweto: [-26.2678, 27.8585],
};

const provinceCoords = {
  gauteng: [-26.2708, 28.1123],
  'western cape': [-33.2278, 21.8569],
  'eastern cape': [-32.2968, 26.4194],
  'kwazulu-natal': [-28.5306, 30.8958],
  'free state': [-28.4541, 26.7968],
  limpopo: [-23.4013, 29.4179],
  mpumalanga: [-25.5653, 30.5279],
  'north west': [-26.6639, 25.2838],
  'northern cape': [-29.0467, 21.8569],
};

const geocodeCachePath = path.join(DATA_DIR, 'geocode-cache.json');
const geocodeProvider = (process.env.GEOCODER_PROVIDER || '').toLowerCase();
const geocodeEnabled = process.env.GEOCODER_ENABLED === '1' || geocodeProvider === 'nominatim';
const geocodeUserAgent = process.env.GEOCODER_USER_AGENT || process.env.GEOCODER_EMAIL || 'energy-efficiency-dashboard';
const geocodeCountry = process.env.GEOCODER_COUNTRY || 'South Africa';
const MAX_GEOCODE_PER_LOAD = Number(process.env.GEOCODER_MAX_PER_LOAD) || 50;

const dataCache = {
  loadedAt: 0,
  buildings: null,
  summary: null,
  timeseries: null,
  years: null,
};

function readCSV(filePath) {
  return new Promise((resolve, reject) => {
    const rows = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', data => rows.push(data))
      .on('end', () => resolve(rows))
      .on('error', err => reject(err));
  });
}

/** Load buildings from geocoded CSV when it exists (real map locations). */
async function loadBuildingsFromCSV() {
  if (!fs.existsSync(BUILDINGS_CSV)) return null;
  try {
    const rows = await readCSV(BUILDINGS_CSV);
    if (!rows.length) return null;
    return rows.map(row => ({
      id: row.id || row.ID,
      name: row.name || row.Name || row.id,
      lat: toNumber(row.lat || row.latitude || row.Latitude),
      lon: toNumber(row.lon || row.lng || row.longitude || row.Longitude),
      energy_intensity_kwh_m2: toNumber(row.energy_intensity_kwh_m2 || row.Intensity),
      total_kwh: toNumber(row.total_kwh || row.TotalKWh),
      municipality: row.municipality || row.Municipality || '',
      province: row.province || row.Province || '',
    })).filter(b => b.lat != null && b.lon != null && Number.isFinite(b.lat) && Number.isFinite(b.lon));
  } catch (err) {
    console.warn('Failed to load buildings CSV', err?.message || err);
    return null;
  }
}

/** Load municipality summary from CSV when it exists. */
async function loadSummaryFromCSV() {
  if (!fs.existsSync(SUMMARY_CSV)) return null;
  try {
    const rows = await readCSV(SUMMARY_CSV);
    if (!rows.length) return null;
    return rows.map(row => ({
      municipality: row.municipality || row.Municipality || '',
      total_kwh: toNumber(row.total_kwh),
      buildings: toNumber(row.buildings),
      smart_meters: toNumber(row.smart_meters),
      renewable_kwh: toNumber(row.renewable_kwh),
    })).filter(r => r.municipality != null && r.municipality !== '');
  } catch (err) {
    console.warn('Failed to load municipality summary CSV', err?.message || err);
    return null;
  }
}

function readXlsxRows(filePath) {
  if (!fs.existsSync(filePath)) return [];
  const wb = xlsx.readFile(filePath);
  const sheet = wb.SheetNames[0];
  if (!sheet) return [];
  return xlsx.utils.sheet_to_json(wb.Sheets[sheet], { defval: null });
}

function toNumber(value) {
  if (value === null || value === undefined || value === '') return 0;
  const num = Number(String(value).replace(',', '.'));
  return Number.isFinite(num) ? num : 0;
}

function normalizeKey(value) {
  return String(value || '').trim().toLowerCase();
}

function locationKey(city, province) {
  return `${normalizeKey(city)}|${normalizeKey(province)}`;
}

function loadGeocodeCache() {
  try {
    if (fs.existsSync(geocodeCachePath)) {
      const raw = fs.readFileSync(geocodeCachePath, 'utf8');
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    }
  } catch (err) {
    console.warn('Failed to read geocode cache', err?.message || err);
  }
  return {};
}

function saveGeocodeCache(cache) {
  try {
    fs.writeFileSync(geocodeCachePath, JSON.stringify(cache, null, 2));
  } catch (err) {
    console.warn('Failed to write geocode cache', err?.message || err);
  }
}

function getLatLon(city, province) {
  const cityKey = normalizeKey(city);
  if (cityKey && cityCoords[cityKey]) {
    const [lat, lon] = cityCoords[cityKey];
    return { lat, lon };
  }
  const provKey = normalizeKey(province);
  if (provKey && provinceCoords[provKey]) {
    const [lat, lon] = provinceCoords[provKey];
    return { lat, lon };
  }
  return null;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function geocodeLocation(query) {
  if (!geocodeEnabled) return null;
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, { headers: { 'User-Agent': geocodeUserAgent } });
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data) || !data.length) return null;
    const lat = Number(data[0].lat);
    const lon = Number(data[0].lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    return { lat, lon };
  } catch (err) {
    console.warn('Geocode failed', err?.message || err);
    return null;
  }
}

async function buildLocationMap(rows) {
  const cache = loadGeocodeCache();
  const map = new Map();
  const unique = new Map();

  rows.forEach(row => {
    const city = row.City || row.city || row.Municipality || row.municipality || 'Unknown';
    const province = row.Province || row.province || 'Unknown';
    const key = locationKey(city, province);
    if (!unique.has(key)) {
      unique.set(key, { city, province });
    }
  });

  let geocodedCount = 0;
  for (const [key, { city, province }] of unique.entries()) {
    const local = getLatLon(city, province);
    if (local) {
      map.set(key, local);
      continue;
    }

    if (cache[key]) {
      map.set(key, cache[key]);
      continue;
    }

    if (geocodedCount >= MAX_GEOCODE_PER_LOAD) {
      continue;
    }

    const query = `${city}, ${province}, ${geocodeCountry}`;
    const geo = await geocodeLocation(query);
    if (geo) {
      cache[key] = geo;
      map.set(key, geo);
    }
    geocodedCount += 1;
    await sleep(1100);
  }

  if (geocodedCount) {
    saveGeocodeCache(cache);
  }

  return map;
}

function parsePeriod(period) {
  if (!period) return { year: null, month: null };
  const match = String(period).match(/(\d{4})[/-](\d{1,2})[/-](\d{1,2})/);
  if (!match) return { year: null, month: null };
  return { year: Number(match[1]), month: Number(match[2]) };
}

async function buildFromIssuedRows(rows) {
  const buildings = [];
  const timeseries = [];
  const summaryMap = new Map();
  const locMap = await buildLocationMap(rows);

  rows.forEach(row => {
    const city = row.City || row.city || row.Municipality || row.municipality || 'Unknown';
    const province = row.Province || row.province || 'Unknown';
    const coords = locMap.get(locationKey(city, province)) || null;
    const total_kwh = toNumber(row['Total Energy Consumption']);
    const grid_kwh = toNumber(row['Grid Usage']);
    const solid_kwh = toNumber(row['Solid Fuel Usage']);
    const liquid_kwh = toNumber(row['Liquid Fuel Usage']);
    const gas_kwh = toNumber(row['Gas Usage']);
    const renewable_kwh = toNumber(row['Renewable Usage']);
    const energy_intensity = toNumber(row.Performance);
    const smartMetered = String(row['Is Smart Metered?'] || '').toLowerCase() === 'true' ? 1 : 0;

    if (coords) {
      buildings.push({
        id: row['Registration Number'] || row['EPC Certificate Number'] || `${city}-${buildings.length + 1}`,
        name: row['Registration Number'] || row['EPC Certificate Number'] || city,
        lat: coords.lat,
        lon: coords.lon,
        municipality: city,
        province,
        total_kwh,
        energy_intensity_kwh_m2: energy_intensity,
      });
    }

    const { year, month } = parsePeriod(row['Period of Energy Consumption']);
    if (year) {
      timeseries.push({
        municipality: city,
        year,
        month: month || null,
        total_kwh,
        grid_kwh,
        gas_kwh,
        solid_kwh,
        liquid_kwh,
        renewable_kwh,
        smart_meters: smartMetered,
        buildings: 1,
      });
    }

    if (!summaryMap.has(city)) {
      summaryMap.set(city, { municipality: city, total_kwh: 0, buildings: 0, smart_meters: 0, renewable_kwh: 0 });
    }
    const entry = summaryMap.get(city);
    entry.total_kwh += total_kwh;
    entry.buildings += 1;
    entry.smart_meters += smartMetered;
    entry.renewable_kwh += renewable_kwh;
  });

  return {
    buildings,
    timeseries,
    summary: Array.from(summaryMap.values()),
  };
}

async function buildFromRegisteredRows(rows) {
  const buildings = [];
  const summaryMap = new Map();
  const locMap = await buildLocationMap(rows);

  rows.forEach(row => {
    const city = row.City || row.city || row.Municipality || row.municipality || 'Unknown';
    const province = row.Province || row.province || 'Unknown';
    const coords = locMap.get(locationKey(city, province)) || null;
    const total_kwh = toNumber(row['Total Energy Consumption']);
    const renewable_kwh = toNumber(row['Renewable Usage']);
    const smartMetered = String(row['Is Smart Metered?'] || '').toLowerCase() === 'true' ? 1 : 0;

    if (coords) {
      buildings.push({
        id: row['Registration Number'] || `${city}-${buildings.length + 1}`,
        name: row['Registration Number'] || city,
        lat: coords.lat,
        lon: coords.lon,
        municipality: city,
        province,
        total_kwh,
        energy_intensity_kwh_m2: null,
      });
    }

    if (!summaryMap.has(city)) {
      summaryMap.set(city, { municipality: city, total_kwh: 0, buildings: 0, smart_meters: 0, renewable_kwh: 0 });
    }
    const entry = summaryMap.get(city);
    entry.total_kwh += total_kwh;
    entry.buildings += 1;
    entry.smart_meters += smartMetered;
    entry.renewable_kwh += renewable_kwh;
  });

  return {
    buildings,
    timeseries: [],
    summary: Array.from(summaryMap.values()),
  };
}

function ensureGeneratedArtifacts(buildings) {
  try {
    if (buildings?.length) {
      const headers = ['id', 'name', 'lat', 'lon', 'energy_intensity_kwh_m2', 'total_kwh', 'municipality', 'province'];
      const lines = [headers.join(',')];
      buildings.forEach(b => {
        lines.push([
          b.id,
          b.name,
          b.lat,
          b.lon,
          b.energy_intensity_kwh_m2 ?? '',
          b.total_kwh ?? '',
          b.municipality ?? '',
          b.province ?? '',
        ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));
      });
      fs.writeFileSync(BUILDINGS_CSV, lines.join('\n'));
    }
  } catch (err) {
    console.warn('Failed to generate buildings CSV', err?.message || err);
  }

  try {
    if (buildings?.length) {
      const provinceMap = new Map();
      buildings.forEach(b => {
        if (!b.province || b.lat == null || b.lon == null) return;
        const key = b.province;
        const entry = provinceMap.get(key) || { name: key, minLat: b.lat, maxLat: b.lat, minLon: b.lon, maxLon: b.lon, total_kwh: 0 };
        entry.minLat = Math.min(entry.minLat, b.lat);
        entry.maxLat = Math.max(entry.maxLat, b.lat);
        entry.minLon = Math.min(entry.minLon, b.lon);
        entry.maxLon = Math.max(entry.maxLon, b.lon);
        entry.total_kwh += b.total_kwh || 0;
        provinceMap.set(key, entry);
      });

      const features = Array.from(provinceMap.values()).map(p => {
        const pad = 0.4;
        const minLat = p.minLat === p.maxLat ? p.minLat - pad : p.minLat;
        const maxLat = p.minLat === p.maxLat ? p.maxLat + pad : p.maxLat;
        const minLon = p.minLon === p.maxLon ? p.minLon - pad : p.minLon;
        const maxLon = p.minLon === p.maxLon ? p.maxLon + pad : p.maxLon;
        return {
          type: 'Feature',
          properties: { name: p.name, total_kwh: p.total_kwh },
          geometry: {
            type: 'Polygon',
            coordinates: [[
              [minLon, minLat],
              [maxLon, minLat],
              [maxLon, maxLat],
              [minLon, maxLat],
              [minLon, minLat],
            ]],
          },
        };
      });

      fs.writeFileSync(PROVINCES_GEOJSON, JSON.stringify({ type: 'FeatureCollection', features }));
    }
  } catch (err) {
    console.warn('Failed to generate provinces GeoJSON', err?.message || err);
  }

  try {
    if (buildings?.length) {
      const summaryMap = new Map();
      buildings.forEach(b => {
        const key = b.municipality || 'Unknown';
        const entry = summaryMap.get(key) || { municipality: key, total_kwh: 0, buildings: 0, smart_meters: 0, renewable_kwh: 0 };
        entry.total_kwh += b.total_kwh || 0;
        entry.buildings += 1;
        summaryMap.set(key, entry);
      });
      const lines = ['municipality,total_kwh,buildings,smart_meters,renewable_kwh'];
      summaryMap.forEach(entry => {
        lines.push([
          entry.municipality,
          entry.total_kwh,
          entry.buildings,
          entry.smart_meters,
          entry.renewable_kwh,
        ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));
      });
      fs.writeFileSync(SUMMARY_CSV, lines.join('\n'));
    }
  } catch (err) {
    console.warn('Failed to generate summary CSV', err?.message || err);
  }
}

async function loadData() {
  const now = Date.now();
  if (dataCache.loadedAt && now - dataCache.loadedAt < 5 * 60 * 1000) {
    return dataCache;
  }

  // Prefer server-side data files when they exist (real map locations & reports).
  const [csvBuildings, csvSummary] = await Promise.all([
    loadBuildingsFromCSV(),
    loadSummaryFromCSV(),
  ]);

  const issuedRows = readXlsxRows(ISSUED_XLSX);
  const registeredRows = readXlsxRows(REGISTERED_XLSX);

  let data = { buildings: [], summary: [], timeseries: [] };
  if (issuedRows.length) {
    data = await buildFromIssuedRows(issuedRows);
  } else if (registeredRows.length) {
    data = await buildFromRegisteredRows(registeredRows);
  }

  // Use geocoded CSV for map when available so the real map shows actual building locations.
  if (csvBuildings && csvBuildings.length > 0) {
    data.buildings = csvBuildings;
  }
  if (csvSummary && csvSummary.length > 0) {
    data.summary = csvSummary;
  }

  // Only regenerate artifacts when buildings came from XLSX (do not overwrite user's CSV).
  const buildingsFromXlsx = (issuedRows.length || registeredRows.length) && (!csvBuildings || csvBuildings.length === 0);
  if (buildingsFromXlsx && data.buildings.length) {
    ensureGeneratedArtifacts(data.buildings);
  }

  const years = Array.from(new Set((data.timeseries || []).map(r => r.year).filter(Boolean))).sort((a, b) => a - b);

  dataCache.loadedAt = now;
  dataCache.buildings = data.buildings.length ? data.buildings : sampleBuildings;
  dataCache.summary = data.summary.length ? data.summary : sampleSummary;
  dataCache.timeseries = data.timeseries.length ? data.timeseries : sampleTimeseries;
  dataCache.years = years.length ? years : Array.from(new Set(sampleTimeseries.map(r => r.year))).sort((a, b) => a - b);

  return dataCache;
}

app.get('/api/map/buildings', async (req, res) => {
  const data = await loadData();
  res.json(data.buildings || sampleBuildings);
});

app.get('/api/map/province-heat', async (req, res) => {
  // Expect a file provinces.geojson in server folder, generated from PostGIS or elsewhere
  if (fs.existsSync(PROVINCES_GEOJSON)) {
    try {
      res.json(JSON.parse(fs.readFileSync(PROVINCES_GEOJSON)));
      return;
    } catch (err) {
      console.warn('Invalid provinces.geojson, using fallback', err?.message || err);
    }
  }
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
});

app.get('/api/reports/municipality_summary', async (req, res) => {
  const data = await loadData();
  res.json(data.summary || sampleSummary);
});

app.get('/api/reports/municipality_timeseries', async (req, res) => {
  const { year, period } = req.query;
  const yearNum = year ? Number(year) : null;
  if (year && (!Number.isInteger(yearNum) || yearNum < 2000 || yearNum > 2100)) {
    return res.status(400).json({ error: 'Invalid year' });
  }
  if (period && !['monthly', 'annual'].includes(period)) {
    return res.status(400).json({ error: 'Invalid period' });
  }
  const data = await loadData();
  const useRows = (data.timeseries || sampleTimeseries).filter(r => (yearNum ? r.year === yearNum : true));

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

app.get('/api/reports/available_years', async (req, res) => {
  const data = await loadData();
  res.json(data.years || []);
});

// Warm the cache and generate artifacts on startup.
loadData().catch(err => console.warn('Initial load failed', err?.message || err));

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`Server running on http://localhost:${port}`));
