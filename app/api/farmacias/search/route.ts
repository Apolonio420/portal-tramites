import { type NextRequest, NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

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

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get("q")
    const localidad = searchParams.get("localidad")
    const especialidad = searchParams.get("especialidad")
    const radio = Number.parseInt(searchParams.get("radio") || "20")

    console.log("🔍 Búsqueda en Farmacias:", { query, localidad, especialidad, radio })

    // Construir la consulta base
    let queryBuilder = supabase.from("Farmacias").select("*")

    // Si hay query de búsqueda, aplicarla
    if (query && query.trim() && query !== "*" && query !== "a") {
      queryBuilder = queryBuilder.ilike("Nombre", `%${query}%`)
    }

    // Si hay localidad, buscar de manera flexible
    if (localidad && localidad.trim()) {
      console.log("🔍 Buscando por localidad:", localidad)

      const localidadVariations = normalizeCABA(localidad)
      console.log("🔍 FarmaciasSearch - Variaciones de localidad:", localidadVariations)

      if (localidadVariations.length > 1) {
        // Es CABA, buscar en todas las variaciones en múltiples campos
        const allConditions = []

        localidadVariations.forEach((variation) => {
          allConditions.push(`Localidad.ilike.%${variation}%`)
          allConditions.push(`Partido.ilike.%${variation}%`)
          allConditions.push(`Provincia.ilike.%${variation}%`)
        })

        queryBuilder = queryBuilder.or(allConditions.join(","))
        console.log("🔍 Condiciones de búsqueda CABA:", allConditions)
      } else {
        // Extraer palabras clave de la localidad (ej: "Necochea - Quequen" -> ["necochea", "quequen"])
        const palabrasLocalidad = localidad
          .toLowerCase()
          .split(/[\s-]+/)
          .filter((p) => p.length > 2)

        console.log("🔍 Palabras clave extraídas:", palabrasLocalidad)

        if (palabrasLocalidad.length > 0) {
          // Buscar por cualquiera de las palabras en Localidad, Partido o Provincia
          const condicionesLocalidad = []
          palabrasLocalidad.forEach((palabra) => {
            condicionesLocalidad.push(`Localidad.ilike.%${palabra}%`)
            condicionesLocalidad.push(`Partido.ilike.%${palabra}%`)
            condicionesLocalidad.push(`Provincia.ilike.%${palabra}%`)
          })

          queryBuilder = queryBuilder.or(condicionesLocalidad.join(","))
          console.log("🔍 Condiciones de búsqueda:", condicionesLocalidad)
        }
      }
    }

    // Aplicar límite
    queryBuilder = queryBuilder.limit(100)

    const { data: farmacias, error } = await queryBuilder

    if (error) {
      console.error("❌ Error en búsqueda de Farmacias:", error)
      return NextResponse.json({ error: "Error en la búsqueda" }, { status: 500 })
    }

    console.log(`✅ Encontradas ${farmacias?.length || 0} farmacias`)

    // Log de las primeras farmacias encontradas para debug
    if (farmacias && farmacias.length > 0) {
      console.log("📋 Primeras farmacias encontradas:")
      farmacias.slice(0, 3).forEach((f, i) => {
        console.log(`${i + 1}. ${f.Nombre} - ${f.Localidad}, ${f.Partido} (${f.Provincia})`)
      })
    }

    return NextResponse.json({
      success: true,
      farmacias: farmacias || [],
      total: farmacias?.length || 0,
    })
  } catch (error) {
    console.error("❌ Error general en búsqueda de Farmacias:", error)
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
  }
}
