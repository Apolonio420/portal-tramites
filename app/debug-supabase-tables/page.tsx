"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@supabase/supabase-js"

export default function DebugSupabaseTables() {
  const [tablas, setTablas] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [testReclamos, setTestReclamos] = useState<any>(null)
  const [supabase, setSupabase] = useState<any>(null)
  const [connectionInfo, setConnectionInfo] = useState<any>(null)

  // Crear cliente dinámicamente en el cliente
  useEffect(() => {
    async function initSupabase() {
      try {
        // ✅ NOMBRES EXACTOS - estos son los que realmente existen
        const supabaseUrl = process.env.SUPABASE_NEXT_PUBLIC_SUPABASE_URL || "https://uwbyksbspvyodvuuweog.supabase.co"
        const supabaseKey =
          proSUPABASE_NEXT_PUBLIC_SUPABASE_ANON_KEY_ANON_KEY ||
          "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV3Ynlrc2JzcHZ5b2R2dXV3ZW9nIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg1MzM5NTIsImV4cCI6MjA2NDEwOTk1Mn0.8nmb0FOedmsKkowrPKdx_Rc73N3vePCagc7_J6I7muU"

        if (supabaseUrl && supabaseKey) {
          const client = createClient(supabaseUrl, supabaseKey)
          setSupabase(client)
          setConnectionInfo({ url: supabaseUrl, key: supabaseKey.substring(0, 20) + "..." })
        } else {
          console.error("❌ Variables de Supabase no encontradas")
          setConnectionInfo({ error: "Variables no encontradas" })
        }
      } catch (error) {
        console.error("❌ Error inicializando Supabase:", error)
        setConnectionInfo({ error: error.toString() })
      }
    }

    initSupabase()
  }, [])

  const verificarTablas = async () => {
    if (!supabase) {
      console.error("❌ Cliente de Supabase no inicializado")
      return
    }

    setLoading(true)
    try {
      const posiblesNombres = ["reclamos", "Reclamos", "RECLAMOS", "reclamo", "Reclamo", "RECLAMO"]
      const resultados = []

      for (const nombre of posiblesNombres) {
        try {
          const { data, error } = await supabase.from(nombre).select("*").limit(1)
          resultados.push({
            nombre,
            existe: !error,
            error: error?.message,
            data: data?.length || 0,
          })
        } catch (e) {
          resultados.push({
            nombre,
            existe: false,
            error: "Error de conexión",
          })
        }
      }

      setTablas({ method: "manual", resultados })
    } catch (error) {
      console.error("Error:", error)
      setTablas({ error: error.toString() })
    } finally {
      setLoading(false)
    }
  }

  const probarTablaReclamos = async (nombreTabla: string) => {
    if (!supabase) return

    setLoading(true)
    try {
      const { data: selectData, error: selectError } = await supabase.from(nombreTabla).select("*").limit(5)

      const datosTest = {
        dni: "12345678",
        categoria: "TEST",
        subcategoria: "TEST",
        detalle: { test: true },
      }

      const { data: insertData, error: insertError } = await supabase.from(nombreTabla).insert([datosTest]).select()

      setTestReclamos({
        tabla: nombreTabla,
        select: {
          success: !selectError,
          error: selectError?.message,
          data: selectData,
          count: selectData?.length || 0,
        },
        insert: {
          success: !insertError,
          error: insertError?.message,
          data: insertData,
        },
      })
    } catch (error) {
      setTestReclamos({
        tabla: nombreTabla,
        error: error.toString(),
      })
    } finally {
      setLoading(false)
    }
  }

  if (!supabase && !connectionInfo?.error) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="p-6">
            <p>🔄 Inicializando cliente de Supabase...</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (connectionInfo?.error) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="p-6">
            <p className="text-red-600">❌ Error inicializando Supabase: {connectionInfo.error}</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Debug: Tablas de Supabase</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button onClick={verificarTablas} disabled={loading}>
              {loading ? "Verificando..." : "Verificar Tablas"}
            </Button>

            {tablas && (
              <div className="space-y-4">
                <h3 className="font-semibold">Resultados:</h3>
                <pre className="bg-gray-100 p-3 rounded text-sm overflow-auto">{JSON.stringify(tablas, null, 2)}</pre>

                {tablas.resultados && (
                  <div className="space-y-2">
                    <h4 className="font-semibold">Tablas encontradas:</h4>
                    {tablas.resultados.map((resultado: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-2 border rounded">
                        <span className={resultado.existe ? "text-green-600" : "text-red-600"}>
                          {resultado.nombre}: {resultado.existe ? "✅ Existe" : "❌ No existe"}
                        </span>
                        {resultado.existe && (
                          <Button size="sm" onClick={() => probarTablaReclamos(resultado.nombre)}>
                            Probar
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {testReclamos && (
          <Card>
            <CardHeader>
              <CardTitle>Test de Tabla: {testReclamos.tabla}</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="bg-gray-100 p-3 rounded text-sm overflow-auto">
                {JSON.stringify(testReclamos, null, 2)}
              </pre>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Información de Conexión</CardTitle>
          </CardHeader>
          <CardContent>
            {connectionInfo && (
              <div className="space-y-2 text-sm">
                <div>
                  <strong>URL:</strong> {connectionInfo.url}
                </div>
                <div>
                  <strong>Key:</strong> {connectionInfo.key}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
