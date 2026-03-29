import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts'

interface ScoreDataPoint {
  date: string
  score: number
}

interface ScoreTrendLineChartProps {
  data: ScoreDataPoint[]
  height?: number
}

const CustomDot = (props: { cx?: number; cy?: number; payload?: ScoreDataPoint }) => {
  const { cx, cy, payload } = props
  if (!cx || !cy || !payload) return null
  const color = payload.score >= 85 ? '#16a34a' : payload.score >= 60 ? '#d97706' : '#dc2626'
  return <circle cx={cx} cy={cy} r={5} fill={color} stroke="#fff" strokeWidth={2} />
}

export function ScoreTrendLineChart({ data, height = 200 }: ScoreTrendLineChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
        <Tooltip
          formatter={(value: number) => [`${value}점`, '총합위험도']}
          contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '12px' }}
        />
        <ReferenceLine y={85} stroke="#16a34a" strokeDasharray="4 4" strokeWidth={1.5} label={{ value: '정상', position: 'right', fontSize: 10, fill: '#16a34a' }} />
        <ReferenceLine y={60} stroke="#d97706" strokeDasharray="4 4" strokeWidth={1.5} label={{ value: '관심', position: 'right', fontSize: 10, fill: '#d97706' }} />
        <Line
          type="monotone"
          dataKey="score"
          stroke="#2563EB"
          strokeWidth={2.5}
          dot={<CustomDot />}
          activeDot={{ r: 7, fill: '#2563EB' }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
