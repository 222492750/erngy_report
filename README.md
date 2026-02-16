# Energy Report Dashboard

Dashboard for energy efficiency data: map view of buildings, municipality reports, and time-series.

## Repo structure

- **`server/`** – Node/Express API; serves buildings, province GeoJSON, municipality summary and timeseries.
- **`energy-dashboard/`** – Vite + React frontend with map (Leaflet or Google Maps) and reports.

## Run locally

1. **Backend**
   ```bash
   cd server
   npm install
   npm start
   ```
   API: `http://localhost:3000`

2. **Frontend**
   ```bash
   cd energy-dashboard
   npm install
   npm run dev
   ```
   App: `http://localhost:5173`

3. **Secrets (not in git)**  
   Copy env examples and add your keys locally:
   - `energy-dashboard/.env.example` → `energy-dashboard/.env` (e.g. `VITE_API_BASE`, optional `VITE_GOOGLE_MAPS_API_KEY`)
   - `server/.env.example` → `server/.env` (optional port, CORS, geocoder)

## Data

- Map buildings: `server/buildings_for_mapping_geocoded.csv`
- Municipality summary: `server/municipality_summary.csv`
- Province boundaries: `server/provinces.geojson`

Optional: XLSX files in `server/` for issued/registered buildings to (re)generate CSVs.
