"use client"

import { useState, useEffect, useRef } from "react"
import { ChevronDown, Stethoscope, Search } from "lucide-react"

interface Especialidad {
  id: string
  nombre: string
  count?: number
}

interface EspecialidadSearchProps {
  value?: string
  onSelect: (especialidad: string) => void
  placeholder?: string
  disabled?: boolean
  filters?: {
    localidad?: string
    prestador?: string
    provincia?: string
  }
}

export function EspecialidadSearch({
  value,
  onSelect,
  placeholder = "Seleccionar especialidad...",
  disabled = false,
  filters = {},
}: EspecialidadSearchProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [especialidades, setEspecialidades] = useState<Especialidad[]>([])
  const [loading, setLoading] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Buscar especialidades
  const searchEspecialidades = async (query = "") => {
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

      if (filters?.prestador) {
        params.append("prestador", filters.prestador)
      }

      if (filters?.provincia) {
        params.append("provincia", filters.provincia)
      }

      // Si no hay query ni filtros, no buscar
      if (!query && !filters?.localidad && !filters?.prestador && !filters?.provincia) {
        setEspecialidades([])
        setHasSearched(true)
        setLoading(false)
        return
      }

      params.append("limit", "2000")

      const response = await fetch(`/api/especialidades/search?${params.toString()}`)
      const data = await response.json()

      if (data.success) {
        setEspecialidades(data.especialidades || [])
      } else {
        console.error("❌ Error en respuesta:", data.error)
        setEspecialidades([])
      }
    } catch (error) {
      console.error("❌ Error buscando especialidades:", error)
      setEspecialidades([])
    } finally {
      setLoading(false)
      setHasSearched(true)
    }
  }

  // Efecto para búsqueda con debounce
  useEffect(() => {
    if (!isOpen) return

    const timeoutId = setTimeout(() => {
      searchEspecialidades(searchQuery)
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [searchQuery, isOpen, filters])

  // Cargar resultados al abrir si hay filtros
  useEffect(() => {
    if (isOpen && !hasSearched && (filters?.localidad || filters?.prestador || filters?.provincia)) {
      searchEspecialidades("")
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

  const handleSelect = (especialidad: Especialidad) => {
    onSelect(especialidad.nombre)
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

  const hasFilters = filters?.localidad || filters?.prestador || filters?.provincia

  // Generar placeholder dinámico
  const getDynamicPlaceholder = () => {
    if (filters?.localidad && filters?.prestador) {
      return `Especialidades en ${filters.localidad} para ${filters.prestador}...`
    } else if (filters?.localidad) {
      return `Especialidades en ${filters.localidad}...`
    } else if (filters?.prestador) {
      return `Especialidades de ${filters.prestador}...`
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
          <Stethoscope className="h-4 w-4 text-gray-400" />
          <span className={value ? "text-gray-900" : "text-gray-500"}>{value || getDynamicPlaceholder()}</span>
          {hasFilters && <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Filtrado</span>}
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
                placeholder={hasFilters ? `Buscar en especialidades filtradas...` : "Buscar especialidad..."}
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                autoFocus
              />
            </div>
          </div>

          <div className="max-h-48 overflow-y-auto">
            {loading ? (
              <div className="p-3 text-center text-gray-500">
                <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-2"></div>
                Buscando especialidades...
              </div>
            ) : especialidades.length > 0 ? (
              <>
                <div className="px-3 py-1 text-xs text-gray-500 bg-gray-50 border-b">
                  {especialidades.length} especialidades encontradas
                </div>
                {especialidades.map((especialidad) => (
                  <button
                    key={especialidad.id}
                    onClick={() => handleSelect(especialidad)}
                    className="w-full px-3 py-2 text-left hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
                  >
                    <div className="flex items-center gap-2">
                      <Stethoscope className="h-4 w-4 text-gray-400" />
                      <div className="flex-1">
                        <div className="font-medium">{especialidad.nombre}</div>
                        {especialidad.count && (
                          <div className="text-sm text-gray-500">{especialidad.count} prestadores</div>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </>
            ) : hasSearched ? (
              <div className="p-3 text-center text-gray-500">
                <Stethoscope className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                <p className="font-medium">
                  {!searchQuery && !hasFilters
                    ? "Escriba para buscar especialidades"
                    : "No se encontraron especialidades"}
                </p>
                <p className="text-sm">
                  {!searchQuery && !hasFilters
                    ? "O seleccione primero una localidad"
                    : "Intente con otro término o revise los filtros aplicados"}
                </p>
                {hasFilters && (
                  <div className="mt-2 text-xs bg-gray-100 p-2 rounded">
                    Filtros activos: {filters?.localidad && `Localidad: ${filters.localidad}`}{" "}
                    {filters?.prestador && `Prestador: ${filters.prestador}`}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3 text-center text-gray-500">
                <Search className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                <p>
                  {hasFilters ? "Escriba para buscar especialidades filtradas" : "Escriba para buscar especialidades"}
                </p>
                {hasFilters && <p className="text-xs mt-1">Filtrado por: {filters?.localidad || filters?.prestador}</p>}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
