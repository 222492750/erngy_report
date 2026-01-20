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
  ]
};

const warnedUrls = new Set();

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

export async function fetchBuildings() {
  return safeGet(`${apiBase}/api/map/buildings`, sampleBuildings);
}

export async function fetchMunicipalitySummary() {
  return safeGet(`${apiBase}/api/reports/municipality_summary`, sampleSummary);
}

export async function fetchMunicipalityTimeseries(params = {}) {
  return safeGet(`${apiBase}/api/reports/municipality_timeseries`, sampleTimeseries, { params });
}

export async function fetchProvinceGeoJSON() {
  return safeGet(`${apiBase}/api/map/province-heat`, sampleGeoJSON);
}
