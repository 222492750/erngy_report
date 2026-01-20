// src/App.jsx
import React from 'react';
import './index.css';
import MapView from './components/MapView';
import Dashboard from './components/Dashboard';
import * as api from './api';

function App() {
  return (
    <div className="app">
      <div className="mapColumn">
        <MapView api={api} />
      </div>
      <div className="dashboardColumn">
        <Dashboard api={api} />
      </div>
    </div>
  );
}

export default App;
