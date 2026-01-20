// src/components/KpiCards.jsx
import React from 'react';

function statFmt(n) {
  if (n == null) return '—';
  if (typeof n === 'number') return n.toLocaleString();
  return n;
}

export default function KpiCards({ summary }) {
  // summary: an object with overall totals, e.g. { total_kwh, smart_meter_rate, renewable_share, top_buildings: [] }
  const total = summary?.total_kwh ?? null;
  const smart = summary?.smart_meter_rate ?? null;
  const renew = summary?.renewable_share ?? null;

  return (
    <div className="card">
      <h3>Municipality Summary</h3>
      <div className="kpiRow">
        <div className="kpi">
          <div style={{fontSize: 12, color: '#666'}}>Total Energy (kWh)</div>
          <div style={{fontSize: 20, fontWeight: 700}}>{statFmt(total)}</div>
        </div>

        <div className="kpi">
          <div style={{fontSize: 12, color: '#666'}}>Smart Meter Adoption</div>
          <div style={{fontSize: 20, fontWeight: 700}}>{smart != null ? (smart*100).toFixed(1) + '%' : '—'}</div>
        </div>

        <div className="kpi">
          <div style={{fontSize: 12, color: '#666'}}>Renewable Share</div>
          <div style={{fontSize: 20, fontWeight: 700}}>{renew != null ? (renew*100).toFixed(1) + '%' : '—'}</div>
        </div>

      </div>
      {/* more content (top inefficient buildings, etc.) can be added here */}
    </div>
  );
}
