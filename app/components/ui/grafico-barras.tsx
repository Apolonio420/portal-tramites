"use client"

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

interface DatoGrafico {
  label: string
  valor: number
}

interface GraficoBarrasProps {
  datos: DatoGrafico[]
  titulo: string
  color?: string
  altura?: number
  onBarClick?: (data: DatoGrafico) => void
}

export function GraficoBarras({ datos, titulo, color = "#00613c", altura = 300, onBarClick }: GraficoBarrasProps) {
  if (!datos || datos.length === 0) {
    return (
      <div className="w-full bg-white p-6 rounded-lg shadow-sm border">
        <h3 className="text-lg font-semibold mb-4 text-gray-800">{titulo}</h3>
        <div className="flex items-center justify-center h-48 text-gray-500 bg-gray-50 rounded-lg border-2 border-dashed">
          <div className="text-center">
            <div className="text-2xl mb-2">📊</div>
            <div>No hay datos para mostrar</div>
            <div className="text-sm mt-1">Ajuste los filtros para ver resultados</div>
          </div>
        </div>
      </div>
    )
  }

  const handleBarClick = (data: any) => {
    if (onBarClick && data && data.activePayload && data.activePayload[0]) {
      const clickedData = data.activePayload[0].payload
      onBarClick(clickedData)
    }
  }

  return (
    <div className="w-full bg-white p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow">
      <h3 className="text-lg font-semibold mb-4 text-gray-800">{titulo}</h3>
      <ResponsiveContainer width="100%" height={altura}>
        <BarChart
          data={datos}
          margin={{
            top: 20,
            right: 30,
            left: 20,
            bottom: 60, // Aumentado para textos largos
          }}
          onClick={handleBarClick}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey="label"
            stroke="#666"
            fontSize={12}
            angle={-45}
            textAnchor="end"
            height={80}
            interval={0} // Mostrar todas las etiquetas
          />
          <YAxis stroke="#666" fontSize={12} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#fff",
              border: "1px solid #ccc",
              borderRadius: "8px",
              fontSize: "12px",
              boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
            }}
            formatter={(value: number) => [value, "Cantidad"]}
            labelStyle={{ color: "#333", fontWeight: "500" }}
          />
          <Bar
            dataKey="valor"
            fill={color}
            radius={[4, 4, 0, 0]}
            cursor="pointer"
            className="hover:opacity-80 transition-opacity"
          />
        </BarChart>
      </ResponsiveContainer>
      {onBarClick && (
        <div className="text-xs text-gray-500 mt-2 text-center">Haga clic en las barras para filtrar los detalles</div>
      )}
    </div>
  )
}
