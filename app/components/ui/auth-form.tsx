"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { verificarDni } from "@/app/actions/auth-actions"
import Image from "next/image"

export function AuthForm() {
  const [dni, setDni] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    console.log("🔍 CLIENT - Iniciando login con DNI:", dni)

    if (!dni.trim()) {
      console.log("❌ CLIENT - DNI vacío")
      setError("Por favor ingrese su DNI")
      return
    }

    setLoading(true)
    setError("")

    try {
      console.log("🔍 CLIENT - Llamando a verificarDni...")
      const result = await verificarDni({ dni: dni.trim() })

      console.log("🔍 CLIENT - Resultado de verificarDni:", result)

      if (result.success) {
        console.log("✅ CLIENT - Login exitoso, redirigiendo...")
        router.push("/dashboard")
      } else {
        console.log("❌ CLIENT - Login fallido:", result.error)
        setError(result.error || "Error al verificar DNI")
      }
    } catch (error) {
      console.error("❌ CLIENT - Error en handleSubmit:", error)
      setError("Error del sistema. Intente nuevamente.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-100 flex flex-col items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      {/* Header con logo y título */}
      <div className="text-center mb-8">
        <div className="flex justify-center mb-6">
          <Image
            src="/images/osprera-logo-color.png"
            alt="OSPRERA Logo"
            width={120}
            height={120}
            className="h-20 w-auto"
          />
        </div>
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Sistema de Reclamos</h1>
        <p className="text-lg text-green-700 font-medium">
          OSPRERA - Obra Social del Personal Rural y Estibadores de la República Argentina
        </p>
      </div>

      {/* Card de ingreso */}
      <Card className="w-full max-w-md shadow-xl border-0 bg-white/90 backdrop-blur-sm ring-1 ring-green-100">
        <CardHeader className="text-center pb-6">
          <CardTitle className="text-xl font-semibold text-gray-800">Ingreso de Afiliados</CardTitle>
          <CardDescription className="text-green-600">Complete el formulario para continuar</CardDescription>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label htmlFor="dni" className="block text-sm font-medium text-gray-700">
                Documento Nacional de Identidad
              </label>
              <Input
                id="dni"
                type="text"
                value={dni}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, "") // Solo números
                  console.log("🔍 CLIENT - DNI input changed:", value)
                  setDni(value)
                }}
                placeholder="Ej: 12345678"
                maxLength={8}
                className="w-full h-12 text-lg text-center font-mono tracking-wider border-2 border-green-200 focus:border-green-500 focus:ring-green-500 focus:ring-2"
                disabled={loading}
              />
              <p className="text-xs text-green-600 text-center">Ingrese su DNI sin puntos ni espacios</p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                <div className="flex items-center">
                  <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                  {error}
                </div>
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-12 text-lg font-semibold bg-green-600 hover:bg-green-700 focus:ring-4 focus:ring-green-300 transition-all duration-200 shadow-lg hover:shadow-xl"
              disabled={loading || !dni.trim()}
            >
              {loading ? (
                <div className="flex items-center">
                  <svg
                    className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Verificando...
                </div>
              ) : (
                "Ingresar al Sistema"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Footer */}
      <div className="mt-8 text-center text-sm text-green-700">
        <p className="font-medium">¿Problemas para ingresar?</p>
        <p className="mt-1">
          Contacte a Mesa de Ayuda: <span className="font-bold text-green-800">(011) 4312-2500</span>
        </p>
      </div>
    </div>
  )
}
