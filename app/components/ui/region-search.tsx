"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { X, MapPin, Globe } from "lucide-react"

interface Region {
  id: string
  nombre: string
  tipo: string // 'provincia', 'region_macro' o 'region_micro'
  localidades_count: number
}

interface RegionSearchProps {
  onSelect: (region: Region | null) => void
  placeholder?: string
  value?: string
}

export function RegionSearch({ onSelect, placeholder = "Buscar provincia...", value }: RegionSearchProps) {
  const [searchTerm, setSearchTerm] = useState(value || "")
  const [results, setResults] = useState<Region[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [selectedRegion, setSelectedRegion] = useState<Region | null>(null)

  useEffect(() => {
    if (value && !selectedRegion) {
      setSearchTerm(value)
    }
  }, [value, selectedRegion])

  const searchRegiones = async (term: string) => {
    setIsLoading(true)
    try {
      console.log("🔍 RegionSearch - Buscando:", term)
      const response = await fetch(`/api/regiones/search?q=${encodeURIComponent(term)}`)

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()
      console.log("📊 RegionSearch - Respuesta:", data)

      if (data.success && data.regiones) {
        const provincias = data.regiones.filter((region: Region) => region.tipo === "provincia")
        setResults(provincias)
        setShowResults(true)
        console.log("✅ RegionSearch - Regiones/Provincias encontradas:", provincias.length)
      } else {
        console.error("❌ RegionSearch - Error en respuesta:", data.error)
        setResults([])
        setShowResults(false)
      }
    } catch (error) {
      console.error("❌ RegionSearch - Error buscando regiones/provincias:", error)
      setResults([])
      setShowResults(false)
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const term = e.target.value
    setSearchTerm(term)

    if (selectedRegion) {
      setSelectedRegion(null)
      onSelect(null)
    }

    if (term === "") {
      searchRegiones("*")
    } else {
      searchRegiones(term)
    }
  }

  const handleSelect = (region: Region) => {
    setSelectedRegion(region)
    setSearchTerm(region.nombre)
    setShowResults(false)
    onSelect(region)
    console.log("✅ RegionSearch - Región/Provincia seleccionada:", region.nombre, `(${region.tipo})`)
  }

  const handleClear = () => {
    setSearchTerm("")
    setSelectedRegion(null)
    setResults([])
    setShowResults(false)
    onSelect(null)
    console.log("🗑️ RegionSearch - Región/Provincia limpiada")
  }

  const getTipoLabel = (tipo: string) => {
    switch (tipo) {
      case "provincia":
        return "Provincia"
      case "region_macro":
        return "Región Macro"
      case "region_micro":
        return "Región Micro"
      default:
        return "Región"
    }
  }

  const getTipoIcon = (tipo: string) => {
    switch (tipo) {
      case "provincia":
        return <Globe className="h-4 w-4 text-blue-600" />
      case "region_macro":
        return <MapPin className="h-4 w-4 text-green-600" />
      case "region_micro":
        return <MapPin className="h-4 w-4 text-orange-600" />
      default:
        return <MapPin className="h-4 w-4 text-gray-600" />
    }
  }

  return (
    <div className="relative">
      <div className="flex gap-2">
        <Input
          type="text"
          placeholder={placeholder}
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={() => {
            searchRegiones("*")
            if (results.length > 0) {
              setShowResults(true)
            }
          }}
          className="border-[#00613c]/20 focus:ring-[#00613c]/20"
        />
        {(searchTerm || selectedRegion) && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClear}
            className="border-[#00613c]/20 text-[#00613c] hover:bg-[#00613c] hover:text-white bg-transparent"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {showResults && results.length > 0 && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
          {results.map((region, index) => (
            <div
              key={`${region.id}-${index}`}
              className="px-4 py-3 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
              onClick={() => handleSelect(region)}
            >
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  {getTipoIcon(region.tipo)}
                  <div>
                    <div className="font-medium text-gray-900">{region.nombre}</div>
                    <div className="text-sm text-gray-500">{getTipoLabel(region.tipo)}</div>
                  </div>
                </div>
                <div className="text-sm text-gray-400">{region.localidades_count} localidades</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {isLoading && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
          <div className="px-4 py-2 text-center text-gray-500">Buscando regiones y provincias...</div>
        </div>
      )}

      {showResults && results.length === 0 && searchTerm.length >= 2 && !isLoading && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
          <div className="px-4 py-2 text-center text-gray-500">No se encontraron regiones o provincias</div>
        </div>
      )}
    </div>
  )
}
