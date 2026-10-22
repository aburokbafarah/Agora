import { useReducedMotion } from 'framer-motion'
import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts'
import type { ChartSpec } from '../data/types'

/** Read the design tokens so charts use the same colors as the rest of the page. */
function useTokens() {
  return useMemo(() => {
    const css = getComputedStyle(document.documentElement)
    const token = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback
    return {
      ink: token('--ink', '#0D0D0D'),
      paper: token('--paper', '#F6F4EE'),
      accent: token('--accent', '#FF3B1F'),
      muted: token('--muted', '#6B6B6B'),
      line: token('--line', '#0D0D0D1A'),
    }
  }, [])
}

const fmt = (v: unknown) => (typeof v === 'number' ? v.toLocaleString('en-US', { maximumFractionDigits: 1 }) : String(v))

/** One chart for one answer: ranked bars, a line over time, or a scatter of two measures. */
export default function AnswerChart({ spec }: { spec: ChartSpec }) {
  const t = useTokens()
  const animate = !useReducedMotion()
  const axis = { stroke: t.muted, tick: { fill: t.muted, fontSize: 12 }, tickLine: false }
  const tooltip = {
    contentStyle: { background: t.paper, border: `2px solid ${t.ink}`, borderRadius: 12, fontWeight: 600 },
    cursor: { fill: t.line },
    formatter: (value: unknown) => fmt(value),
  }

  let chart
  if (spec.type === 'bar') {
    // Horizontal bars so long names (counties, states) stay readable on phones.
    chart = (
      <ResponsiveContainer width="100%" height={Math.max(180, spec.data.length * 38 + 40)}>
        <BarChart data={spec.data} layout="vertical" margin={{ top: 8, right: 24, bottom: 8, left: 8 }}>
          <CartesianGrid horizontal={false} stroke={t.line} />
          <XAxis type="number" {...axis} tickFormatter={fmt} />
          <YAxis type="category" dataKey={spec.xKey} width={120} {...axis} />
          <Tooltip {...tooltip} />
          <Bar dataKey={spec.yKey} name={spec.yLabel} fill={t.accent} radius={[0, 6, 6, 0]} isAnimationActive={animate} />
        </BarChart>
      </ResponsiveContainer>
    )
  } else if (spec.type === 'line') {
    chart = (
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={spec.data} margin={{ top: 16, right: 24, bottom: 8, left: 8 }}>
          <CartesianGrid vertical={false} stroke={t.line} />
          <XAxis dataKey={spec.xKey} {...axis} />
          <YAxis {...axis} tickFormatter={fmt} width={56} />
          <Tooltip {...tooltip} cursor={{ stroke: t.line, strokeWidth: 2 }} />
          <Line dataKey={spec.yKey} name={spec.yLabel} stroke={t.accent} strokeWidth={3} dot={{ r: 4, fill: t.accent }} isAnimationActive={animate} />
        </LineChart>
      </ResponsiveContainer>
    )
  } else {
    chart = (
      <ResponsiveContainer width="100%" height={320}>
        <ScatterChart margin={{ top: 16, right: 24, bottom: 8, left: 8 }}>
          <CartesianGrid stroke={t.line} />
          <XAxis type="number" dataKey={spec.xKey} name={spec.xLabel} {...axis} tickFormatter={fmt} domain={['auto', 'auto']} />
          <YAxis type="number" dataKey={spec.yKey} name={spec.yLabel} {...axis} tickFormatter={fmt} width={64} domain={['auto', 'auto']} />
          <Tooltip
            cursor={{ strokeDasharray: '4 4', stroke: t.muted }}
            content={({ active, payload }) => {
              const point = active ? (payload?.[0]?.payload as Record<string, unknown> | undefined) : undefined
              if (!point) return null
              return (
                <div className="chart-tip" style={tooltip.contentStyle}>
                  {spec.labelKey && <strong>{String(point[spec.labelKey] ?? '')}</strong>}
                  <span>{spec.xLabel}: {fmt(point[spec.xKey])}</span>
                  <span>{spec.yLabel}: {fmt(point[spec.yKey])}</span>
                </div>
              )
            }}
          />
          <Scatter data={spec.data} name={spec.labelKey} fill={t.accent} isAnimationActive={animate} />
        </ScatterChart>
      </ResponsiveContainer>
    )
  }

  return (
    <figure className="answer-chart">
      <div aria-hidden="true">{chart}</div>
      <figcaption className="answer-axes">
        {spec.type === 'bar' ? `${spec.yLabel} by ${spec.xLabel}` : `${spec.yLabel} (up) vs ${spec.xLabel} (across)`}
      </figcaption>
      {/* The chart as a table, for screen readers. */}
      <table className="sr-only">
        <thead>
          <tr>
            {spec.labelKey && <th>{spec.labelKey}</th>}
            <th>{spec.xLabel}</th>
            <th>{spec.yLabel}</th>
          </tr>
        </thead>
        <tbody>
          {spec.data.map((point, i) => (
            <tr key={i}>
              {spec.labelKey && <td>{String(point[spec.labelKey] ?? '')}</td>}
              <td>{fmt(point[spec.xKey])}</td>
              <td>{fmt(point[spec.yKey])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
