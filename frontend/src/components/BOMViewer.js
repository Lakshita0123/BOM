import React from 'react';

function BOMViewer({ bom }) {
  if (!bom || !bom.components) {
    return <div className="card"><p>No BOM data available</p></div>;
  }

  return (
    <div className="card">
      <h2 className="card-header">📊 BOM Viewer</h2>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px', marginBottom: '30px' }}>
        <div style={{ padding: '15px', background: '#f0f7ff', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.9rem', color: '#666' }}>Total Components</div>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#667eea' }}>
            {bom.components.length}
          </div>
        </div>
        <div style={{ padding: '15px', background: '#f0fff4', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.9rem', color: '#666' }}>Parse Confidence</div>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#4caf50' }}>
            {(bom.metadata.confidence_score * 100).toFixed(1)}%
          </div>
        </div>
        <div style={{ padding: '15px', background: '#fffbf0', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.9rem', color: '#666' }}>Parser</div>
          <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#f57f17' }}>
            {bom.metadata.parser_used}
          </div>
        </div>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Ref</th>
              <th>Description</th>
              <th>Manufacturer</th>
              <th>MPN</th>
              <th>Qty</th>
              <th>Unit</th>
              <th>Cost</th>
              <th>Confidence</th>
            </tr>
          </thead>
          <tbody>
            {bom.components.map((comp) => (
              <tr key={comp.id}>
                <td style={{ fontWeight: '500' }}>{comp.reference_designator}</td>
                <td>{comp.description}</td>
                <td>{comp.manufacturer || '—'}</td>
                <td style={{ fontFamily: 'monospace', fontSize: '0.9rem' }}>
                  {comp.manufacturer_part_number || '—'}
                </td>
                <td style={{ textAlign: 'center' }}>{comp.quantity}</td>
                <td>{comp.unit}</td>
                <td>${comp.cost_estimate ? comp.cost_estimate.toFixed(2) : '—'}</td>
                <td>
                  <span className={`score-badge ${comp.provenance.parser_confidence >= 0.9 ? 'score-high' : comp.provenance.parser_confidence >= 0.7 ? 'score-medium' : 'score-low'}`}>
                    {(comp.provenance.parser_confidence * 100).toFixed(0)}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: '30px', padding: '15px', background: '#f9f9f9', borderRadius: '8px', fontSize: '0.9rem', color: '#666' }}>
        <strong>Legend:</strong> Components are ranked by parse confidence. Missing values (—) may require manual verification or will be supplemented by alternative data sources.
      </div>
    </div>
  );
}

export default BOMViewer;
