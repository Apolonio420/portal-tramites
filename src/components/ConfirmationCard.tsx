"use client"

import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckCircle2, FileText } from "lucide-react"
import { cn } from "@/lib/utils"

interface ConfirmationCardProps {
  titulo?: string
  mensaje?: string
  numeroExpediente?: string | null
  solicitudId?: string
  detalles?: Array<{ label: string; value: string | number | null | undefined }>
  className?: string
  showLink?: boolean
}

export function ConfirmationCard({
  titulo = "Enviado con Éxito",
  mensaje = "Su solicitud ha sido procesada correctamente.",
  numeroExpediente,
  solicitudId,
  detalles,
  className,
  showLink = true,
}: ConfirmationCardProps) {
  return (
    <Card
      className={cn(
        "border-green-200 bg-green-50 shadow-lg",
        className,
      )}
      role="alert"
      aria-live="polite"
    >
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0">
            <CheckCircle2 className="h-8 w-8 sm:h-10 sm:w-10 text-green-600" aria-hidden="true" />
          </div>
          <div className="flex-1">
            <CardTitle className="text-lg sm:text-xl md:text-2xl text-green-800">
              {titulo}
            </CardTitle>
            <CardDescription className="text-sm sm:text-base text-green-700 mt-1">
              {mensaje}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      {(numeroExpediente || detalles || solicitudId) && (
        <CardContent className="space-y-4">
          {/* Número de Expediente */}
          {numeroExpediente && (
            <div className="bg-white rounded-lg p-4 border border-green-200">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-green-600 flex-shrink-0" aria-hidden="true" />
                  <span className="text-sm sm:text-base font-semibold text-green-800">
                    Número de Expediente:
                  </span>
                </div>
                <span className="font-mono text-lg sm:text-xl md:text-2xl font-bold text-green-900 break-all">
                  {numeroExpediente}
                </span>
              </div>
            </div>
          )}

          {/* Detalles Adicionales */}
          {detalles && detalles.length > 0 && (
            <div className="bg-white rounded-lg p-4 border border-green-200">
              <h4 className="text-sm sm:text-base font-semibold text-green-800 mb-3">
                Detalles
              </h4>
              <dl className="space-y-2">
                {detalles.map((detalle, index) => (
                  <div key={index} className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
                    <dt className="text-sm text-gray-600">{detalle.label}:</dt>
                    <dd className="text-sm sm:text-base font-medium text-gray-900 text-right sm:text-left">
                      {detalle.value ?? "—"}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* Link a Mis Trámites */}
          {showLink && solicitudId && (
            <div className="pt-2">
              <Link href="/mis-tramites">
                <Button
                  variant="outline"
                  className="w-full sm:w-auto border-green-300 text-green-800 hover:bg-green-100 focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2"
                >
                  Ver Mis Trámites
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}


