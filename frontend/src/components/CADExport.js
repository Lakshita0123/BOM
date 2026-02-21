import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

function CADExport({ bomId, bom, apiBase }) {
  const [formats, setFormats] = useState([]);
  const [selectedFormat, setSelectedFormat] = useState('generic');
  const [includeAlternatives, setIncludeAlternatives] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const fetchFormats = useCallback(async () => {
    try {
      const response = await axios.get(`${apiBase}/cad-formats`);
      setFormats(response.data.formats);
    } catch (err) {
      setError('Failed to load CAD formats');
    }
  }, [apiBase]);

  useEffect(() => {
    fetchFormats();
  }, [fetchFormats]);

  const handleExport = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await axios.post(
        `${apiBase}/bom/${bomId}/cad-export`,
        {
          format: selectedFormat,
          includeAlternatives,
        },
        { responseType: 'blob' }
      );

      // Get filename from response headers or create default
      const contentDisposition = response.headers['content-disposition'];
      let filename = `${bom?.name || 'bom'}_export`;
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="?([^"]+)"?/);
        if (match) filename = match[1];
      } else {
        const format = formats.find(f => f.id === selectedFormat);
        filename += format?.extension || '.csv';
      }

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);

      setSuccess(`Successfully exported as ${selectedFormat.toUpperCase()}`);
    } catch (err) {
      setError('Export failed: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="cad-export">
      <h2>🔧 CAD Export</h2>
      <p>Export BOM data in CAD-compatible formats for use in your design tools.</p>

      {error && <div className="error-message">⚠️ {error}</div>}
      {success && <div className="success-message">✅ {success}</div>}

      <div className="export-options">
        <div className="option-group">
          <h3>Select Export Format</h3>
          <div className="format-grid">
            {formats.map((format) => (
              <label
                key={format.id}
                className={`format-option ${selectedFormat === format.id ? 'selected' : ''}`}
              >
                <input
                  type="radio"
                  name="format"
                  value={format.id}
                  checked={selectedFormat === format.id}
                  onChange={(e) => setSelectedFormat(e.target.value)}
                />
                <div className="format-info">
                  <strong>{format.name}</strong>
                  <span className="format-ext">{format.extension}</span>
                  <p>{format.description}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        <div className="option-group">
          <h3>Export Options</h3>
          <label className="checkbox-option">
            <input
              type="checkbox"
              checked={includeAlternatives}
              onChange={(e) => setIncludeAlternatives(e.target.checked)}
            />
            <span>Include alternative components</span>
          </label>
        </div>

        <div className="bom-summary">
          <h3>BOM Summary</h3>
          <div className="summary-grid">
            <div className="summary-item">
              <span className="summary-label">BOM Name:</span>
              <span className="summary-value">{bom?.name || 'Unknown'}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Components:</span>
              <span className="summary-value">{bom?.components?.length || 0}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Parser Used:</span>
              <span className="summary-value">{bom?.metadata?.parser_used || 'N/A'}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Confidence:</span>
              <span className="summary-value">
                {((bom?.metadata?.confidence_score || 0) * 100).toFixed(0)}%
              </span>
            </div>
          </div>
        </div>

        <button 
          className="export-btn"
          onClick={handleExport}
          disabled={loading || !bomId}
        >
          {loading ? 'Exporting...' : `Export as ${selectedFormat.toUpperCase()}`}
        </button>
      </div>

      <div className="format-details">
        <h3>Format Details</h3>
        <table className="format-table">
          <thead>
            <tr>
              <th>Format</th>
              <th>Tool</th>
              <th>Best For</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>KiCad CSV</td>
              <td>KiCad EDA</td>
              <td>Importing into KiCad's BOM manager</td>
            </tr>
            <tr>
              <td>Altium CSV</td>
              <td>Altium Designer</td>
              <td>ActiveBOM import, component management</td>
            </tr>
            <tr>
              <td>Eagle TXT</td>
              <td>Eagle/Autodesk</td>
              <td>Tab-separated for Eagle CAD</td>
            </tr>
            <tr>
              <td>Generic CSV</td>
              <td>Any</td>
              <td>Excel, Google Sheets, ERP systems</td>
            </tr>
            <tr>
              <td>Substitution Report</td>
              <td>Documentation</td>
              <td>Component substitution documentation</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default CADExport;
