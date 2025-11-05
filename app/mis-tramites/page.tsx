"use client"

import { useState, useEffect } from "react"
import { Layout } from "@/src/components/Layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { getTramiteConfig, type TramiteCategoria } from "@/src/config/tramites"
import Link from "next/link"
import { FileText, Clock, CheckCircle2, XCircle, AlertCircle, Plus } from "lucide-react"

interface Solicitud {
  id: string
  numero_expediente: string | null
  categoria: TramiteCategoria
  estado: string
  observaciones: string | null
  created_at: string
  updated_at: string
  documentos: Array<{
    id: string
    codigo_documento: string
    nombre_archivo: string
    estado: string
  }>
}

export default function MisTramitesPage() {
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const cargarSolicitudes = async () => {
      try {
        const response = await fetch("/api/mis-tramites")
        if (!response.ok) {
          if (response.status === 401) {
            setError("Debe iniciar sesión para ver sus trámites")
          } else {
            setError("Error al cargar sus trámites")
          }
          setLoading(false)
          return
        }

        const data = await response.json()
        setSolicitudes(data.solicitudes || [])
      } catch (err) {
        console.error("Error:", err)
        setError("Error al cargar sus trámites")
      } finally {
        setLoading(false)
      }
    }

    cargarSolicitudes()
  }, [])

  const getEstadoBadge = (estado: string) => {
    switch (estado) {
      case "borrador":
        return <Badge variant="secondary">Borrador</Badge>
      case "pendiente":
        return <Badge variant="default" className="bg-blue-500">Pendiente</Badge>
      case "aprobado":
        return (
          <Badge variant="default" className="bg-green-600">
            <CheckCircle2 className="mr-1 h-3 w-3" />
            Aprobado
          </Badge>
        )
      case "rechazado":
        return (
          <Badge variant="destructive">
            <XCircle className="mr-1 h-3 w-3" />
            Rechazado
          </Badge>
        )
      case "observado":
        return (
          <Badge variant="outline" className="border-yellow-500 text-yellow-700">
            <AlertCircle className="mr-1 h-3 w-3" />
            Observado
          </Badge>
        )
      default:
        return <Badge variant="outline">{estado}</Badge>
    }
  }

  return (
    <Layout>
      <main className="flex min-h-[calc(100vh-200px)] flex-col p-4 sm:p-6 md:p-8 bg-gray-50">
        <div className="max-w-7xl mx-auto w-full">
          {/* Header */}
          <div className="mb-6 sm:mb-8">
            <h1 className="text-3xl sm:text-4xl font-bold text-[#00613c] mb-2">
              Mis Trámites
            </h1>
            <p className="text-base sm:text-lg text-gray-600">
              Consulte el estado de sus trámites y expedientes
            </p>
          </div>

          {/* Contenido */}
          {loading ? (
            <Card>
              <CardContent className="p-6 sm:p-8 text-center">
                <p className="text-gray-600">Cargando trámites...</p>
              </CardContent>
            </Card>
          ) : error ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-destructive">Error</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">{error}</p>
              </CardContent>
            </Card>
          ) : solicitudes.length === 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>No hay trámites registrados</CardTitle>
                <CardDescription>
                  Aún no ha iniciado ningún trámite. Puede comenzar uno desde el portal de trámites.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/tramites">
                  <Button size="lg">Ver Trámites Disponibles</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4 sm:space-y-6">
              {solicitudes.map((solicitud) => {
                const config = getTramiteConfig(solicitud.categoria)
                const isObservado = solicitud.estado === "observado"
                
                return (
                  <Card key={solicitud.id} className="hover:shadow-md transition-shadow">
                    <CardHeader>
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
                        <div className="flex-1">
                          <CardTitle className="text-xl sm:text-2xl text-[#00613c] mb-1">
                            {config.titulo}
                          </CardTitle>
                          <CardDescription className="text-sm sm:text-base">
                            {solicitud.numero_expediente ? (
                              <span className="font-mono font-semibold">
                                Expediente: {solicitud.numero_expediente}
                              </span>
                            ) : (
                              "Borrador"
                            )}
                          </CardDescription>
                        </div>
                        {getEstadoBadge(solicitud.estado)}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Observaciones */}
                      {isObservado && solicitud.observaciones && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                          <div className="flex items-start gap-2">
                            <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                            <div className="flex-1">
                              <h4 className="font-semibold text-yellow-800 mb-1">Observaciones</h4>
                              <p className="text-sm text-yellow-700">{solicitud.observaciones}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Información */}
                      <div className="space-y-2 text-sm sm:text-base">
                        <div className="flex items-center gap-2 text-gray-600">
                          <Clock className="h-4 w-4 flex-shrink-0" />
                          <span>
                            Creado: {new Date(solicitud.created_at).toLocaleDateString("es-AR", {
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                            })}
                          </span>
                        </div>
                        {solicitud.documentos && solicitud.documentos.length > 0 && (
                          <div className="flex items-center gap-2 text-gray-600">
                            <FileText className="h-4 w-4 flex-shrink-0" />
                            <span>
                              {solicitud.documentos.length} documento{solicitud.documentos.length !== 1 ? "s" : ""} adjunto{solicitud.documentos.length !== 1 ? "s" : ""}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Acciones */}
                      <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-2">
                        {isObservado && (
                          <Link href={`/tramites/${solicitud.categoria.toLowerCase()}?id=${solicitud.id}`}>
                            <Button variant="outline" className="w-full sm:w-auto border-yellow-500 text-yellow-700 hover:bg-yellow-50">
                              <Plus className="mr-2 h-4 w-4" />
                              Adjuntar Documentos Faltantes
                            </Button>
                          </Link>
                        )}
                        <Link href={`/tramites/${solicitud.categoria.toLowerCase()}?id=${solicitud.id}`}>
                          <Button variant="outline" className="w-full sm:w-auto">
                            Ver Detalles
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      </main>
    </Layout>
  )
}
