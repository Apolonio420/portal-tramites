"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Check, ChevronsUpDown, Stethoscope, Loader2, X } from "lucide-react"
import { cn } from "@/lib/utils"

interface Especialidad {
  id: string
  nombre: string
  descripcion?: string
}

interface EspecialidadSearchProps {
  onSelect: (especialidad: Especialidad) => void
  placeholder?: string
  value?: string
  localidad?: string
  prestador?: string
  provincia?: string
  skipLocalidadFilter?: boolean
}

export function EspecialidadSearch({
  onSelect,
  placeholder = "Buscar especialidad...",
  value,
  localidad,
  prestador,
  provincia,
  skipLocalidadFilter = false,
}: EspecialidadSearchProps) {
  const [open, setOpen] = useState(false)
  const [selectedValue, setSelectedValue] = useState(value || "")
  const [especialidades, setEspecialidades] = useState<Especialidad[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [totalResults, setTotalResults] = useState(0)
  const [hasSearched, setHasSearched] = useState(false)
  const [lastFilters, setLastFilters] = useState<string>("")

  // Verificar si hay cambios en los filtros
  useEffect(() => {
    const currentFilters = JSON.stringify({ localidad, prestador, provincia })
    if (currentFilters !== lastFilters) {
      console.log("🔄 EspecialidadSearch - Filtros cambiados:", { localidad, prestador, provincia })
      setLastFilters(currentFilters)

      // Reset cuando cambian los filtros
      setSelectedValue("")
      setEspecialidades([])
      setSearchTerm("")
      setHasSearched(false)
    }
  }, [localidad, prestador, provincia, lastFilters])

  // Cargar resultados automáticamente cuando se abre
  useEffect(() => {
    if (open && !hasSearched) {
      if (skipLocalidadFilter) {
        // Para FALTANTE DE ESPECIALIDAD, cargar todas las especialidades inmediatamente
        console.log("🔍 EspecialidadSearch - Cargando TODAS las especialidades (FALTANTE DE ESPECIALIDAD)")
        buscarEspecialidades("", true) // Forzar carga de todas
        setHasSearched(true)
      } else if (localidad || prestador || provincia) {
        console.log("🔍 EspecialidadSearch - Cargando especialidades automáticamente con filtros:", {
          localidad,
          prestador,
          provincia,
        })
        buscarEspecialidades("")
        setHasSearched(true)
      }
    }
  }, [open, hasSearched, skipLocalidadFilter])

  // Función para buscar especialidades
  const buscarEspecialidades = async (termino: string, forceLoadAll = false) => {
    // Si skipLocalidadFilter es true O forceLoadAll es true, cargar todas las especialidades
    if (skipLocalidadFilter || forceLoadAll) {
      // Para FALTANTE DE ESPECIALIDAD, cargar todas las especialidades o filtrar solo por término
      if (termino.length === 0 && !forceLoadAll) {
        // Si no hay término y no es forzado, no hacer nada
        return
      }
    } else {
      // Lógica original para otros casos
      if (termino.length < 2 && !localidad && !prestador && !provincia) {
        setEspecialidades([])
        setTotalResults(0)
        return
      }
    }

    setLoading(true)
    try {
      console.log("🔍 EspecialidadSearch - Buscando especialidades con término:", {
        searchTerm: termino,
        localidad: skipLocalidadFilter ? "IGNORADO" : localidad,
        prestador,
        provincia: skipLocalidadFilter ? "IGNORADO" : provincia,
        skipLocalidadFilter,
        forceLoadAll,
      })

      const params = new URLSearchParams({
        limit: "2000",
      })

      // Solo agregar query si tiene contenido real
      if (termino && termino.length >= 2) {
        params.append("q", termino)
      }

      // Solo agregar filtros si NO estamos saltando el filtro de localidad
      if (!skipLocalidadFilter && !forceLoadAll) {
        if (prestador) {
          params.append("prestador", prestador)
        }
        if (localidad) {
          params.append("localidad", localidad)
        }
        if (provincia) {
          params.append("provincia", provincia)
        }
      }

      const response = await fetch(`/api/especialidades/search?${params.toString()}`)
      const data = await response.json()

      console.log("🔍 EspecialidadSearch - Resultados:", data)

      if (data.success && data.especialidades) {
        const especialidadesMapeadas = data.especialidades.map((item: any) => ({
          id: item.id,
          nombre: item.nombre,
          descripcion: item.descripcion || "",
          fuente: item.fuente,
        }))

        setEspecialidades(especialidadesMapeadas)
        const validTotal =
          typeof data.total === "number" && !isNaN(data.total)
            ? data.total
            : Array.isArray(data.especialidades)
              ? data.especialidades.length
              : 0
        setTotalResults(validTotal)
        console.log("✅ EspecialidadSearch - Especialidades encontradas:", especialidadesMapeadas.length)
      } else {
        console.log("⚠️ EspecialidadSearch - No se encontraron especialidades")
        setEspecialidades([])
        setTotalResults(0)
      }
    } catch (error) {
      console.error("❌ EspecialidadSearch - Error al buscar especialidades:", error)
      setEspecialidades([])
      setTotalResults(0)
    } finally {
      setLoading(false)
    }
  }

  // Buscar especialidades cuando cambie el término de búsqueda
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      buscarEspecialidades(searchTerm)
    }, 300)
    return () => clearTimeout(timeoutId)
  }, [searchTerm, ...(skipLocalidadFilter ? [] : [localidad, prestador, provincia]), skipLocalidadFilter])

  // Reset al cerrar el dropdown
  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen)
    if (!newOpen) {
      setHasSearched(false) // Reset flag al cerrar
    }
  }

  const displayPlaceholder = () => {
    if (skipLocalidadFilter) {
      return "Buscar especialidad..."
    }

    if (prestador) {
      const nombrePrestador = prestador.split(" - ")[0]
      return `Especialidad de ${nombrePrestador.length > 15 ? nombrePrestador.substring(0, 15) + "..." : nombrePrestador}`
    } else if (localidad) {
      return `Especialidad en ${localidad.length > 15 ? localidad.substring(0, 15) + "..." : localidad}`
    } else if (provincia) {
      return `Especialidad en ${provincia.length > 15 ? provincia.substring(0, 15) + "..." : provincia}`
    }

    return placeholder
  }

  const handleClear = () => {
    setSelectedValue("")
    setOpen(false)
    // Create a dummy especialidad object for clearing
    onSelect({ id: "", nombre: "", descripcion: "" })
    console.log("🗑️ Especialidad limpiada")
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between border-[#00613c]/20 focus:ring-[#00613c]/20 bg-transparent"
        >
          {selectedValue || displayPlaceholder()}
          <div className="flex items-center gap-1">
            {selectedValue && (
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
            placeholder={
              skipLocalidadFilter
                ? "Escriba para filtrar especialidades..."
                : prestador
                  ? "Ver especialidades del prestador..."
                  : "Escriba para buscar (ej: alergia, cardio, trauma...)"
            }
            value={searchTerm}
            onValueChange={setSearchTerm}
            className="border-0 focus:ring-0"
          />
          <CommandList>
            <CommandEmpty>
              {loading ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Buscando especialidades...
                </div>
              ) : skipLocalidadFilter ? (
                "No se encontraron especialidades con ese término"
              ) : searchTerm.length < 2 && !localidad && !prestador && !provincia ? (
                "Escriba al menos 2 caracteres para buscar"
              ) : (
                <div className="text-center py-4">
                  <p>No se encontraron especialidades</p>
                  {prestador && (
                    <p className="text-sm text-muted-foreground mt-1">
                      Este prestador no tiene especialidades registradas
                    </p>
                  )}
                </div>
              )}
            </CommandEmpty>
            <CommandGroup className="max-h-64 overflow-auto">
              {totalResults > 0 && (
                <div className="px-2 py-1 text-xs text-muted-foreground border-b">
                  {totalResults} especialidad{totalResults !== 1 ? "es" : ""} encontrada{totalResults !== 1 ? "s" : ""}
                  {skipLocalidadFilter && <span className="text-orange-600"> (todas las disponibles)</span>}
                  {!skipLocalidadFilter && prestador && (
                    <span className="text-green-600"> de {prestador.split(" - ")[0]}</span>
                  )}
                  {!skipLocalidadFilter && !prestador && localidad && (
                    <span className="text-blue-600"> en {localidad}</span>
                  )}
                  {!skipLocalidadFilter && !prestador && !localidad && provincia && (
                    <span className="text-purple-600"> en {provincia}</span>
                  )}
                </div>
              )}
              {especialidades.map((especialidad) => (
                <CommandItem
                  key={especialidad.id}
                  value={especialidad.nombre.toLowerCase()}
                  onSelect={() => {
                    setSelectedValue(especialidad.nombre)
                    setOpen(false)
                    onSelect(especialidad)
                    setHasSearched(false) // Reset flag al seleccionar
                    console.log("✅ EspecialidadSearch - Especialidad seleccionada:", especialidad.nombre)
                  }}
                  className="cursor-pointer"
                >
                  <Check
                    className={cn("mr-2 h-4 w-4", selectedValue === especialidad.nombre ? "opacity-100" : "opacity-0")}
                  />
                  <div className="flex flex-col w-full">
                    <span className="font-medium flex items-center">
                      <Stethoscope className="mr-2 h-4 w-4 text-[#00613c]" />
                      {especialidad.nombre}
                    </span>
                    {especialidad.descripcion && (
                      <span className="text-sm text-muted-foreground ml-6">{especialidad.descripcion}</span>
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
