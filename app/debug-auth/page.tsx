"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function DebugAuth() {
  const [dni, setDni] = useState("40207637")
  const [results, setResults] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  const testSupabaseConnection = async () => {
    setLoading(true)
    try {
      console.log("🔍 DEBUG - Iniciando test de conexión...")

      const response = await fetch("/api/debug/test-supabase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dni }),
      })

      const data = await response.json()
      console.log("🔍 DEBUG - Respuesta del servidor:", data)
      setResults(data)
    } catch (error) {
      console.error("❌ DEBUG - Error:", error)
      setResults({ error: error.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto p-4">
      <Card>
        <CardHeader>
          <CardTitle>Debug Autenticación</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label>DNI a probar:</label>
            <Input value={dni} onChange={(e) => setDni(e.target.value)} placeholder="DNI" />
          </div>

          <Button onClick={testSupabaseConnection} disabled={loading}>
            {loading ? "Probando..." : "Probar Conexión Supabase"}
          </Button>

          {results && (
            <div className="mt-4">
              <h3 className="font-bold">Resultados:</h3>
              <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">{JSON.stringify(results, null, 2)}</pre>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
