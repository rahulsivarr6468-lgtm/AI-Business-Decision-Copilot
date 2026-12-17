import React from 'react'

export default function KPICard({ title, value, sub, color, trend }) {
  const isPositive = trend > 0 || (typeof value === 'string' && value.startsWith('+'))

  return (
    <div style={{
      background: 'var(--bg-card)',
      borderRadius: 'var(--radius-lg)',
      padding: '18px 20px',
      border: '1px solid var(--border-subtle)',
      boxShadow: 'var(--shadow-card)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      minWidth: 170,
      transition: 'border-color 0.15s ease',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{
          fontSize: '11px',
          fontWeight: 600,
          color: 'var(--text-secondary)',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
        }}>
          {title}
        </span>
        {trend !== undefined && (
          <span style={{
            fontSize: '11px',
            fontWeight: 600,
            padding: '2px 6px',
            borderRadius: '4px',
            background: isPositive ? 'var(--bg-success-subtle)' : 'var(--bg-danger-subtle)',
            color: isPositive ? 'var(--color-success-text)' : 'var(--color-danger-text)',
          }}>
            {trend > 0 ? `+${trend}%` : `${trend}%`}
          </span>
        )}
      </div>

      <div style={{
        fontSize: '24px',
        fontWeight: 700,
        color: color || 'var(--text-primary)',
        letterSpacing: '-0.02em',
        fontVariantNumeric: 'tabular-nums',
      }}>
        {value}
      </div>

      {sub && (
        <div style={{
          fontSize: '12px',
          color: 'var(--text-muted)',
          marginTop: 6,
          lineHeight: 1.3,
        }}>
          {sub}
        </div>
      )}
    </div>
  )
}
