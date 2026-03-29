import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import type { RiskLevel } from '@/types/common.types'

interface RiskLevelPieChartProps {
  data: Record<RiskLevel, number>
}

const COLORS: Record<RiskLevel, string> = {
  danger: '#dc2626',
  attention: '#d97706',
  normal: '#16a34a',
}

const LABELS: Record<RiskLevel, string> = {
  danger: '위험',
  attention: '관심',
  normal: '정상',
}

export function RiskLevelPieChart({ data }: RiskLevelPieChartProps) {
  const chartData = (['danger', 'attention', 'normal'] as RiskLevel[])
    .map((level) => ({ name: LABELS[level], value: data[level], color: COLORS[level] }))
    .filter((d) => d.value > 0)

  const total = chartData.reduce((sum, d) => sum + d.value, 0)

  return (
    <div className="flex items-center gap-6">
      <ResponsiveContainer width={180} height={180}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={52}
            outerRadius={80}
            paddingAngle={2}
            dataKey="value"
          >
            {chartData.map((entry, index) => (
              <Cell key={index} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip formatter={(value: number) => [`${value}명`, '']} />
        </PieChart>
      </ResponsiveContainer>

      <div className="space-y-3">
        {chartData.map((d) => (
          <div key={d.name} className="flex items-center gap-3">
            <span className="inline-block w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: d.color }} />
            <span className="text-sm text-gray-600 w-8">{d.name}</span>
            <span className="text-sm font-semibold text-gray-800">{d.value}명</span>
            {total > 0 && (
              <span className="text-xs text-gray-400">({Math.round((d.value / total) * 100)}%)</span>
            )}
          </div>
        ))}
        <div className="pt-2 border-t border-gray-100">
          <span className="text-xs text-gray-400">전체 </span>
          <span className="text-sm font-semibold text-gray-700">{total}명</span>
        </div>
      </div>
    </div>
  )
}
