import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

interface GradeData {
  grade: string
  danger: number
  attention: number
  normal: number
}

interface GradeComparisonBarChartProps {
  data: GradeData[]
  height?: number
}

export function GradeComparisonBarChart({ data, height = 220 }: GradeComparisonBarChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 48 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis
          dataKey="grade"
          tick={{ fontSize: 11, fill: '#6b7280' }}
          tickLine={false}
          axisLine={false}
          interval={0}
          angle={-40}
          textAnchor="end"
          height={60}
        />
        <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
        <Tooltip
          formatter={(value: number, name: string) => [
            `${value}명`,
            name === 'danger' ? '위험' : name === 'attention' ? '관심' : '정상',
          ]}
          contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '12px' }}
        />
        <Legend
          formatter={(value) =>
            value === 'danger' ? '위험' : value === 'attention' ? '관심' : '정상'
          }
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: '12px' }}
        />
        <Bar dataKey="danger" stackId="a" fill="#dc2626" radius={[0, 0, 0, 0]} />
        <Bar dataKey="attention" stackId="a" fill="#d97706" radius={[0, 0, 0, 0]} />
        <Bar dataKey="normal" stackId="a" fill="#16a34a" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
