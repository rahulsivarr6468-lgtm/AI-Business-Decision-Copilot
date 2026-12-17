import React from 'react'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'

const fmt = (v) => v >= 1e7 ? `₹${(v / 1e7).toFixed(1)}Cr` : v >= 1e5 ? `₹${(v / 1e5).toFixed(1)}L` : `₹${(v / 1000).toFixed(1)}K`

export default function RevenueChart({ data = [], title = 'Revenue Trend' }) {
  return (
    <div style={{ background: '#1e293b', borderRadius: 12, padding: '20px 22px', border: '1px solid #334155' }}>
      <h3 style={{ margin: '0 0 18px', fontSize: 14, color: '#94a3b8', fontWeight: 500 }}>{title}</h3>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis dataKey="period" tick={{ fill: '#475569', fontSize: 11 }} tickLine={false} />
          <YAxis tickFormatter={fmt} tick={{ fill: '#475569', fontSize: 11 }} tickLine={false} axisLine={false} />
          <Tooltip
            contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 8 }}
            labelStyle={{ color: '#94a3b8' }}
            formatter={(v, name) => [`₹${v.toLocaleString()}`, name]}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: '#64748b' }} />
          <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#38bdf8" strokeWidth={2} fill="url(#revGrad)" />
          <Area type="monotone" dataKey="profit" name="Profit" stroke="#10b981" strokeWidth={2} fill="url(#profGrad)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
