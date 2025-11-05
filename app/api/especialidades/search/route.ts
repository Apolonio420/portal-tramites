import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"
import { sanitizeSearchParam } from "@/app/lib/utils/sanitization"

// Función para normalizar nombres de CABA
function normalizeCABA(text: string): string[] {
  const normalized = text.toLowerCase().trim()

  const cabaVariations = [
    "caba",
    "ciudad autonoma de buenos aires",
    "ciudad autónoma de buenos aires",
    "capital federal",
    "buenos aires",
    "c.a.b.a.",
    "c.a.b.a",
    "ciudad de buenos aires",
  ]

  // Si el texto contiene alguna variación de CABA, devolver todas las variaciones
  if (cabaVariations.some((variation) => normalized.includes(variation))) {
    return cabaVariations
  }

  return [normalized]
}

function normalizeSpecialtyText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/gi, "")
    .trim()
}

function toTitleCase(text: string): string {
  return text
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = sanitizeSearchParam(searchParams.get("q"))
    const localidad = sanitizeSearchParam(searchParams.get("localidad"))
    const provincia = sanitizeSearchParam(searchParams.get("provincia"))
    const prestador = sanitizeSearchParam(searchParams.get("prestador"))
    const limit = Math.min(Number.parseInt(searchParams.get("limit") || "2000"), 5000) // Cap limit for security

    // Si no hay query Y no hay filtros, devolver TODAS las especialidades
    if (!query && !localidad && !prestador && !provincia) {
      console.log("🔍 API especialidades - Sin parámetros, devolviendo TODAS las especialidades")

      const supabaseQuery = supabase.from("Cartilla").select("ESPECIALIDAD").limit(limit)

      const { data, error } = await supabaseQuery

      if (error) {
        console.error("❌ Supabase error en especialidades/search:", error)
        return NextResponse.json({ success: false, especialidades: [], error: error.message }, { status: 500 })
      }

      // Procesar especialidades únicas con normalización
      const especialidadesMap = new Map()

      data?.forEach((record) => {
        const especialidad = record.ESPECIALIDAD?.trim()
        if (especialidad) {
          // Use normalized text as key for deduplication
          const normalizedKey = normalizeSpecialtyText(especialidad)

          if (especialidadesMap.has(normalizedKey)) {
            const existing = especialidadesMap.get(normalizedKey)
            especialidadesMap.set(normalizedKey, {
              ...existing,
              count: existing.count + 1,
            })
          } else {
            // Use title case for consistent display
            const displayName = toTitleCase(especialidad)
            especialidadesMap.set(normalizedKey, {
              displayName,
              count: 1,
            })
          }
        }
      })

      const especialidades = Array.from(especialidadesMap.entries())
        .map(([normalizedKey, data]) => ({
          id: normalizedKey.replace(/\s+/g, "-"),
          nombre: data.displayName,
          count: data.count,
        }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre))

      return NextResponse.json({
        success: true,
        especialidades,
        total: especialidades.length,
        query: null,
        filters: { localidad: null, prestador: null, provincia: null },
        debug: {
          totalRecords: data?.length || 0,
          uniqueEspecialidades: especialidades.length,
        },
        message: "Todas las especialidades cargadas",
      })
    }

    let supabaseQuery = supabase.from("Cartilla").select("ESPECIALIDAD").limit(limit)

    // Solo aplicar filtro de especialidad si hay query real (no "*")
    if (query && query !== "*" && query.length > 1) {
      supabaseQuery = supabaseQuery.ilike("ESPECIALIDAD", `%${query}%`)
    }

    if (localidad) {
      const localidadVariations = normalizeCABA(localidad)
      console.log("🔍 EspecialidadSearch - Variaciones de localidad:", localidadVariations)

      if (localidadVariations.length > 1) {
        // Es CABA, buscar en todas las variaciones
        const localidadConditions = localidadVariations.map((variation) => `LOCALIDAD.ilike.%${variation}%`).join(",")
        supabaseQuery = supabaseQuery.or(localidadConditions)
      } else {
        supabaseQuery = supabaseQuery.ilike("LOCALIDAD", `%${localidad}%`)
      }
    }

    if (prestador) {
      supabaseQuery = supabaseQuery.ilike("NOMBRE_COMPLETO", `%${prestador}%`)
    }

    if (provincia) {
      const provinciaVariations = normalizeCABA(provincia)
      console.log("🔍 EspecialidadSearch - Variaciones de provincia:", provinciaVariations)

      if (provinciaVariations.length > 1) {
        // Es CABA, buscar en todas las variaciones
        const provinciaConditions = provinciaVariations.map((variation) => `PROVINCIA.ilike.%${variation}%`).join(",")
        supabaseQuery = supabaseQuery.or(provinciaConditions)
      } else {
        supabaseQuery = supabaseQuery.ilike("PROVINCIA", `%${provincia}%`)
      }
    }

    const { data, error } = await supabaseQuery

    if (error) {
      console.error("❌ Supabase error en especialidades/search:", error)
      return NextResponse.json({ success: false, especialidades: [], error: error.message }, { status: 500 })
    }

    // Procesar especialidades únicas con normalización
    const especialidadesMap = new Map()

    data?.forEach((record) => {
      const especialidad = record.ESPECIALIDAD?.trim()
      if (especialidad) {
        // Use normalized text as key for deduplication
        const normalizedKey = normalizeSpecialtyText(especialidad)

        if (especialidadesMap.has(normalizedKey)) {
          const existing = especialidadesMap.get(normalizedKey)
          especialidadesMap.set(normalizedKey, {
            ...existing,
            count: existing.count + 1,
          })
        } else {
          // Use title case for consistent display
          const displayName = toTitleCase(especialidad)
          especialidadesMap.set(normalizedKey, {
            displayName,
            count: 1,
          })
        }
      }
    })

    const especialidades = Array.from(especialidadesMap.entries())
      .map(([normalizedKey, data]) => ({
        id: normalizedKey.replace(/\s+/g, "-"),
        nombre: data.displayName,
        count: data.count,
      }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre))

    return NextResponse.json({
      success: true,
      especialidades,
      total: especialidades.length,
      query: query && query !== "*" ? query : null, // No mostrar "*" en la respuesta
      filters: { localidad, prestador, provincia },
      debug: {
        totalRecords: data?.length || 0,
        uniqueEspecialidades: especialidades.length,
      },
    })
  } catch (error) {
    console.error("❌ API Error en especialidades/search:", error)
    const errorMessage = error instanceof Error ? error.message : "Error desconocido"
    return NextResponse.json({ success: false, especialidades: [], error: errorMessage }, { status: 500 })
  }
}
