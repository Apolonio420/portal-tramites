"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function DebugEspecialidadesPage() {
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<any>(null)
  const [query, setQuery] = useState("*")
  const [localidad, setLocalidad] = useState("")
  const [prestador, setPrestador] = useState("")
  const [provincia, setProvincia] = useState("")
  const [limit, setLimit] = useState("500")

  const testEspecialidades = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        q: query,
        limit: limit,
      })

      if (prestador) params.append("prestador", prestador)
      if (localidad) params.append("localidad", localidad)
      if (provincia) params.append("provincia", provincia)

      console.log("🔍 Haciendo request a:", `/api/especialidades/search?${params.toString()}`)

      const response = await fetch(`/api/especialidades/search?${params.toString()}`)
      const data = await response.json()

      console.log("🔍 Respuesta completa:", data)
      setResults(data)
    } catch (error) {
      console.error("❌ Error:", error)
      setResults({ error: error.message })
    } finally {
      setLoading(false)
    }
  }

  const testDirectDB = async () => {
    setLoading(true)
    try {
      console.log("🔍 Haciendo test directo a la DB...")
      const response = await fetch("/api/debug/test-especialidades-direct")
      const data = await response.json()
      console.log("🔍 Test directo DB:", data)
      setResults(data)
    } catch (error) {
      console.error("❌ Error test directo:", error)
      setResults({ error: error.message })
    } finally {
      setLoading(false)
    }
  }

  const testDeepDB = async () => {
    setLoading(true)
    try {
      console.log("🔍 Haciendo test profundo a la DB...")
      const response = await fetch("/api/debug/test-especialidades-deep")
      const data = await response.json()
      console.log("🔍 Test profundo DB:", data)
      setResults(data)
    } catch (error) {
      console.error("❌ Error test profundo:", error)
      setResults({ error: error.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Debug Especialidades</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <Card>
          <CardHeader>
            <CardTitle>Test API Especialidades</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="query">Query (usar * para todas)</Label>
              <Input
                id="query"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="* o término de búsqueda"
              />
            </div>

            <div>
              <Label htmlFor="limit">Límite</Label>
              <Input id="limit" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="500" />
            </div>

            <div>
              <Label htmlFor="localidad">Localidad (opcional)</Label>
              <Input
                id="localidad"
                value={localidad}
                onChange={(e) => setLocalidad(e.target.value)}
                placeholder="Ej: Paraná"
              />
            </div>

            <div>
              <Label htmlFor="prestador">Prestador (opcional)</Label>
              <Input
                id="prestador"
                value={prestador}
                onChange={(e) => setPrestador(e.target.value)}
                placeholder="Ej: Hospital San Martín"
              />
            </div>

            <div>
              <Label htmlFor="provincia">Provincia (opcional)</Label>
              <Input
                id="provincia"
                value={provincia}
                onChange={(e) => setProvincia(e.target.value)}
                placeholder="Ej: Entre Ríos"
              />
            </div>

            <div className="flex gap-2">
              <Button onClick={testEspecialidades} disabled={loading} className="flex-1">
                {loading ? "Cargando..." : "Test API Especialidades"}
              </Button>
              <Button onClick={testDirectDB} disabled={loading} variant="outline" className="flex-1 bg-transparent">
                {loading ? "Cargando..." : "Test Directo DB"}
              </Button>
              <Button onClick={testDeepDB} disabled={loading} variant="secondary" className="flex-1">
                {loading ? "Cargando..." : "Test Profundo DB"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Resultados</CardTitle>
          </CardHeader>
          <CardContent>
            {results ? (
              <div className="space-y-4">
                <div className="p-4 bg-gray-100 rounded">
                  <h3 className="font-semibold mb-2">Resumen:</h3>
                  <p>✅ Total encontradas: {results.total || results.estadisticas?.totalEspecialidades || 0}</p>
                  <p>🔍 Query usada: {results.query || "N/A"}</p>
                  <p>📊 Tipo de búsqueda: {results.debug?.searchType || "N/A"}</p>
                  {results.debug?.totalRecordsFromDB && <p>🗄️ Registros de DB: {results.debug.totalRecordsFromDB}</p>}
                  {results.debug?.uniqueSpecialtiesFound && (
                    <p>🎯 Especialidades únicas: {results.debug.uniqueSpecialtiesFound}</p>
                  )}
                  {results.debug?.totalRegistrosCartilla && (
                    <p>📋 Total registros Cartilla: {results.debug.totalRegistrosCartilla}</p>
                  )}
                  {results.debug?.registrosConEspecialidad && (
                    <p>🏥 Registros con especialidad: {results.debug.registrosConEspecialidad}</p>
                  )}
                </div>

                {results.especialidades && results.especialidades.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-2">Primeras 10 especialidades:</h3>
                    <div className="max-h-64 overflow-y-auto space-y-1">
                      {results.especialidades.slice(0, 10).map((esp: any, index: number) => (
                        <div key={index} className="p-2 bg-white border rounded text-sm">
                          <strong>{esp.nombre}</strong>
                          {esp.descripcion && <p className="text-gray-600">{esp.descripcion}</p>}
                          <p className="text-xs text-gray-500">Fuente: {esp.fuente}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {results.estadisticas?.todasLasEspecialidades && (
                  <div>
                    <h3 className="font-semibold mb-2">
                      Todas las especialidades ({results.estadisticas.todasLasEspecialidades.length}):
                    </h3>
                    <div className="max-h-64 overflow-y-auto space-y-1">
                      {results.estadisticas.todasLasEspecialidades.map((esp: string, index: number) => (
                        <div key={index} className="p-1 bg-white border rounded text-sm">
                          {esp}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <details className="mt-4">
                  <summary className="cursor-pointer font-semibold">Ver JSON completo</summary>
                  <pre className="mt-2 p-4 bg-gray-100 rounded text-xs overflow-auto max-h-96">
                    {JSON.stringify(results, null, 2)}
                  </pre>
                </details>
              </div>
            ) : (
              <p className="text-gray-500">Haz clic en un botón para ver los resultados</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Diagnóstico</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <p className="font-semibold text-red-600">
              🚨 PROBLEMA DETECTADO: El API siempre devuelve máximo 33 especialidades
            </p>
            <p>
              • <strong>Test Directo DB</strong>: Nos dirá cuántas especialidades hay realmente en la base de datos
            </p>
            <p>• Si la DB tiene más de 33, entonces el problema está en el código del API</p>
            <p>• Revisa la consola del navegador para logs detallados</p>
            <p>• El límite de 500 no está funcionando correctamente</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
