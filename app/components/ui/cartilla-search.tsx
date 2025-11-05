"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Check, ChevronsUpDown, User, Loader2, MapPin, Info, X } from "lucide-react"
import { cn } from "@/lib/utils"

interface Prestador {
  id: string
  nombre_completo: string
  nombre?: string
  especialidad: string
  localidad: string
  domicilio: string
  telefono: string
  fuente: string
  distancia?: number
}

interface CartillaSearchProps {
  onSelect: (prestador: Prestador | string) => void
  placeholder?: string
  value?: string
  filters?: {
    localidad?: string
    especialidad?: string
    provincia?: string // Agregar esta línea
  }
  disabled?: boolean
}

export function CartillaSearch({
  onSelect,
  placeholder = "Buscar prestador...",
  value,
  filters = {},
  disabled = false,
}: CartillaSearchProps) {
  const [open, setOpen] = useState(false)
  const [selectedValue, setSelectedValue] = useState(value || "")
  const [prestadores, setPrestadores] = useState<Prestador[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [totalResults, setTotalResults] = useState(0)
  const [hasSearched, setHasSearched] = useState(false)
  const [lastFilters, setLastFilters] = useState<string>("")
  const [estrategia, setEstrategia] = useState<string>("")
  const [partidoBuscado, setPartidoBuscado] = useState<string>("")

  // Verificar si hay cambios en los filtros
  useEffect(() => {
    const currentFilters = JSON.stringify(filters)
    if (currentFilters !== lastFilters) {
      console.log("🔄 CartillaSearch - Filtros cambiados:", filters)
      setLastFilters(currentFilters)

      // This prevents clearing the selection when filters are auto-updated after provider selection
      if (!selectedValue) {
        setSelectedValue("")
      }
      setPrestadores([])
      setSearchTerm("")
      setHasSearched(false)
      setEstrategia("")
      setPartidoBuscado("")
    }
  }, [filters, lastFilters])

  // Cargar prestadores automáticamente cuando se abre el dropdown y hay localidad
  useEffect(() => {
    if (open && filters?.localidad && !hasSearched) {
      console.log("🔍 CartillaSearch - Cargando prestadores automáticamente para:", filters.localidad)
      // NO ENVIAR "a" - buscar directamente con filtros
      buscarPrestadores("")
      setHasSearched(true)
    }
  }, [open, filters?.localidad, hasSearched])

  // Función para buscar prestadores
  const buscarPrestadores = async (termino = "") => {
    setLoading(true)
    try {
      console.log("🔍 CartillaSearch - Buscando prestadores con:", {
        searchTerm: termino,
        localidad: filters?.localidad,
        especialidad: filters?.especialidad,
      })

      const params = new URLSearchParams()

      // Solo agregar query si hay término real y tiene más de 1 carácter
      if (termino && termino.length > 1) {
        params.append("q", termino)
      }

      // Agregar filtros
      if (filters?.localidad) {
        params.append("localidad", filters.localidad)
      }

      if (filters?.especialidad) {
        params.append("especialidad", filters.especialidad)
      }

      // AGREGAR ESTA SECCIÓN NUEVA:
      if (filters?.provincia) {
        params.append("provincia", filters.provincia)
        console.log("🔍 CartillaSearch - Usando provincia seleccionada:", filters.provincia)
      }

      // Si no hay término ni filtros, no buscar
      if (!termino && !filters?.localidad && !filters?.especialidad) {
        setPrestadores([])
        setTotalResults(0)
        setEstrategia("")
        setPartidoBuscado("")
        setLoading(false)
        return
      }

      const response = await fetch(`/api/cartilla/search?${params.toString()}`)
      const data = await response.json()

      console.log("🔍 CartillaSearch - Resultados de búsqueda:", data)

      if (data.success && data.prestadores) {
        setPrestadores(data.prestadores)
        const total = data.total || data.prestadores.length || 0
        setTotalResults(typeof total === "number" && !isNaN(total) ? total : 0)
        setEstrategia(data.estrategia || "")
        setPartidoBuscado(data.partidoBuscado || "")
        console.log("✅ CartillaSearch - Prestadores encontrados:", data.prestadores.length)
      } else {
        console.error("❌ CartillaSearch - Error en la respuesta:", data.error || "No hay prestadores")
        setPrestadores([])
        setTotalResults(0)
        setEstrategia("")
        setPartidoBuscado("")
      }
    } catch (error) {
      console.error("❌ CartillaSearch - Error al buscar prestadores:", error)
      setPrestadores([])
      setTotalResults(0)
      setEstrategia("")
      setPartidoBuscado("")
    } finally {
      setLoading(false)
    }
  }

  // Buscar prestadores cuando cambie el término de búsqueda
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      buscarPrestadores(searchTerm)
    }, 300) // Debounce

    return () => clearTimeout(timeoutId)
  }, [searchTerm, filters])

  // Reset al cerrar el dropdown
  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen)
    if (!newOpen) {
      setHasSearched(false) // Reset flag al cerrar
    }
  }

  const displayPlaceholder = () => {
    const filterTexts = []
    if (filters?.localidad) {
      const localidad = filters.localidad.length > 12 ? filters.localidad.substring(0, 12) + "..." : filters.localidad
      filterTexts.push(localidad)
    }
    if (filters?.especialidad) {
      const especialidad =
        filters.especialidad.length > 15 ? filters.especialidad.substring(0, 15) + "..." : filters.especialidad
      filterTexts.push(especialidad)
    }

    return filterTexts.length > 0 ? `Prestador ${filterTexts.join(" - ")}` : placeholder
  }

  const handleClear = () => {
    setSelectedValue("")
    setOpen(false)
    onSelect("")
    console.log("🗑️ Prestador limpiado")
  }

  const isDisabled = disabled

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={isDisabled}
          className="w-full justify-between border-[#00613c]/20 focus:ring-[#00613c]/20 disabled:opacity-50 bg-transparent"
        >
          {selectedValue || displayPlaceholder()}
          <div className="flex items-center gap-1">
            {selectedValue && !isDisabled && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-4 w-4 p-0 hover:bg-gray-100"
                onClick={(e) => {
                  e.stopPropagation()
                  handleClear()
                }}
              >
                <X className="h-3 w-3" />
              </Button>
            )}
            <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-full p-0"
        align="start"
        side="bottom"
        sideOffset={4}
        avoidCollisions={false}
        collisionPadding={0}
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Escriba para buscar o vea todos los resultados..."
            value={searchTerm}
            onValueChange={setSearchTerm}
            className="border-0 focus:ring-0"
          />
          <CommandList>
            <CommandEmpty>
              {loading ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Buscando prestadores...
                </div>
              ) : !filters?.localidad ? (
                "Seleccione una localidad primero"
              ) : searchTerm.length < 2 && !filters?.localidad ? (
                "Escriba al menos 2 caracteres para buscar"
              ) : (
                <div className="text-center py-4">
                  <p>No se encontraron prestadores</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Intente con otro término o revise los filtros aplicados
                  </p>
                </div>
              )}
            </CommandEmpty>
            <CommandGroup className="max-h-64 overflow-auto">
              {totalResults > 0 && (
                <div className="px-2 py-1 text-xs text-muted-foreground border-b">
                  {totalResults} prestador{totalResults !== 1 ? "es" : ""} encontrado{totalResults !== 1 ? "s" : ""}
                  {filters?.localidad && <span className="text-blue-600"> en {filters.localidad}</span>}
                  {filters?.provincia && <span className="text-purple-600"> - {filters.provincia}</span>} // Agregar
                  esta línea
                  {filters?.especialidad && <span className="text-green-600"> - {filters.especialidad}</span>}
                  {estrategia === "partido" && partidoBuscado && (
                    <div className="flex items-center gap-1 mt-1 text-orange-600">
                      <Info className="w-3 h-3" />
                      <span>
                        No se encontraron en {filters?.localidad}, mostrando resultados de {partidoBuscado}
                      </span>
                    </div>
                  )}
                  {estrategia === "proximidad" && (
                    <div className="flex items-center gap-1 mt-1 text-blue-600">
                      <Info className="w-3 h-3" />
                      <span>Búsqueda expandida por proximidad geográfica</span>
                    </div>
                  )}
                </div>
              )}
              {prestadores.map((prestador) => (
                <CommandItem
                  key={prestador.id}
                  value={prestador.nombre?.toLowerCase() || ""}
                  onSelect={() => {
                    setSelectedValue(prestador.nombre || prestador.nombre_completo)
                    setOpen(false)
                    onSelect(prestador)
                    setHasSearched(false) // Reset flag al seleccionar
                    console.log(
                      "✅ CartillaSearch - Prestador seleccionado:",
                      prestador.nombre || prestador.nombre_completo,
                    )
                  }}
                  className="cursor-pointer"
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      selectedValue === (prestador.nombre || prestador.nombre_completo) ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <div className="flex flex-col w-full">
                    <span className="font-medium flex items-center">
                      <User className="mr-2 h-4 w-4 text-[#00613c]" />
                      {prestador.nombre || prestador.nombre_completo}
                    </span>
                    <div className="flex justify-between items-center ml-6">
                      <span className="text-sm text-muted-foreground">{prestador.especialidad}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground bg-gray-100 px-1 rounded">
                          {prestador.localidad}
                        </span>
                        {prestador.distancia && (
                          <span className="text-xs text-blue-600 bg-blue-50 px-1 rounded flex items-center">
                            <MapPin className="w-3 h-3 mr-1" />
                            {prestador.distancia}km
                          </span>
                        )}
                      </div>
                    </div>
                    {prestador.domicilio && (
                      <span className="text-xs text-muted-foreground ml-6">{prestador.domicilio}</span>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

// Exportación por defecto y nombrada
export default CartillaSearch
