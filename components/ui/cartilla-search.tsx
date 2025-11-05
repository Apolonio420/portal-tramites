"use client"

import { useState, useEffect, useRef } from "react"
import { ChevronDown, User, Search } from "lucide-react"

interface Prestador {
  id: string
  nombre: string
  especialidad?: string
  localidad?: string
}

interface CartillaSearchProps {
  value?: string
  onSelect: (prestador: string) => void
  placeholder?: string
  disabled?: boolean
  filters?: {
    localidad?: string
    especialidad?: string
  }
}

export function CartillaSearch({
  value,
  onSelect,
  placeholder = "Seleccionar prestador...",
  disabled = false,
  filters = {},
}: CartillaSearchProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [prestadores, setPrestadores] = useState<Prestador[]>([])
  const [loading, setLoading] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Buscar prestadores
  const searchPrestadores = async (query = "") => {
    if (loading) return

    setLoading(true)

    try {
      const params = new URLSearchParams()

      // Solo agregar query si tiene contenido real y más de 1 carácter
      if (query && query.length > 1) {
        params.append("q", query)
      }

      // Agregar filtros si existen
      if (filters?.localidad) {
        params.append("localidad", filters.localidad)
      }

      if (filters?.especialidad) {
        params.append("especialidad", filters.especialidad)
      }

      // Si no hay query ni filtros, no buscar
      if (!query && !filters?.localidad && !filters?.especialidad) {
        setPrestadores([])
        setHasSearched(true)
        setLoading(false)
        return
      }

      params.append("limit", "2000")

      const response = await fetch(`/api/cartilla/search?${params.toString()}`)
      const data = await response.json()

      if (data.success) {
        setPrestadores(data.prestadores || [])
      } else {
        console.error("❌ Error en respuesta:", data.error)
        setPrestadores([])
      }
    } catch (error) {
      console.error("❌ Error buscando prestadores:", error)
      setPrestadores([])
    } finally {
      setLoading(false)
      setHasSearched(true)
    }
  }

  // Efecto para búsqueda con debounce
  useEffect(() => {
    if (!isOpen) return

    const timeoutId = setTimeout(() => {
      searchPrestadores(searchQuery)
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [searchQuery, isOpen, filters])

  // Cargar resultados al abrir si hay filtros
  useEffect(() => {
    if (isOpen && !hasSearched && (filters?.localidad || filters?.especialidad)) {
      // NO ENVIAR NADA - buscar directamente con filtros
      searchPrestadores("")
    }
  }, [isOpen, hasSearched, filters])

  // Cerrar dropdown al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleSelect = (prestador: Prestador) => {
    onSelect(prestador.nombre)
    setIsOpen(false)
    setSearchQuery("")
    setHasSearched(false)
  }

  const handleToggle = () => {
    if (disabled) return
    setIsOpen(!isOpen)
    if (!isOpen) {
      setSearchQuery("")
      setHasSearched(false)
    }
  }

  const hasFilters = filters?.localidad || filters?.especialidad

  // Generar placeholder dinámico
  const getDynamicPlaceholder = () => {
    if (filters?.localidad && filters?.especialidad) {
      return `Buscar prestador en ${filters.localidad} (${filters.especialidad})...`
    } else if (filters?.localidad) {
      return `Buscar prestador en ${filters.localidad}...`
    } else if (filters?.especialidad) {
      return `Buscar prestador de ${filters.especialidad}...`
    }
    return placeholder
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={handleToggle}
        disabled={disabled}
        className={`
          w-full px-3 py-2 text-left bg-white border border-gray-300 rounded-md shadow-sm
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
          disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed
          flex items-center justify-between
          ${isOpen ? "ring-2 ring-blue-500 border-blue-500" : ""}
        `}
      >
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-gray-400" />
          <span className={value ? "text-gray-900" : "text-gray-500"}>{value || getDynamicPlaceholder()}</span>
          {hasFilters && <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">Filtrado</span>}
        </div>
        <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-hidden">
          <div className="p-2 border-b border-gray-200">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={hasFilters ? `Buscar en prestadores filtrados...` : "Buscar prestador..."}
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                autoFocus
              />
            </div>
          </div>

          <div className="max-h-48 overflow-y-auto">
            {loading ? (
              <div className="p-3 text-center text-gray-500">
                <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-2"></div>
                Buscando prestadores...
              </div>
            ) : prestadores.length > 0 ? (
              <>
                <div className="px-3 py-1 text-xs text-gray-500 bg-gray-50 border-b">
                  {prestadores.length} prestadores encontrados
                </div>
                {prestadores.map((prestador) => (
                  <button
                    key={prestador.id}
                    onClick={() => handleSelect(prestador)}
                    className="w-full px-3 py-2 text-left hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
                  >
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-gray-400" />
                      <div>
                        <div className="font-medium">{prestador.nombre}</div>
                        {(prestador.especialidad || prestador.localidad) && (
                          <div className="text-sm text-gray-500">
                            {[prestador.especialidad, prestador.localidad].filter(Boolean).join(" • ")}
                          </div>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </>
            ) : hasSearched ? (
              <div className="p-3 text-center text-gray-500">
                <User className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                <p className="font-medium">
                  {!searchQuery && !hasFilters ? "Escriba para buscar prestadores" : "No se encontraron prestadores"}
                </p>
                <p className="text-sm">
                  {!searchQuery && !hasFilters
                    ? "O seleccione primero una localidad y especialidad"
                    : "Intente con otro término o revise los filtros aplicados"}
                </p>
                {hasFilters && (
                  <div className="mt-2 text-xs bg-gray-100 p-2 rounded">
                    Filtros activos: {filters?.localidad && `Localidad: ${filters.localidad}`}{" "}
                    {filters?.especialidad && `Especialidad: ${filters.especialidad}`}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3 text-center text-gray-500">
                <Search className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                <p>{hasFilters ? "Escriba para buscar prestadores filtrados" : "Escriba para buscar prestadores"}</p>
                {hasFilters && (
                  <p className="text-xs mt-1">Filtrado por: {filters?.localidad || filters?.especialidad}</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
