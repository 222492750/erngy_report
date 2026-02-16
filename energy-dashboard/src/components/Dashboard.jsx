// src/components/Dashboard.jsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import KpiCards from './KpiCards';

export default function Dashboard({ api }) {
  const [municipalitySummary, setMunicipalitySummary] = useState([]);
  const [timeseries, setTimeseries] = useState([]);
  const [overall, setOverall] = useState(null);
  const [year, setYear] = useState('2024');
  const [period, setPeriod] = useState('monthly'); // monthly | annual
  const [availableYears, setAvailableYears] = useState([]);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let active = true;
    async function load() {
      try {
        const [summary, ts, years] = await Promise.all([
          api.fetchMunicipalitySummary(),
          api.fetchMunicipalityTimeseries({ year, period }),
          api.fetchAvailableYears()
        ]);
        if (!active || requestId !== requestIdRef.current) return;

        setMunicipalitySummary(summary);
        setTimeseries(ts);
        setAvailableYears(years);

        if (years?.length && !years.includes(Number(year))) {
          const latest = Math.max(...years);
          setYear(String(latest));
        }

        const total_kwh = summary.reduce((s, r) => s + (parseFloat(r.total_kwh) || 0), 0);
        const smartCount = summary.reduce((s, r) => s + (parseFloat(r.smart_meters) || 0), 0);
        const buildings = summary.reduce((s, r) => s + (parseInt(r.buildings) || 0), 0);
        const renewable = summary.reduce((s, r) => s + (parseFloat(r.renewable_kwh) || 0), 0);
        setOverall({
          total_kwh,
          smart_meter_rate: buildings ? (smartCount / buildings) : null,
          renewable_share: total_kwh ? (renewable / total_kwh) : null
        });
      } catch (err) {
        console.error(err);
      }
    }
    load();
    return () => { active = false; };
  }, [api, year, period]);

  const grouped = useMemo(() => {
    // regroup per municipality for the selected year/period to show breakdowns
    const map = new Map();
    timeseries.forEach(row => {
      const key = row.municipality;
      const entry = map.get(key) || { municipality: key, rows: [], totals: { total_kwh: 0, grid_kwh: 0, gas_kwh: 0, solid_kwh: 0, liquid_kwh: 0, renewable_kwh: 0, smart_meters: 0, buildings: 0 } };
      entry.rows.push(row);
      entry.totals.total_kwh += Number(row.total_kwh) || 0;
      entry.totals.grid_kwh += Number(row.grid_kwh) || 0;
      entry.totals.gas_kwh += Number(row.gas_kwh) || 0;
      entry.totals.solid_kwh += Number(row.solid_kwh) || 0;
      entry.totals.liquid_kwh += Number(row.liquid_kwh) || 0;
      entry.totals.renewable_kwh += Number(row.renewable_kwh) || 0;
      entry.totals.smart_meters += Number(row.smart_meters) || 0;
      entry.totals.buildings += Number(row.buildings) || 0;
      map.set(key, entry);
    });
    return Array.from(map.values());
  }, [timeseries]);

  const monthlyRows = useMemo(() => {
    if (!timeseries.length) return [];
    return [...timeseries].sort((a, b) => {
      if (a.municipality === b.municipality) {
        return (a.month || 0) - (b.month || 0);
      }
      return a.municipality.localeCompare(b.municipality);
    });
  }, [timeseries]);

  return (
    <div className="dashboardColumn">
      <KpiCards summary={overall} />

      <div className="card" style={{ marginBottom: 12 }}>
        <h4>Automated Municipal Reports</h4>
        <div style={{ display: 'flex', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
          <label>Year:
            <select value={year} onChange={e => setYear(e.target.value)} style={{ marginLeft: 6 }}>
              {(availableYears.length ? availableYears : [2024, 2023]).map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </label>
          <label>Period:
            <select value={period} onChange={e => setPeriod(e.target.value)} style={{ marginLeft: 6 }}>
              <option value="monthly">Monthly</option>
              <option value="annual">Annual</option>
            </select>
          </label>
        </div>

        <div style={{ maxHeight: 320, overflowY: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left' }}>
                <th>Municipality</th>
                {period === 'monthly' && <th>Month</th>}
                <th>Total kWh</th>
                <th>Grid</th>
                <th>Gas</th>
                <th>Solid</th>
                <th>Liquid</th>
                <th>Renewable</th>
                <th>Smart meters</th>
                <th>Buildings</th>
              </tr>
            </thead>
            <tbody>
              {period === 'monthly'
                ? monthlyRows.map((row, idx) => (
                  <tr key={`${row.municipality}-${row.month}-${idx}`}>
                    <td>{row.municipality}</td>
                    <td>{row.month ?? '—'}</td>
                    <td>{Number(row.total_kwh || 0).toLocaleString()}</td>
                    <td>{Number(row.grid_kwh || 0).toLocaleString()}</td>
                    <td>{Number(row.gas_kwh || 0).toLocaleString()}</td>
                    <td>{Number(row.solid_kwh || 0).toLocaleString()}</td>
                    <td>{Number(row.liquid_kwh || 0).toLocaleString()}</td>
                    <td>{Number(row.renewable_kwh || 0).toLocaleString()}</td>
                    <td>{Number(row.smart_meters || 0)}</td>
                    <td>{Number(row.buildings || 0)}</td>
                  </tr>
                ))
                : grouped.map(g => (
                  <tr key={g.municipality}>
                    <td>{g.municipality}</td>
                    <td>{g.totals.total_kwh.toLocaleString()}</td>
                    <td>{g.totals.grid_kwh.toLocaleString()}</td>
                    <td>{g.totals.gas_kwh.toLocaleString()}</td>
                    <td>{g.totals.solid_kwh.toLocaleString()}</td>
                    <td>{g.totals.liquid_kwh.toLocaleString()}</td>
                    <td>{g.totals.renewable_kwh.toLocaleString()}</td>
                    <td>{g.totals.smart_meters}</td>
                    <td>{g.totals.buildings}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h4>Municipality Totals (snapshot)</h4>
        <div style={{maxHeight: 260, overflowY: 'auto'}}>
          <table style={{width: '100%', borderCollapse: 'collapse'}}>
            <thead>
              <tr style={{textAlign: 'left'}}>
                <th>Municipality</th>
                <th>Total kWh</th>
                <th>Buildings</th>
              </tr>
            </thead>
            <tbody>
              {municipalitySummary.slice(0, 20).map((m, idx) => (
                <tr key={`${m.municipality || m.name || 'row'}-${idx}`}>
                  <td>{m.municipality || m.name || '—'}</td>
                  <td>{m.total_kwh ? Number(m.total_kwh).toLocaleString() : '—'}</td>
                  <td>{m.buildings ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
