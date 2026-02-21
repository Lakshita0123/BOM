import React, { useState } from 'react';
import axios from 'axios';

function ReportGenerator({ bomId, bom, apiBase }) {
  const [format, setFormat] = useState('json');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleGenerateReport = async () => {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      console.log('[ReportGenerator] Generating report for bomId:', bomId, 'format:', format);
      const response = await axios.post(
        `${apiBase}/bom/${bomId}/report`,
        {
          format,
          includeExecutiveSummary: true,
          includeDetailedAnalysis: true,
          includeProsCons: true,
        },
        { responseType: 'blob' }
      );

      console.log('[ReportGenerator] Response received, creating download');
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const ext = format === 'xlsx' ? 'csv' : format; // xlsx is actually csv
      link.setAttribute('download', `BOM-Report-${new Date().toISOString().split('T')[0]}.${ext}`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error('[ReportGenerator] Error:', err);
      // Try to read error from blob
      let errorMsg = 'Failed to generate report';
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const parsed = JSON.parse(text);
          errorMsg = parsed.error || errorMsg;
        } catch (e) {
          // Ignore parsing errors
        }
      } else {
        errorMsg = err.response?.data?.error || err.message || errorMsg;
      }
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2 className="card-header">📋 Generate Comparison Report</h2>

      {error && (
        <div style={{ color: '#d32f2f', padding: '15px', background: '#ffebee', borderRadius: '4px', marginBottom: '20px' }}>
          ⚠️ {error}
        </div>
      )}

      {success && (
        <div style={{ color: '#388e3c', padding: '15px', background: '#e8f5e9', borderRadius: '4px', marginBottom: '20px' }}>
          ✅ Report generated and downloaded successfully!
        </div>
      )}

      <div className="form-group">
        <label>Report Format:</label>
        <div style={{ display: 'flex', gap: '15px' }}>
          {['json', 'xlsx', 'pdf'].map((fmt) => (
            <label key={fmt} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input
                type="radio"
                name="format"
                value={fmt}
                checked={format === fmt}
                onChange={(e) => setFormat(e.target.value)}
                style={{ width: 'auto' }}
              />
              <span style={{ fontWeight: format === fmt ? '600' : '400', textTransform: 'uppercase' }}>
                {fmt}
              </span>
            </label>
          ))}
        </div>
      </div>

      <button
        onClick={handleGenerateReport}
        disabled={loading}
        className="btn btn-primary"
        style={{ marginBottom: '30px' }}
      >
        {loading ? '⏳ Generating...' : '📥 Download Report'}
      </button>

      <div style={{ padding: '20px', background: '#f5f5f5', borderRadius: '8px' }}>
        <h3 style={{ color: '#667eea', marginBottom: '15px' }}>📊 Report Contents</h3>
        <ul style={{ marginLeft: '20px', lineHeight: '1.8' }}>
          <li><strong>Executive Summary:</strong> Total components, alternatives found, estimated cost savings</li>
          <li><strong>Component Analysis:</strong> Original specifications vs. recommended alternatives</li>
          <li><strong>Pros & Cons:</strong> Detailed evaluation of each alternative including cost, availability, and lead time</li>
          <li><strong>Supplier Data:</strong> Links to component datasheets and supplier pages</li>
          <li><strong>Format:</strong> Optimized for {format.toUpperCase()} with export-ready data</li>
        </ul>
      </div>

      {bom && (
        <div style={{ marginTop: '30px', padding: '20px', background: '#f0f7ff', borderRadius: '8px' }}>
          <h4 style={{ color: '#667eea', marginBottom: '10px' }}>📦 BOM Summary</h4>
          <p><strong>Name:</strong> {bom.name}</p>
          <p><strong>Components:</strong> {bom.components.length}</p>
          <p><strong>Uploaded:</strong> {new Date(bom.uploaded_at).toLocaleDateString()}</p>
        </div>
      )}
    </div>
  );
}

export default ReportGenerator;
