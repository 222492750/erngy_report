// // src/api.js
// import axios from 'axios';

// const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:3000';

// export async function fetchBuildings() {
//   // API should return JSON array of buildings with at least:
//   // { id, name, lat, lon, energy_intensity_kwh_m2, total_kwh, municipality, province }
//   const url = `${apiBase}/api/map/buildings`;
//   const res = await axios.get(url);
//   return res.data;
// }

// export async function fetchProvinceGeoJSON() {
//   const url = `${apiBase}/api/map/province-heat`;
//   const res = await axios.get(url);
//   return res.data;
// }

// export async function fetchMunicipalitySummary() {
//   const url = `${apiBase}/api/reports/municipality_summary`;
//   const res = await axios.get(url);
//   return res.data;
// }

// const mapped = rows.map(r => ({
//     id: r.BuildingID || r.id,
//     name: r.BuildingName || r.Name,
//     lat: r.Latitude || r.lat,
//     lon: r.Longitude || r.lon,
//     energy_intensity_kwh_m2: r.Intensity || r.energy_intensity_kwh_m2,
//     total_kwh: r.TotalKWh || r.total_kwh,
//     municipality: r.Municipality,
//     province: r.Province
//   }));
//   res.json(mapped);
  
import axios from "axios";

const apiBase = import.meta.env.VITE_API_BASE || "http://localhost:3000";

// Client-side fallbacks so the UI still works if the API server isn't running.
const sampleBuildings = [
  { id: 'B1', name: 'Civic Centre', lat: -33.9249, lon: 18.4241, energy_intensity_kwh_m2: 120, total_kwh: 1250000, municipality: 'Cape Town', province: 'Western Cape' },
  { id: 'B2', name: 'eThekwini HQ', lat: -29.8587, lon: 31.0218, energy_intensity_kwh_m2: 185, total_kwh: 980000, municipality: 'Durban', province: 'KwaZulu-Natal' },
  { id: 'B3', name: 'Tshwane Civic', lat: -25.7479, lon: 28.2293, energy_intensity_kwh_m2: 160, total_kwh: 1120000, municipality: 'Pretoria', province: 'Gauteng' },
  { id: 'B4', name: 'Bloem Offices', lat: -29.0852, lon: 26.1596, energy_intensity_kwh_m2: 140, total_kwh: 520000, municipality: 'Bloemfontein', province: 'Free State' },
  { id: 'B5', name: 'Nelson Mandela Bay', lat: -33.9608, lon: 25.6022, energy_intensity_kwh_m2: 210, total_kwh: 780000, municipality: 'Gqeberha', province: 'Eastern Cape' },
];

const sampleTimeseries = [
  { municipality: 'Cape Town', year: 2023, month: 1, total_kwh: 205000, grid_kwh: 146000, gas_kwh: 9000, solid_kwh: 4800, liquid_kwh: 5200, renewable_kwh: 40000, smart_meters: 1750, buildings: 395 },
  { municipality: 'Cape Town', year: 2023, month: 2, total_kwh: 198000, grid_kwh: 140000, gas_kwh: 8500, solid_kwh: 4800, liquid_kwh: 5200, renewable_kwh: 39500, smart_meters: 1760, buildings: 395 },
  { municipality: 'Durban', year: 2023, month: 1, total_kwh: 152000, grid_kwh: 108000, gas_kwh: 6500, solid_kwh: 3800, liquid_kwh: 3800, renewable_kwh: 29800, smart_meters: 1180, buildings: 318 },
  { municipality: 'Durban', year: 2023, month: 2, total_kwh: 150000, grid_kwh: 106000, gas_kwh: 6200, solid_kwh: 3600, liquid_kwh: 3800, renewable_kwh: 30300, smart_meters: 1190, buildings: 318 },
  { municipality: 'Pretoria', year: 2023, month: 1, total_kwh: 172000, grid_kwh: 133000, gas_kwh: 5600, solid_kwh: 4800, liquid_kwh: 4200, renewable_kwh: 24400, smart_meters: 1360, buildings: 340 },
  { municipality: 'Pretoria', year: 2023, month: 2, total_kwh: 169000, grid_kwh: 131000, gas_kwh: 5400, solid_kwh: 4700, liquid_kwh: 4200, renewable_kwh: 23700, smart_meters: 1370, buildings: 340 },
  { municipality: 'Bloemfontein', year: 2023, month: 1, total_kwh: 115000, grid_kwh: 87000, gas_kwh: 3800, solid_kwh: 2200, liquid_kwh: 2800, renewable_kwh: 19300, smart_meters: 580, buildings: 175 },
  { municipality: 'Bloemfontein', year: 2023, month: 2, total_kwh: 112000, grid_kwh: 85000, gas_kwh: 3600, solid_kwh: 2200, liquid_kwh: 2800, renewable_kwh: 18400, smart_meters: 585, buildings: 175 },
  { municipality: 'Gqeberha', year: 2023, month: 1, total_kwh: 124000, grid_kwh: 91000, gas_kwh: 4200, solid_kwh: 2400, liquid_kwh: 3000, renewable_kwh: 23400, smart_meters: 720, buildings: 195 },
  { municipality: 'Gqeberha', year: 2023, month: 2, total_kwh: 121000, grid_kwh: 89500, gas_kwh: 4000, solid_kwh: 2400, liquid_kwh: 3000, renewable_kwh: 22100, smart_meters: 725, buildings: 195 },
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

const sampleGeoJSON = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { name: 'Western Cape', total_kwh: 400000 }, geometry: { type: 'Polygon', coordinates: [[[17.2,-35],[19.6,-35],[19.6,-32.8],[17.2,-32.8],[17.2,-35]]] } },
    { type: 'Feature', properties: { name: 'KwaZulu-Natal', total_kwh: 315000 }, geometry: { type: 'Polygon', coordinates: [[[30,-30.8],[32,-30.8],[32,-28.2],[30,-28.2],[30,-30.8]]] } },
    { type: 'Feature', properties: { name: 'Gauteng', total_kwh: 180000 }, geometry: { type: 'Polygon', coordinates: [[[27.4,-26.6],[29,-26.6],[29,-24.9],[27.4,-24.9],[27.4,-26.6]]] } },
    { type: 'Feature', properties: { name: 'Free State', total_kwh: 120000 }, geometry: { type: 'Polygon', coordinates: [[[25.6,-30.5],[27,-30.5],[27,-27.7],[25.6,-27.7],[25.6,-30.5]]] } },
    { type: 'Feature', properties: { name: 'Eastern Cape', total_kwh: 130000 }, geometry: { type: 'Polygon', coordinates: [[[24.5,-34.6],[26.5,-34.6],[26.5,-32.8],[24.5,-32.8],[24.5,-34.6]]] } },
    { type: 'Feature', properties: { name: 'Northern Cape', total_kwh: 90000 }, geometry: { type: 'Polygon', coordinates: [[[16.5,-32.6],[22.2,-32.6],[22.2,-27.1],[16.5,-27.1],[16.5,-32.6]]] } },
    { type: 'Feature', properties: { name: 'North West', total_kwh: 110000 }, geometry: { type: 'Polygon', coordinates: [[[23.0,-27.2],[26.6,-27.2],[26.6,-24.5],[23.0,-24.5],[23.0,-27.2]]] } },
    { type: 'Feature', properties: { name: 'Mpumalanga', total_kwh: 125000 }, geometry: { type: 'Polygon', coordinates: [[[28.6,-27.3],[31.6,-27.3],[31.6,-24.4],[28.6,-24.4],[28.6,-27.3]]] } },
    { type: 'Feature', properties: { name: 'Limpopo', total_kwh: 140000 }, geometry: { type: 'Polygon', coordinates: [[[27.0,-25.5],[32.6,-25.5],[32.6,-22.1],[27.0,-22.1],[27.0,-25.5]]] } },
  ]
};

const warnedUrls = new Set();

function toNumber(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const cleaned = String(value).replace(',', '.').trim();
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function pickFirst(obj, keys) {
  for (const key of keys) {
    if (obj && obj[key] !== undefined && obj[key] !== null && obj[key] !== '') {
      return obj[key];
    }
  }
  return null;
}

function normalizeBuildings(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.map(r => {
    const lat = toNumber(pickFirst(r, ['lat', 'latitude', 'Latitude', 'LatitudeDecimal', 'LAT', 'Lat']));
    const lon = toNumber(pickFirst(r, ['lon', 'lng', 'longitude', 'Longitude', 'LongitudeDecimal', 'LON', 'Lon', 'Lng']));
    return {
      id: pickFirst(r, ['id', 'ID', 'BuildingID', 'building_id']),
      name: pickFirst(r, ['name', 'Name', 'BuildingName', 'building_name']),
      lat,
      lon,
      energy_intensity_kwh_m2: toNumber(pickFirst(r, ['energy_intensity_kwh_m2', 'Intensity', 'intensity'])),
      total_kwh: toNumber(pickFirst(r, ['total_kwh', 'TotalKWh', 'totalKwh', 'Total_kWh'])),
      municipality: pickFirst(r, ['municipality', 'Municipality']),
      province: pickFirst(r, ['province', 'Province'])
    };
  });
}

function collectGeoCoords(coords, bucket) {
  if (!Array.isArray(coords)) return;
  if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
    bucket.push([coords[0], coords[1]]);
    return;
  }
  coords.forEach(c => collectGeoCoords(c, bucket));
}

function maybeSwapGeoJSONCoords(geo) {
  if (!geo || !Array.isArray(geo.features)) return geo;
  const samples = [];
  geo.features.forEach(f => collectGeoCoords(f.geometry?.coordinates, samples));
  if (!samples.length) return geo;
  const looksSwapped = samples.filter(([a, b]) => a >= -35 && a <= -22 && b >= 16 && b <= 33).length;
  const looksNormal = samples.filter(([a, b]) => b >= -35 && b <= -22 && a >= 16 && a <= 33).length;
  if (looksSwapped <= looksNormal) return geo;

  const swapCoords = coords => {
    if (!Array.isArray(coords)) return coords;
    if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
      return [coords[1], coords[0]];
    }
    return coords.map(swapCoords);
  };

  return {
    ...geo,
    features: geo.features.map(f => ({
      ...f,
      geometry: {
        ...f.geometry,
        coordinates: swapCoords(f.geometry?.coordinates)
      }
    }))
  };
}

async function safeGet(url, fallback, config) {
  try {
    const res = await axios.get(url, config);
    return res.data;
  } catch (err) {
    if (!warnedUrls.has(url)) {
      console.warn('API request failed, using fallback for', url, err?.message || err);
      warnedUrls.add(url);
    }
    return fallback;
  }
}

function normalizeTimeseries(rows, params = {}) {
  const yearNum = params.year ? Number(params.year) : null;
  let filtered = Array.isArray(rows) ? rows.slice() : [];

  if (Number.isInteger(yearNum)) {
    filtered = filtered.filter(r => Number(r.year) === yearNum);
  }

  if (params.period === 'annual') {
    const hasMonthly = filtered.some(r => r.month !== null && r.month !== undefined && r.month !== '');
    if (hasMonthly) {
      const agg = new Map();
      filtered.forEach(r => {
        const year = Number(r.year);
        const key = `${r.municipality}-${year}`;
        const current = agg.get(key) || {
          municipality: r.municipality,
          year,
          month: null,
          total_kwh: 0,
          grid_kwh: 0,
          gas_kwh: 0,
          solid_kwh: 0,
          liquid_kwh: 0,
          renewable_kwh: 0,
          smart_meters: 0,
          buildings: 0
        };
        current.total_kwh += Number(r.total_kwh) || 0;
        current.grid_kwh += Number(r.grid_kwh) || 0;
        current.gas_kwh += Number(r.gas_kwh) || 0;
        current.solid_kwh += Number(r.solid_kwh) || 0;
        current.liquid_kwh += Number(r.liquid_kwh) || 0;
        current.renewable_kwh += Number(r.renewable_kwh) || 0;
        current.smart_meters = Math.max(current.smart_meters, Number(r.smart_meters) || 0);
        current.buildings = Math.max(current.buildings, Number(r.buildings) || 0);
        agg.set(key, current);
      });
      filtered = Array.from(agg.values());
    }
  }

  return filtered;
}

export async function fetchBuildings() {
  const rows = await safeGet(`${apiBase}/api/map/buildings`, sampleBuildings);
  return normalizeBuildings(rows);
}

export async function fetchMunicipalitySummary() {
  return safeGet(`${apiBase}/api/reports/municipality_summary`, sampleSummary);
}

export async function fetchAvailableYears() {
  const fallbackYears = Array.from(new Set(sampleTimeseries.map(r => r.year))).sort((a, b) => a - b);
  return safeGet(`${apiBase}/api/reports/available_years`, fallbackYears);
}

export async function fetchMunicipalityTimeseries(params = {}) {
  const rows = await safeGet(`${apiBase}/api/reports/municipality_timeseries`, sampleTimeseries, { params });
  return normalizeTimeseries(rows, params);
}

export async function fetchProvinceGeoJSON() {
  const geo = await safeGet(`${apiBase}/api/map/province-heat`, sampleGeoJSON);
  return maybeSwapGeoJSONCoords(geo);
}
