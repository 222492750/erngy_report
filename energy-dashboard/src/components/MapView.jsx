// src/components/MapView.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, GeoJSON } from 'react-leaflet';
import chroma from 'chroma-js';
import 'leaflet/dist/leaflet.css';

export default function MapView({ api }) {
  const [points, setPoints] = useState([]);
  const [provinceGeo, setProvinceGeo] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const b = await api.fetchBuildings();
        if (!mounted) return;
        // parse numbers
        const pts = b.map(p => ({
          ...p,
          lat: parseFloat(p.lat),
          lon: parseFloat(p.lon),
          intensity: p.energy_intensity_kwh_m2 ? parseFloat(p.energy_intensity_kwh_m2) : null,
          total_kwh: p.total_kwh ? parseFloat(p.total_kwh) : null
        })).filter(p => p.lat && p.lon);
        setPoints(pts);

        const g = await api.fetchProvinceGeoJSON().catch(()=>null);
        if (g && mounted) setProvinceGeo(g);
      } catch (err) {
        console.error('Map load error', err);
      }
    }
    load();
    return () => { mounted = false; };
  }, [api]);

  const intensityScale = useMemo(() => {
    const intensities = points.map(p => p.intensity || 0);
    const min = intensities.length ? Math.max(0, Math.min(...intensities)) : 0;
    const max = intensities.length ? Math.max(...intensities) : 1;
    return chroma.scale(['#ffffcc','#ffeda0','#feb24c','#f03b20']).domain([min, max]);
  }, [points]);

  // default center (South Africa approx). Adjust as needed.
  const center = [-30.0, 24.0];

  const provinceStyle = useMemo(() => {
    if (!provinceGeo?.features?.length) return () => ({});
    const allTotals = provinceGeo.features.map(f => f.properties?.total_kwh || 0);
    const maxTot = Math.max(...allTotals, 1);
    return feature => {
      const tot = feature.properties?.total_kwh || 0;
      const frac = tot / maxTot;
      const fill = chroma.scale(['#f7fbff', '#08306b'])(frac).hex();
      return { fillColor: fill, weight: 1, color: '#333', fillOpacity: 0.6 };
    };
  }, [provinceGeo]);

  return (
    <div className="mapContainer card">
      <MapContainer center={center} zoom={6} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          url={import.meta.env.VITE_MAPBOX_KEY
            ? `https://api.mapbox.com/styles/v1/mapbox/streets-v11/tiles/{z}/{x}/{y}?access_token=${import.meta.env.VITE_MAPBOX_KEY}`
            : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'}
          attribution="&copy; OpenStreetMap contributors"
        />

        {points.map(pt => (
          <CircleMarker
            key={pt.id || `${pt.lat}_${pt.lon}`}
            center={[pt.lat, pt.lon]}
            radius={6}
            weight={1}
            fillOpacity={0.9}
            pathOptions={{ color: intensityScale(pt.intensity).hex(), fillColor: intensityScale(pt.intensity).hex() }}
          >
            <Popup>
              <div style={{ minWidth: 180 }}>
                <b>{pt.name || pt.building_name || 'Building'}</b><br/>
                Province: {pt.province || '—'}<br/>
                Municipality: {pt.municipality || '—'}<br/>
                Intensity: {pt.intensity != null ? pt.intensity.toFixed(2) + ' kWh/m²' : 'N/A'}<br/>
                Total kWh: {pt.total_kwh ? pt.total_kwh.toLocaleString() : 'N/A'}
              </div>
            </Popup>
          </CircleMarker>
        ))}

        {provinceGeo && (
          <GeoJSON data={provinceGeo} style={provinceStyle} />
        )}
      </MapContainer>

      <div className="mapLegend">
        <div style={{ fontSize: 12, fontWeight: 600 }}>Energy intensity</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {Array.from({ length: 6 }).map((_, i, arr) => {
            const t = i / (arr.length - 1);
            const c = intensityScale(t).hex();
            return <div key={i} style={{ width: 28, height: 10, background: c }} />;
          })}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#444', marginTop: 2 }}>
          <span>Low</span>
          <span>High</span>
        </div>
        {provinceGeo && (
          <div style={{ marginTop: 10, fontSize: 12 }}>
            <div style={{ fontWeight: 600 }}>Province heat (kWh)</div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              {['#f7fbff', '#c6dbef', '#6baed6', '#3182bd', '#08306b'].map((c, i) => (
                <div key={i} style={{ width: 28, height: 10, background: c }} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
