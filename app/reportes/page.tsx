"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FiltrosReporte } from "@/app/components/ui/filtros-reporte"
import { GraficoBarras } from "@/app/components/ui/grafico-barras"
import { ReclamosDetailTable } from "@/app/components/ui/reclamos-detail-table"
import { LoadingSpinner } from "@/app/components/ui/loading-spinner"
import { ErrorMessage } from "@/app/components/ui/error-message"
import { Download, BarChart3, Users, Shield, LogOut, Table, PieChart } from "lucide-react"
import { Footer } from "@/app/components/ui/footer"

const ADMIN_CREDENTIALS = {
  username: "admin",
  password: "osprera2025",
}

interface EstadisticasData {
  totalReclamos: number
  reclamosPorCategoria: Array<{ label: string; valor: number }>
  reclamosPorEstado: Array<{ label: string; valor: number }>
  reclamosPorMes: Array<{ label: string; valor: number }>
  reclamosPorSubcategoria: Array<{ label: string; valor: number }>
  reclamosPorSubsubcategoria: Array<{ label: string; valor: number }>
  reclamosPorCategoriaDetalle: Array<{ label: string; valor: number }>
  reclamosPorSubcategoriaDetalle: Array<{ label: string; valor: number }>
  promedioReiteraciones: number
  reclamosPorPrioridad: Array<{ label: string; valor: number }>
}

export default function ReportesPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [authError, setAuthError] = useState("")
  const [authLoading, setAuthLoading] = useState(true)
  const [activeTab, setActiveTab] = useState("resumen")

  const [filtros, setFiltros] = useState({
    fechaInicio: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0], // 30 días atrás
    fechaFin: new Date().toISOString().split("T")[0], // Hoy
  })

  const [estadisticas, setEstadisticas] = useState<EstadisticasData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [exportLoading, setExportLoading] = useState(false)
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<string | null>(null)

  useEffect(() => {
    const authStatus = localStorage.getItem("reportes_admin_auth")
    if (authStatus === "authenticated") {
      setIsAuthenticated(true)
    }
    setAuthLoading(false)
  }, [])

  useEffect(() => {
    if (isAuthenticated) {
      cargarEstadisticas()
    }
  }, [filtros, isAuthenticated, categoriaSeleccionada])

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    setAuthError("")

    if (username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password) {
      localStorage.setItem("reportes_admin_auth", "authenticated")
      setIsAuthenticated(true)
    } else {
      setAuthError("Usuario o contraseña incorrectos")
    }
  }

  const handleLogout = () => {
    localStorage.removeItem("reportes_admin_auth")
    setIsAuthenticated(false)
    setUsername("")
    setPassword("")
  }

  const cargarEstadisticas = async () => {
    setLoading(true)
    setError(null)

    try {
      console.log("[v0] REPORTES - Cargando estadísticas con filtros:", filtros)

      const params = new URLSearchParams({
        fechaInicio: filtros.fechaInicio,
        fechaFin: filtros.fechaFin,
      })

      if (filtros.categoria) params.append("categoria", filtros.categoria)
      if (filtros.estado) params.append("estado", filtros.estado)
      if (categoriaSeleccionada) params.append("categoriaSeleccionada", categoriaSeleccionada)

      const response = await fetch(`/api/reportes/estadisticas?${params}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error("[v0] REPORTES - Response error:", response.status, errorText)
        throw new Error(`Error ${response.status}: ${errorText || "Error al cargar estadísticas"}`)
      }

      const data = await response.json()
      console.log("[v0] REPORTES - Estadísticas cargadas:", data)
      setEstadisticas(data)
    } catch (error) {
      console.error("[v0] REPORTES - Error cargando estadísticas:", error)
      setError(error instanceof Error ? error.message : "Error desconocido al cargar estadísticas")
    } finally {
      setLoading(false)
    }
  }

  const exportarDatos = async (formato: "xlsx" | "csv" = "xlsx") => {
    setExportLoading(true)
    try {
      console.log("[v0] REPORTES - Exportando datos en formato:", formato)

      const params = new URLSearchParams({
        fechaInicio: filtros.fechaInicio,
        fechaFin: filtros.fechaFin,
        formato,
      })

      if (filtros.categoria) params.append("categoria", filtros.categoria)
      if (filtros.estado) params.append("estado", filtros.estado)
      if (categoriaSeleccionada) params.append("categoriaSeleccionada", categoriaSeleccionada)

      const response = await fetch(`/api/reportes/exportar?${params}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error("[v0] REPORTES - Export error:", response.status, errorText)
        throw new Error(`Error ${response.status}: ${errorText || "Error al exportar datos"}`)
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `reclamos_${filtros.fechaInicio}_${filtros.fechaFin}.${formato}`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      console.log("[v0] REPORTES - Datos exportados exitosamente")
    } catch (error) {
      console.error("[v0] REPORTES - Error exportando datos:", error)
      setError(error instanceof Error ? error.message : "Error al exportar datos")
    } finally {
      setExportLoading(false)
    }
  }

  const handleCategoriaClick = (data: { label: string; valor: number }) => {
    console.log("[v0] REPORTES - Categoria clicked:", data.label)
    setCategoriaSeleccionada(data.label)
  }

  const handleChartClick = (data: { label: string; valor: number }, filterType: string) => {
    console.log("[v0] REPORTES - Chart clicked:", data, filterType)

    const newFiltros = { ...filtros }

    if (filterType === "categoria") {
      newFiltros.categoria = data.label
    } else if (filterType === "estado") {
      newFiltros.estado = data.label
    } else if (filterType === "subcategoria") {
      newFiltros.subcategoria = data.label
    } else if (filterType === "subsubcategoria") {
      newFiltros.subsubcategoria = data.label
    }

    setFiltros(newFiltros)
    setActiveTab("detalles") // Switch to details tab
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Cargando..." />
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto w-12 h-12 bg-[#00613c] rounded-full flex items-center justify-center mb-4">
              <Shield className="h-6 w-6 text-white" />
            </div>
            <CardTitle className="text-2xl font-bold text-[#00613c]">Acceso a Reportes</CardTitle>
            <CardDescription>Ingrese sus credenciales para acceder a los reportes</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username">Usuario</Label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Ingrese su usuario"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Contraseña</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingrese su contraseña"
                  required
                />
              </div>
              {authError && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-md text-sm">{authError}</div>
              )}
              <Button type="submit" className="w-full bg-[#00613c] hover:bg-[#00613c]/90">
                Iniciar Sesión
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <main className="flex-1 py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-7xl mx-auto">
            {/* Header */}
            <div className="mb-8">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-gray-800 mb-2">Reportes y Estadísticas</h1>
                  <p className="text-gray-600">Análisis de reclamos y métricas del sistema</p>
                </div>
                <Button
                  onClick={handleLogout}
                  variant="outline"
                  className="border-[#00613c] text-[#00613c] hover:bg-[#00613c] hover:text-white bg-transparent"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Cerrar Sesión
                </Button>
              </div>
            </div>

            {/* Filtros */}
            <div className="mb-8">
              <FiltrosReporte
                filtros={filtros}
                onFiltrosChange={setFiltros}
                onExportar={exportarDatos}
                cargando={loading || exportLoading}
              />
            </div>

            {/* Error */}
            {error && (
              <div className="mb-6">
                <ErrorMessage message={error} onRetry={cargarEstadisticas} />
              </div>
            )}

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-8">
                <TabsTrigger value="resumen" className="flex items-center gap-2">
                  <PieChart className="h-4 w-4" />
                  <span className="hidden sm:inline">Resumen y Gráficos</span>
                  <span className="sm:hidden">Resumen</span>
                </TabsTrigger>
                <TabsTrigger value="detalles" className="flex items-center gap-2">
                  <Table className="h-4 w-4" />
                  <span className="hidden sm:inline">Detalles de Reclamos</span>
                  <span className="sm:hidden">Detalles</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="resumen">
                {/* Loading */}
                {loading && (
                  <div className="py-12">
                    <LoadingSpinner size="md" text="Cargando estadísticas..." />
                  </div>
                )}

                {/* Estadísticas */}
                {estadisticas && !loading && (
                  <>
                    {/* Métricas principales */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                      <Card className="hover:shadow-md transition-shadow">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                          <CardTitle className="text-sm font-medium">Total Reclamos</CardTitle>
                          <Users className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                          <div className="text-2xl font-bold text-[#00613c]">
                            {estadisticas.totalReclamos.toLocaleString()}
                          </div>
                        </CardContent>
                      </Card>

                      <Card className="hover:shadow-md transition-shadow">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                          <CardTitle className="text-sm font-medium">Exportar Datos</CardTitle>
                          <Download className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                          <div className="flex gap-2">
                            <Button
                              onClick={() => exportarDatos("xlsx")}
                              size="sm"
                              disabled={exportLoading}
                              className="bg-[#00613c] hover:bg-[#00613c]/90"
                            >
                              {exportLoading ? "..." : "Excel"}
                            </Button>
                            <Button
                              onClick={() => exportarDatos("csv")}
                              size="sm"
                              variant="outline"
                              disabled={exportLoading}
                              className="border-[#00613c] text-[#00613c] hover:bg-[#00613c] hover:text-white"
                            >
                              CSV
                            </Button>
                          </div>
                        </CardContent>
                      </Card>

                      <Card className="hover:shadow-md transition-shadow">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                          <CardTitle className="text-sm font-medium">Período</CardTitle>
                          <BarChart3 className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                          <div className="text-sm text-gray-600">
                            {new Date(filtros.fechaInicio).toLocaleDateString()} -{" "}
                            {new Date(filtros.fechaFin).toLocaleDateString()}
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Gráficos */}
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 mb-8">
                      <GraficoBarras
                        datos={estadisticas.reclamosPorCategoria}
                        titulo="Reclamos por Categoría"
                        color="#00613c"
                        altura={350}
                        onBarClick={handleCategoriaClick}
                      />

                      <GraficoBarras
                        datos={estadisticas.reclamosPorEstado}
                        titulo="Reclamos por Estado"
                        color="#0ea5e9"
                        altura={350}
                        onBarClick={(data) => handleChartClick(data, "estado")}
                      />
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 mb-8">
                      <GraficoBarras
                        datos={estadisticas.reclamosPorPrioridad}
                        titulo="Reclamos por Prioridad"
                        color="#f59e0b"
                        altura={350}
                      />

                      <GraficoBarras
                        datos={estadisticas.reclamosPorMes}
                        titulo="Reclamos por Mes"
                        color="#10b981"
                        altura={350}
                      />
                    </div>

                    {/* Subcategoria and Subsubcategoria charts */}
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 mb-8">
                      <div>
                        <GraficoBarras
                          datos={estadisticas.reclamosPorSubcategoria}
                          titulo={
                            categoriaSeleccionada
                              ? `Subcategorías - ${categoriaSeleccionada}`
                              : "Top Subcategorías de Reclamos"
                          }
                          color="#dc2626"
                          altura={400}
                          onBarClick={(data) => handleChartClick(data, "subcategoria")}
                        />
                        {categoriaSeleccionada && (
                          <div className="mt-2 text-sm text-gray-600 bg-blue-50 p-2 rounded">
                            <span className="font-medium">Filtrando por categoría:</span> {categoriaSeleccionada}
                            <button
                              onClick={() => setCategoriaSeleccionada(null)}
                              className="ml-2 text-blue-600 hover:text-blue-800 underline"
                            >
                              Limpiar filtro
                            </button>
                          </div>
                        )}
                      </div>

                      <div>
                        <GraficoBarras
                          datos={estadisticas.reclamosPorSubsubcategoria}
                          titulo={
                            categoriaSeleccionada
                              ? `Subsubcategorías - ${categoriaSeleccionada}`
                              : "Top Subsubcategorías de Reclamos"
                          }
                          color="#8b5cf6"
                          altura={400}
                          onBarClick={(data) => handleChartClick(data, "subsubcategoria")}
                        />
                        {categoriaSeleccionada && (
                          <div className="mt-2 text-sm text-gray-600 bg-blue-50 p-2 rounded">
                            <span className="font-medium">Filtrando por categoría:</span> {categoriaSeleccionada}
                            <button
                              onClick={() => setCategoriaSeleccionada(null)}
                              className="ml-2 text-blue-600 hover:text-blue-800 underline"
                            >
                              Limpiar filtro
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </TabsContent>

              <TabsContent value="detalles">
                <ReclamosDetailTable filtros={filtros} visible={activeTab === "detalles"} />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
