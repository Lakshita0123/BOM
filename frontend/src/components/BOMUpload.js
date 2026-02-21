import React, { useState } from 'react';

function BOMUpload({ onUpload, loading }) {
  const [csvContent, setCsvContent] = useState('');
  const [filename, setFilename] = useState('');

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFilename(file.name);
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target.result;
        console.log('File loaded:', file.name, 'Size:', content?.length);
        setCsvContent(content);
      };
      reader.onerror = (error) => {
        console.error('File read error:', error);
        alert('Error reading file: ' + error);
      };
      reader.readAsText(file);
    }
  };

  const handlePasteCSV = (e) => {
    setCsvContent(e.target.value);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!csvContent || !csvContent.trim()) {
      alert('Please provide BOM data - either upload a file or paste CSV content');
      return;
    }
    // Check if content looks like CSV
    const lines = csvContent.trim().split('\n');
    if (lines.length < 2) {
      alert('BOM must have at least a header row and one data row');
      return;
    }
    console.log('Submitting BOM:', { lines: lines.length, preview: csvContent.substring(0, 200) });
    onUpload(csvContent, filename || 'BOM-Import');
  };

  return (
    <div className="card">
      <h2 className="card-header">📤 Upload Bill of Materials</h2>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Option 1: Upload CSV File</label>
          <input type="file" accept=".csv" onChange={handleFileChange} disabled={loading} />
        </div>

        <div className="form-group">
          <label>Option 2: Paste CSV Content</label>
          <textarea
            value={csvContent}
            onChange={handlePasteCSV}
            placeholder={`Ref,Description,Manufacturer,MPN,Qty,Unit Cost
U1,Microcontroller,STMicroelectronics,STM32F407VG,1,8.50
R1,10k Resistor,Vishay,RC0603FR-0710K,100,0.05
C1,100nF Capacitor,Murata,GRM188R61A104KA01L,200,0.08`}
            disabled={loading}
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Processing...' : '✅ Upload & Parse BOM'}
        </button>
      </form>

      <div style={{ marginTop: '30px', padding: '20px', background: '#f5f5f5', borderRadius: '8px' }}>
        <h3>📋 BOM Format Requirements</h3>
        <ul style={{ marginLeft: '20px', lineHeight: '1.8' }}>
          <li><strong>Required columns:</strong> At least one of: Ref, Reference, Designator OR Description</li>
          <li><strong>Recommended columns:</strong> Manufacturer, MPN (Part Number), Qty (Quantity)</li>
          <li><strong>Optional columns:</strong> Unit, Footprint, Cost, Supplier, Notes</li>
          <li><strong>Format:</strong> CSV with header row and data rows below</li>
          <li><strong>Smart detection:</strong> Column names are case-insensitive and support common aliases</li>
        </ul>
      </div>
    </div>
  );
}

export default BOMUpload;
