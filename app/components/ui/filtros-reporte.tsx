"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Filter, RefreshCw, Download, X } from "lucide-react"

export interface FiltrosReporte {
  fechaInicio?: string
  fechaFin?: string
  estado?: string
  categoria?: string
  motivo?: string
}

interface FiltrosReporteProps {
  filtros: FiltrosReporte
  onFiltrosChange: (filtros: FiltrosReporte) => void
  onExportar?: (formato: "xlsx" | "csv") => void
  cargando?: boolean
  loading?: boolean
}

const ESTADOS = [
  { valor: "nuevo", etiqueta: "Nuevo" },
  { valor: "en_proceso", etiqueta: "En Proceso" },
  { valor: "resuelto", etiqueta: "Resuelto" },
  { valor: "cerrado", etiqueta: "Cerrado" },
]

const CATEGORIAS = [
  { valor: "CARTILLA", etiqueta: "Cartilla" },
  { valor: "RED DE FARMACIAS", etiqueta: "Red de Farmacias" },
  { valor: "PLAN MATERNO INFANTIL", etiqueta: "Plan Materno Infantil" },
  { valor: "CONSULTA AFILIATORÍA", etiqueta: "Consulta Afiliatoría" },
]

export function FiltrosReporte({ filtros, onFiltrosChange, onExportar, cargando, loading }: FiltrosReporteProps) {
  const isLoading = cargando || loading

  const actualizarFiltro = (campo: keyof FiltrosReporte, valor: string) => {
    if (valor === "all") valor = ""
    onFiltrosChange({
      ...filtros,
      [campo]: valor || undefined,
    })
  }

  const limpiarFiltros = () => {
    onFiltrosChange({
      fechaInicio: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      fechaFin: new Date().toISOString().split("T")[0],
    })
  }

  const removerFiltro = (campo: keyof FiltrosReporte) => {
    const nuevosFiltros = { ...filtros }
    delete nuevosFiltros[campo]
    onFiltrosChange(nuevosFiltros)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Filter className="h-5 w-5" />
          Filtros de Reporte
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Fecha Inicio */}
          <div className="space-y-2">
            <Label htmlFor="fechaInicio">Fecha Inicio</Label>
            <Input
              id="fechaInicio"
              type="date"
              value={filtros.fechaInicio || ""}
              onChange={(e) => actualizarFiltro("fechaInicio", e.target.value)}
              disabled={isLoading}
            />
          </div>

          {/* Fecha Fin */}
          <div className="space-y-2">
            <Label htmlFor="fechaFin">Fecha Fin</Label>
            <Input
              id="fechaFin"
              type="date"
              value={filtros.fechaFin || ""}
              onChange={(e) => actualizarFiltro("fechaFin", e.target.value)}
              disabled={isLoading}
            />
          </div>

          {/* Estado */}
          <div className="space-y-2">
            <Label>Estado</Label>
            <Select
              value={filtros.estado || "all"}
              onValueChange={(value) => actualizarFiltro("estado", value)}
              disabled={isLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Todos los estados" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                {ESTADOS.map((estado) => (
                  <SelectItem key={estado.valor} value={estado.valor}>
                    {estado.etiqueta}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Categoría */}
          <div className="space-y-2">
            <Label>Categoría</Label>
            <Select
              value={filtros.categoria || "all"}
              onValueChange={(value) => actualizarFiltro("categoria", value)}
              disabled={isLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Todas las categorías" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las categorías</SelectItem>
                {CATEGORIAS.map((categoria) => (
                  <SelectItem key={categoria.valor} value={categoria.valor}>
                    {categoria.etiqueta}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="motivo">Motivo</Label>
            <Input
              id="motivo"
              type="text"
              value={filtros.motivo || ""}
              onChange={(e) => actualizarFiltro("motivo", e.target.value)}
              placeholder="Buscar por motivo..."
              disabled={isLoading}
            />
          </div>
        </div>

        {(filtros.estado || filtros.categoria || filtros.motivo) && (
          <div className="flex flex-wrap gap-2 pt-2 border-t">
            <span className="text-sm text-gray-600 font-medium">Filtros activos:</span>
            {filtros.estado && (
              <div className="flex items-center gap-1 bg-blue-100 text-blue-800 px-2 py-1 rounded-md text-sm">
                Estado: {ESTADOS.find((e) => e.valor === filtros.estado)?.etiqueta || filtros.estado}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-4 w-4 p-0 hover:bg-blue-200"
                  onClick={() => removerFiltro("estado")}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            )}
            {filtros.categoria && (
              <div className="flex items-center gap-1 bg-green-100 text-green-800 px-2 py-1 rounded-md text-sm">
                Categoría: {CATEGORIAS.find((c) => c.valor === filtros.categoria)?.etiqueta || filtros.categoria}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-4 w-4 p-0 hover:bg-green-200"
                  onClick={() => removerFiltro("categoria")}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            )}
            {filtros.motivo && (
              <div className="flex items-center gap-1 bg-purple-100 text-purple-800 px-2 py-1 rounded-md text-sm">
                Motivo: {filtros.motivo}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-4 w-4 p-0 hover:bg-purple-200"
                  onClick={() => removerFiltro("motivo")}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Botones de acción */}
        <div className="flex flex-wrap gap-2 pt-4 border-t">
          <Button variant="outline" onClick={limpiarFiltros} disabled={isLoading}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Limpiar Filtros
          </Button>

          {onExportar && (
            <>
              <Button
                onClick={() => onExportar("xlsx")}
                disabled={isLoading}
                className="bg-[#00613c] hover:bg-[#00613c]/90"
              >
                <Download className="h-4 w-4 mr-2" />
                Exportar Excel
              </Button>

              <Button
                variant="outline"
                onClick={() => onExportar("csv")}
                disabled={isLoading}
                className="border-[#00613c] text-[#00613c] hover:bg-[#00613c] hover:text-white"
              >
                <Download className="h-4 w-4 mr-2" />
                Exportar CSV
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
