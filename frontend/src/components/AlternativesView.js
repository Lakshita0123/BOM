import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

function AlternativesView({ bomId, apiBase }) {
  const [alternatives, setAlternatives] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedComponent, setExpandedComponent] = useState(null);

  const fetchAlternatives = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('[AlternativesView] Fetching alternatives for bomId:', bomId);
      const response = await axios.get(`${apiBase}/bom/${bomId}/alternatives`);
      console.log('[AlternativesView] Response:', response.data);
      setAlternatives(response.data.alternatives || {});
    } catch (err) {
      console.error('[AlternativesView] Error:', err);
      setError(err.response?.data?.error || err.message || 'Failed to fetch alternatives');
    } finally {
      setLoading(false);
    }
  }, [apiBase, bomId]);

  useEffect(() => {
    if (bomId) {
      fetchAlternatives();
    }
  }, [bomId, fetchAlternatives]);

  if (loading) return <div className="loader">Loading alternatives...</div>;

  const componentIds = Object.keys(alternatives);

  return (
    <div className="card">
      <h2 className="card-header">🔄 Component Alternatives & Comparisons</h2>

      {error && <div style={{ color: '#d32f2f', padding: '15px', background: '#ffebee', borderRadius: '4px', marginBottom: '20px' }}>
        ⚠️ {error}
      </div>}

      {componentIds.length === 0 ? (
        <p>No alternatives generated yet.</p>
      ) : (
        <div>
          {componentIds.map((componentId) => {
            const alts = alternatives[componentId] || [];
            if (alts.length === 0) return null;

            const bestAlt = alts[0];
            const isExpanded = expandedComponent === componentId;

            return (
              <div key={componentId} style={{ marginBottom: '20px', border: '1px solid #eee', borderRadius: '8px', overflow: 'hidden' }}>
                <button
                  onClick={() => setExpandedComponent(isExpanded ? null : componentId)}
                  style={{
                    width: '100%',
                    padding: '15px',
                    background: '#f5f5f5',
                    border: 'none',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontWeight: '500',
                  }}
                >
                  <span>
                    <strong>{bestAlt.original_mpn}</strong>
                    <span style={{ marginLeft: '15px', color: '#667eea', fontSize: '0.9rem' }}>
                      {alts.length} alternatives found
                    </span>
                  </span>
                  <span>{isExpanded ? '▼' : '▶'}</span>
                </button>

                {isExpanded && (
                  <div style={{ padding: '20px' }}>
                    <div className="table-wrapper">
                      <table>
                        <thead>
                          <tr>
                            <th>Rank</th>
                            <th>MPN</th>
                            <th>Manufacturer</th>
                            <th>Supplier</th>
                            <th>Price</th>
                            <th>Lead Time</th>
                            <th>Availability</th>
                            <th>Score</th>
                            <th>Spec Match</th>
                          </tr>
                        </thead>
                        <tbody>
                          {alts.map((alt, idx) => (
                            <tr key={alt.id}>
                              <td style={{ fontWeight: 'bold', color: '#667eea' }}>{idx + 1}</td>
                              <td style={{ fontFamily: 'monospace' }}>{alt.alternative_mpn}</td>
                              <td>{alt.alternative_manufacturer || '—'}</td>
                              <td>{alt.supplier}</td>
                              <td>${alt.price.toFixed(2)}</td>
                              <td>{alt.lead_time_days} days</td>
                              <td>{alt.availability_qty} units</td>
                              <td>
                                <span className={`score-badge ${alt.total_score >= 0.8 ? 'score-high' : alt.total_score >= 0.6 ? 'score-medium' : 'score-low'}`}>
                                  {(alt.total_score * 100).toFixed(0)}%
                                </span>
                              </td>
                              <td>
                                <span className={`score-badge ${alt.similarity_score >= 0.9 ? 'score-high' : alt.similarity_score >= 0.7 ? 'score-medium' : 'score-low'}`}>
                                  {(alt.similarity_score * 100).toFixed(0)}%
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {bestAlt && (
                      <div style={{ marginTop: '20px', padding: '15px', background: '#f9f9f9', borderRadius: '8px' }}>
                        <h4 style={{ color: '#667eea', marginBottom: '10px' }}>✨ Top Alternative Pros & Cons</h4>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                          <div>
                            <h5 style={{ color: '#4caf50', marginBottom: '8px' }}>Pros:</h5>
                            <div className="pros-cons">
                              {bestAlt.pros.map((pro, idx) => (
                                <div key={idx} className="pros-cons-item pro">{pro}</div>
                              ))}
                            </div>
                          </div>
                          <div>
                            <h5 style={{ color: '#f44336', marginBottom: '8px' }}>Cons:</h5>
                            <div className="pros-cons">
                              {bestAlt.cons.map((con, idx) => (
                                <div key={idx} className="pros-cons-item con">{con}</div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default AlternativesView;
