import React from 'react'
import QRCode from 'qrcode.react'
import Barcode from 'react-barcode'

/**
 * Product Label Preview Component
 * Displays product label with QR code and barcode in separate rounded boxes
 */
export default function ProductLabelPreview({ product }) {
  const {
    name = 'Product Name',
    custom_id = 'SKU-001',
    price = 0,
    internal_barcode,
    barcode_type = 'Code 128'
  } = product || {}

  // Generate QR code data (can include product URL, ID, or any other data)
  const qrData = JSON.stringify({
    name,
    sku: custom_id,
    price,
    barcode: internal_barcode || custom_id
  })

  const barcodeValue = internal_barcode || custom_id || '000000'

  return (
    <div style={{
      padding: '24px',
      background: '#FFFFFF',
      border: '1px solid #E5E5E5',
      borderRadius: '12px'
    }}>
      <h3 style={{
        fontSize: '18px',
        fontWeight: 700,
        color: '#000000',
        fontFamily: "'Inter', sans-serif",
        marginBottom: '20px',
        marginTop: 0
      }}>
        Label Preview
      </h3>

      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '16px'
      }}>
        {/* QR CODE Box */}
        <div style={{
          border: '3px solid #10B981',
          borderRadius: '16px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          background: '#FFFFFF'
        }}>
          {/* Product Info */}
          <div style={{ textAlign: 'center', marginBottom: '16px', width: '100%' }}>
            <h4 style={{
              fontSize: '16px',
              fontWeight: 700,
              color: '#000000',
              fontFamily: "'Inter', sans-serif",
              margin: '0 0 8px 0'
            }}>
              {name}
            </h4>
            <p style={{
              fontSize: '13px',
              color: '#666666',
              fontFamily: "'Inter', sans-serif",
              margin: '0 0 4px 0'
            }}>
              SKU: {custom_id}
            </p>
            <p style={{
              fontSize: '14px',
              fontWeight: 600,
              color: '#CA2A31',
              fontFamily: "'Inter', sans-serif",
              margin: 0
            }}>
              ₹{price}
            </p>
          </div>

          {/* QR CODE Label */}
          <p style={{
            fontSize: '11px',
            fontWeight: 700,
            color: '#666666',
            fontFamily: "'Inter', sans-serif",
            letterSpacing: '1px',
            marginBottom: '8px',
            textTransform: 'uppercase'
          }}>
            QR CODE
          </p>

          {/* QR Code */}
          <div style={{
            padding: '8px',
            background: '#FFFFFF',
            borderRadius: '8px'
          }}>
            <QRCode
              value={qrData}
              size={120}
              level="H"
              includeMargin={false}
            />
          </div>
        </div>

        {/* BARCODE Box */}
        <div style={{
          border: '3px solid #10B981',
          borderRadius: '16px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          background: '#FFFFFF'
        }}>
          {/* Product Info */}
          <div style={{ textAlign: 'center', marginBottom: '16px', width: '100%' }}>
            <h4 style={{
              fontSize: '16px',
              fontWeight: 700,
              color: '#000000',
              fontFamily: "'Inter', sans-serif",
              margin: '0 0 8px 0'
            }}>
              {name}
            </h4>
            <p style={{
              fontSize: '13px',
              color: '#666666',
              fontFamily: "'Inter', sans-serif",
              margin: '0 0 4px 0'
            }}>
              SKU: {custom_id}
            </p>
            <p style={{
              fontSize: '14px',
              fontWeight: 600,
              color: '#CA2A31',
              fontFamily: "'Inter', sans-serif",
              margin: 0
            }}>
              ₹{price}
            </p>
          </div>

          {/* BARCODE Label */}
          <p style={{
            fontSize: '11px',
            fontWeight: 700,
            color: '#666666',
            fontFamily: "'Inter', sans-serif",
            letterSpacing: '1px',
            marginBottom: '8px',
            textTransform: 'uppercase'
          }}>
            BARCODE
          </p>

          {/* Barcode */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center'
          }}>
            <Barcode
              value={barcodeValue}
              format={barcode_type === 'Code 128' ? 'CODE128' : 'CODE39'}
              width={2}
              height={80}
              displayValue={true}
              fontSize={12}
              margin={0}
            />
          </div>
        </div>
      </div>

      {/* Print Button */}
      <div style={{ marginTop: '20px', textAlign: 'center' }}>
        <button
          onClick={() => window.print()}
          style={{
            padding: '10px 24px',
            background: '#000000',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: 600,
            fontFamily: "'Inter', sans-serif",
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
          onMouseOver={(e) => e.target.style.background = '#CA2A31'}
          onMouseOut={(e) => e.target.style.background = '#000000'}
        >
          Print Labels
        </button>
      </div>

      {/* Print Styles */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #label-preview-print, #label-preview-print * {
            visibility: visible;
          }
          #label-preview-print {
            position: absolute;
            left: 0;
            top: 0;
          }
        }
      `}</style>
    </div>
  )
}
