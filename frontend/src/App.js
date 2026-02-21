import React, { useState } from 'react';
import axios from 'axios';
import './App.css';
import BOMUpload from './components/BOMUpload';
import BOMViewer from './components/BOMViewer';
import AlternativesView from './components/AlternativesView';
import ReportGenerator from './components/ReportGenerator';
import CADExport from './components/CADExport';

const API_BASE = 'http://localhost:3001/api';

function App() {
  const [bomId, setBomId] = useState(null);
  const [bom, setBom] = useState(null);
  const [currentTab, setCurrentTab] = useState('upload');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleBOMUpload = async (csvContent, filename) => {
    setLoading(true);
    setError(null);
    try {
      console.log('Uploading BOM:', { contentLength: csvContent?.length, filename });
      
      const response = await axios.post(`${API_BASE}/bom/upload`, {
        content: csvContent,
        filename,
      });

      console.log('Upload response:', response.data);
      
      setBomId(response.data.bom_id);
      const bomResponse = await axios.get(`${API_BASE}/bom/${response.data.bom_id}`);
      setBom(bomResponse.data);
      setCurrentTab('viewer');
    } catch (err) {
      console.error('Upload error:', err);
      const errorMsg = err.response?.data?.error || err.message || 'Upload failed - check console for details';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshBOM = async () => {
    if (bomId) {
      try {
        const response = await axios.get(`${API_BASE}/bom/${bomId}`);
        setBom(response.data);
      } catch (err) {
        setError('Failed to refresh BOM');
      }
    }
  };

  return (
    <div className="App">
      <header className="app-header">
        <h1>📦 BOM AI Interface</h1>
        <p>Intelligent Bill of Materials Component Comparison & Analysis</p>
      </header>

      <nav className="app-nav">
        <button
          className={`nav-btn ${currentTab === 'upload' ? 'active' : ''}`}
          onClick={() => setCurrentTab('upload')}
        >
          Upload BOM
        </button>
        <button
          className={`nav-btn ${currentTab === 'viewer' ? 'active' : ''}`}
          onClick={() => setCurrentTab('viewer')}
          disabled={!bomId}
        >
          BOM Viewer
        </button>
        <button
          className={`nav-btn ${currentTab === 'alternatives' ? 'active' : ''}`}
          onClick={() => setCurrentTab('alternatives')}
          disabled={!bomId}
        >
          Alternatives
        </button>
        <button
          className={`nav-btn ${currentTab === 'report' ? 'active' : ''}`}
          onClick={() => setCurrentTab('report')}
          disabled={!bomId}
        >
          Generate Report
        </button>
        <button
          className={`nav-btn ${currentTab === 'cad-export' ? 'active' : ''}`}
          onClick={() => setCurrentTab('cad-export')}
          disabled={!bomId}
        >
          CAD Export
        </button>
      </nav>

      {error && (
        <div className="error-banner">
          ⚠️ {error}
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      <main className="app-main">
        {loading && <div className="loader">Loading...</div>}

        {currentTab === 'upload' && <BOMUpload onUpload={handleBOMUpload} loading={loading} />}

        {currentTab === 'viewer' && bom && <BOMViewer bom={bom} apiBase={API_BASE} />}

        {currentTab === 'alternatives' && bomId && (
          <AlternativesView bomId={bomId} apiBase={API_BASE} />
        )}

        {currentTab === 'report' && bomId && (
          <ReportGenerator bomId={bomId} bom={bom} apiBase={API_BASE} />
        )}

        {currentTab === 'cad-export' && bomId && (
          <CADExport bomId={bomId} bom={bom} apiBase={API_BASE} />
        )}
      </main>

      {bomId && (
        <footer className="app-footer">
          <p>Current BOM: {bom?.name || bomId}</p>
          <button onClick={handleRefreshBOM}>Refresh</button>
        </footer>
      )}
    </div>
  );
}

export default App;
