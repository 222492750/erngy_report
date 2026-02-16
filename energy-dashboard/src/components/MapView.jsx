// src/components/MapView.jsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, GeoJSON } from 'react-leaflet';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import chroma from 'chroma-js';
import 'leaflet/dist/leaflet.css';

import { useLoadScript, GoogleMap, Marker, InfoWindow, useGoogleMap } from '@react-google-maps/api';

const googleMapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || import.meta.env.GOOGLE_MAPS_API_KEY;
const DEFAULT_CENTER = { lat: -30.0, lng: 24.0 };
const MAP_CONTAINER_STYLE = { width: '100%', height: '100%' };

function FitBounds({ points, provinceGeo }) {
  const map = useMap();

  useEffect(() => {
    let bounds = null;
    if (points.length) {
      bounds = L.latLngBounds(points.map(p => [p.lat, p.lon]));
    }
    if (provinceGeo?.features?.length) {
      const geoBounds = L.geoJSON(provinceGeo).getBounds();
      if (geoBounds.isValid()) {
        bounds = bounds ? bounds.extend(geoBounds) : geoBounds;
      }
    }
    if (bounds && bounds.isValid()) {
      const ne = bounds.getNorthEast();
      const sw = bounds.getSouthWest();
      const isPoint = ne.lat === sw.lat && ne.lng === sw.lng;
      if (isPoint) {
        map.setView([ne.lat, ne.lng], 16, { animate: false });
      } else {
        map.fitBounds(bounds, { padding: [24, 24], maxZoom: 16 });
      }
    }
  }, [map, points, provinceGeo]);

  return null;
}

function GoogleMapBounds({ points, provinceGeo }) {
  const map = useGoogleMap();
  useEffect(() => {
    if (!map || (!points.length && !provinceGeo?.features?.length)) return;
    const bounds = new window.google.maps.LatLngBounds();
    points.forEach(p => bounds.extend({ lat: p.lat, lng: p.lon }));
    if (provinceGeo?.features?.length) {
      provinceGeo.features.forEach(f => {
        const coords = f.geometry?.coordinates;
        if (!coords) return;
        const ring = Array.isArray(coords[0][0]) ? coords[0] : coords;
        ring.forEach(c => {
          const lng = Array.isArray(c) ? c[0] : c;
          const lat = Array.isArray(c) ? c[1] : c;
          if (typeof lat === 'number' && typeof lng === 'number') bounds.extend({ lat, lng });
        });
      });
    }
    if (points.length || provinceGeo?.features?.length) {
      map.fitBounds(bounds, { top: 24, right: 24, bottom: 24, left: 24 });
    }
  }, [map, points, provinceGeo]);
  return null;
}

function GoogleMapDataLayer({ provinceGeoWithTotals, provinceStyle }) {
  const map = useGoogleMap();
  useEffect(() => {
    if (!map || !provinceGeoWithTotals?.features?.length) return;
    map.data.setStyle(feature => {
      const tot = feature.getProperty?.('total_kwh') ?? 0;
      const style = provinceStyle?.({ properties: { total_kwh: tot } }) ?? {};
      return {
        fillColor: style.fillColor || '#0868ac',
        fillOpacity: style.fillOpacity ?? 0.25,
        strokeWeight: style.weight ?? 1,
        strokeColor: style.color || 'rgba(51,51,51,0.5)',
      };
    });
    map.data.addGeoJson(provinceGeoWithTotals);
    return () => { map.data.forEach(f => map.data.remove(f)); };
  }, [map, provinceGeoWithTotals, provinceStyle]);
  return null;
}

function GoogleMapViewWrapper({
  points,
  provinceGeo,
  provinceGeoWithTotals,
  provinceStyle,
  provinceGeoForLegend,
  intensityScale,
  debugStats,
  mapSourceLabel,
}) {
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: googleMapsApiKey || '',
  });
  const [selectedPoint, setSelectedPoint] = useState(null);

  if (loadError) {
    return (
      <div className="mapContainer card">
        <div style={{ padding: 24, color: '#c00' }}>
          Failed to load Google Maps. Check your API key and ensure Maps JavaScript API is enabled.
        </div>
      </div>
    );
  }
  if (!isLoaded) {
    return (
      <div className="mapContainer card">
        <div style={{ padding: 24, color: '#666' }}>Loading Google Maps…</div>
      </div>
    );
  }
  return (
    <div className="mapContainer card">
      <GoogleMap
        mapContainerStyle={MAP_CONTAINER_STYLE}
        center={DEFAULT_CENTER}
        zoom={6}
        options={{ fullscreenControl: true, streetViewControl: true }}
      >
        <GoogleMapBounds points={points} provinceGeo={provinceGeoWithTotals} />
        {provinceGeoWithTotals?.features?.length > 0 && (
          <GoogleMapDataLayer provinceGeoWithTotals={provinceGeoWithTotals} provinceStyle={provinceStyle} />
        )}
        {points.map(pt => (
          <Marker
            key={pt.id || `${pt.lat}_${pt.lon}`}
            position={{ lat: pt.lat, lng: pt.lon }}
            onClick={() => setSelectedPoint(pt)}
            icon={{
              path: window.google?.maps.SymbolPath.CIRCLE,
              scale: 6,
              fillColor: intensityScale(pt.intensity ?? 0).hex(),
              fillOpacity: 0.5,
              strokeColor: intensityScale(pt.intensity ?? 0).hex(),
              strokeWeight: 1,
            }}
          />
        ))}
        {selectedPoint && (
          <InfoWindow
            position={{ lat: selectedPoint.lat, lng: selectedPoint.lon }}
            onCloseClick={() => setSelectedPoint(null)}
          >
            <div style={{ minWidth: 180 }}>
              <b>{selectedPoint.name || selectedPoint.building_name || 'Building'}</b><br/>
              Province: {selectedPoint.province || '—'}<br/>
              Municipality: {selectedPoint.municipality || '—'}<br/>
              Intensity: {selectedPoint.intensity != null ? selectedPoint.intensity.toFixed(2) + ' kWh/m²' : 'N/A'}<br/>
              Total kWh: {selectedPoint.total_kwh ? selectedPoint.total_kwh.toLocaleString() : 'N/A'}
            </div>
          </InfoWindow>
        )}
      </GoogleMap>

      <div className="mapLegend" style={{ top: 14, bottom: 'auto', right: 14, left: 'auto' }}>
        <div style={{ fontWeight: 600, marginBottom: 6 }}>Map debug</div>
        <div>Points: {debugStats.count}</div>
        <div>Lat: {debugStats.minLat != null ? `${debugStats.minLat.toFixed(4)} → ${debugStats.maxLat.toFixed(4)}` : '—'}</div>
        <div>Lon: {debugStats.minLon != null ? `${debugStats.minLon.toFixed(4)} → ${debugStats.maxLon.toFixed(4)}` : '—'}</div>
        <div style={{ marginTop: 6, fontSize: 11, color: '#555' }}>Source: {mapSourceLabel}</div>
      </div>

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
        {provinceGeoForLegend && (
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

export default function MapView({ api }) {
  const [points, setPoints] = useState([]);
  const [provinceGeo, setProvinceGeo] = useState(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let active = true;
    async function load() {
      try {
        const b = await api.fetchBuildings();
        if (!active || requestId !== requestIdRef.current) return;
        // parse numbers
        const pts = b.map(p => {
          let lat = Number(p.lat);
          let lon = Number(p.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

          // Heuristic for SA datasets if coordinates are swapped.
          const inSaBounds = lat >= -35 && lat <= -22 && lon >= 16 && lon <= 33;
          const inSaBoundsSwapped = lon >= -35 && lon <= -22 && lat >= 16 && lat <= 33;
          if (!inSaBounds && inSaBoundsSwapped) {
            [lat, lon] = [lon, lat];
          }

          return {
            ...p,
            lat,
            lon,
            intensity: Number.isFinite(Number(p.energy_intensity_kwh_m2)) ? Number(p.energy_intensity_kwh_m2) : null,
            total_kwh: Number.isFinite(Number(p.total_kwh)) ? Number(p.total_kwh) : null
          };
        }).filter(Boolean);
        setPoints(pts);

        const g = await api.fetchProvinceGeoJSON().catch(()=>null);
        if (g && active && requestId === requestIdRef.current) setProvinceGeo(g);
      } catch (err) {
        console.error('Map load error', err);
      }
    }
    load();
    return () => { active = false; };
  }, [api]);

  const intensityScale = useMemo(() => {
    const intensities = points.map(p => p.intensity || 0);
    const min = intensities.length ? Math.max(0, Math.min(...intensities)) : 0;
    const max = intensities.length ? Math.max(...intensities) : 1;
    return chroma.scale(['#ffffcc','#ffeda0','#feb24c','#f03b20']).domain([min, max]);
  }, [points]);

  // default center (South Africa approx).
  const center = [-30.0, 24.0];

  const provinceGeoWithTotals = useMemo(() => {
    if (!provinceGeo?.features?.length || !points.length) return provinceGeo;
    const totalsByProvince = new Map();
    points.forEach(pt => {
      if (!pt.province) return;
      totalsByProvince.set(
        pt.province,
        (totalsByProvince.get(pt.province) || 0) + (pt.total_kwh || 0)
      );
    });
    return {
      ...provinceGeo,
      features: provinceGeo.features.map(f => {
        const name = f.properties?.name;
        const total_kwh = f.properties?.total_kwh ?? totalsByProvince.get(name) ?? 0;
        return {
          ...f,
          properties: { ...f.properties, total_kwh }
        };
      })
    };
  }, [provinceGeo, points]);

  const provinceStyle = useMemo(() => {
    if (!provinceGeoWithTotals?.features?.length) return () => ({});
    const allTotals = provinceGeoWithTotals.features.map(f => f.properties?.total_kwh || 0);
    const maxTot = Math.max(...allTotals, 1);
    return feature => {
      const tot = feature.properties?.total_kwh || 0;
      const frac = tot / maxTot;
      const fill = chroma.scale(['#f7fbff', '#08306b'])(frac).hex();
      return { fillColor: fill, weight: 1, color: 'rgba(51,51,51,0.5)', fillOpacity: 0.25 };
    };
  }, [provinceGeoWithTotals]);

  const onEachProvince = useMemo(() => {
    return (feature, layer) => {
      const name = feature?.properties?.name || 'Province';
      layer.bindTooltip(name, {
        direction: 'center',
        permanent: false,
        className: 'provinceLabel'
      });
    };
  }, []);

  const mapProvider = googleMapsApiKey ? 'google' : (import.meta.env.VITE_MAP_PROVIDER || 'osm');
  const mapboxKey = import.meta.env.VITE_MAPBOX_KEY;
  const tileUrl = mapProvider === 'mapbox' && mapboxKey
    ? `https://api.mapbox.com/styles/v1/mapbox/streets-v11/tiles/{z}/{x}/{y}?access_token=${mapboxKey}`
    : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
  const attribution = mapProvider === 'mapbox' && mapboxKey
    ? '© Mapbox © OpenStreetMap contributors'
    : '&copy; OpenStreetMap contributors';

  const [selectedPoint, setSelectedPoint] = useState(null);

  const debugStats = useMemo(() => {
    if (!points.length) {
      return { count: 0, minLat: null, maxLat: null, minLon: null, maxLon: null };
    }
    let minLat = points[0].lat;
    let maxLat = points[0].lat;
    let minLon = points[0].lon;
    let maxLon = points[0].lon;
    points.forEach(p => {
      minLat = Math.min(minLat, p.lat);
      maxLat = Math.max(maxLat, p.lat);
      minLon = Math.min(minLon, p.lon);
      maxLon = Math.max(maxLon, p.lon);
    });
    return { count: points.length, minLat, maxLat, minLon, maxLon };
  }, [points]);

  const mapSourceLabel = mapProvider === 'google' ? 'Google Maps' : (mapProvider === 'mapbox' && mapboxKey ? 'Mapbox' : 'OpenStreetMap');

  if (googleMapsApiKey) {
    return (
      <GoogleMapViewWrapper
        points={points}
        provinceGeo={provinceGeo}
        provinceGeoWithTotals={provinceGeoWithTotals}
        provinceStyle={provinceStyle}
        provinceGeoForLegend={provinceGeo}
        intensityScale={intensityScale}
        debugStats={debugStats}
        mapSourceLabel={mapSourceLabel}
      />
    );
  }

  return (
    <div className="mapContainer card">
      <MapContainer center={center} zoom={6} style={{ height: '100%', width: '100%' }}>
        <FitBounds points={points} provinceGeo={provinceGeoWithTotals} />
        <TileLayer
          url={tileUrl}
          attribution={attribution}
        />

        {points.map(pt => (
          <CircleMarker
            key={pt.id || `${pt.lat}_${pt.lon}`}
            center={[pt.lat, pt.lon]}
            radius={6}
            weight={1}
            fillOpacity={0.5}
            pathOptions={{ color: intensityScale(pt.intensity ?? 0).hex(), fillColor: intensityScale(pt.intensity ?? 0).hex(), opacity: 0.7 }}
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

        {provinceGeoWithTotals && (
          <GeoJSON data={provinceGeoWithTotals} style={provinceStyle} onEachFeature={onEachProvince} />
        )}
      </MapContainer>

      <div className="mapLegend" style={{ top: 14, bottom: 'auto', right: 14, left: 'auto' }}>
        <div style={{ fontWeight: 600, marginBottom: 6 }}>Map debug</div>
        <div>Points: {debugStats.count}</div>
        <div>Lat: {debugStats.minLat != null ? `${debugStats.minLat.toFixed(4)} → ${debugStats.maxLat.toFixed(4)}` : '—'}</div>
        <div>Lon: {debugStats.minLon != null ? `${debugStats.minLon.toFixed(4)} → ${debugStats.maxLon.toFixed(4)}` : '—'}</div>
        <div style={{ marginTop: 6, fontSize: 11, color: '#555' }}>
          Source: {mapSourceLabel}
        </div>
      </div>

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
