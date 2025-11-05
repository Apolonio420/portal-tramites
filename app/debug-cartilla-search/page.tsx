"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function DebugCartillaSearch() {
  const [query, setQuery] = useState("")
  const [localidad, setLocalidad] = useState("")
  const [especialidad, setEspecialidad] = useState("")
  const [results, setResults] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const testSearch = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (query) params.append("q", query)
      if (localidad) params.append("localidad", localidad)
      if (especialidad) params.append("especialidad", especialidad)
      params.append("limit", "2000")

      console.log("🔍 Debug - Parámetros de búsqueda:", { query, localidad, especialidad })

      const response = await fetch(`/api/cartilla/search?${params.toString()}`)
      const data = await response.json()

      console.log("📋 Debug - Resultados completos:", data)
      setResults(data)
    } catch (error) {
      console.error("❌ Debug - Error:", error)
      setResults({ error: error.message })
    } finally {
      setLoading(false)
    }
  }

  const testEspecialidadesSearch = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (query) params.append("q", query)
      if (localidad) params.append("localidad", localidad)
      params.append("limit", "2000")

      console.log("🩺 Debug - Parámetros especialidades:", { query, localidad })

      const response = await fetch(`/api/especialidades/search?${params.toString()}`)
      const data = await response.json()

      console.log("📋 Debug - Especialidades completas:", data)
      setResults(data)
    } catch (error) {
      console.error("❌ Debug - Error especialidades:", error)
      setResults({ error: error.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Debug - Cartilla Search</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Query</label>
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ej: Martinez, *, a" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Localidad</label>
              <Input
                value={localidad}
                onChange={(e) => setLocalidad(e.target.value)}
                placeholder="Ej: Gualeguay, Parana"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Especialidad</label>
              <Input
                value={especialidad}
                onChange={(e) => setEspecialidad(e.target.value)}
                placeholder="Ej: Cardiologia"
              />
            </div>
          </div>

          <div className="flex gap-4">
            <Button onClick={testSearch} disabled={loading}>
              {loading ? "Buscando..." : "Buscar Prestadores"}
            </Button>
            <Button onClick={testEspecialidadesSearch} disabled={loading} variant="outline">
              {loading ? "Buscando..." : "Buscar Especialidades"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {results && (
        <Card>
          <CardHeader>
            <CardTitle>Resultados</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {results.success && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <strong>Total:</strong> {results.total || 0}
                  </div>
                  <div>
                    <strong>Query:</strong> {results.query || "Sin query"}
                  </div>
                  <div>
                    <strong>Estrategia:</strong> {results.estrategia || "N/A"}
                  </div>
                  <div>
                    <strong>Partido:</strong> {results.partidoBuscado || "N/A"}
                  </div>
                </div>
              )}

              <pre className="bg-gray-100 p-4 rounded-md text-xs overflow-auto max-h-96">
                {JSON.stringify(results, null, 2)}
              </pre>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
