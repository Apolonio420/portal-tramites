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
    const radio = Number.parseInt(searchParams.get("radio") || "50")
    const limit = Number.parseInt(searchParams.get("limit") || "100")

    console.log("🔍 Buscando red de farmacias con término:", {
      searchQuery: query || "",
      localidad,
      especialidad,
      radio,
    })

    // Si no hay query Y no hay localidad, devolver vacío
    if (!query && !localidad) {
      return NextResponse.json({
        success: true,
        farmacias: [],
        message: "No search parameters provided",
      })
    }

    // Construir la consulta base
    let queryBuilder = supabase.from("Red de Farmacias").select("*").limit(limit)

    // Si hay query de búsqueda, aplicarla
    if (query && query.trim() && query !== "*" && query !== "a") {
      queryBuilder = queryBuilder.or(`Farmacia.ilike.%${query}%,Direccion.ilike.%${query}%`)
    }

    // Filtro por localidad
    if (localidad && localidad.trim()) {
      const localidadVariations = normalizeCABA(localidad)
      console.log("🔍 RedFarmaciasSearch - Variaciones de localidad:", localidadVariations)

      if (localidadVariations.length > 1) {
        // Es CABA, buscar en todas las variaciones
        const localidadConditions = localidadVariations
          .map((variation) => `Zona.ilike.%${variation}%,Region.ilike.%${variation}%`)
          .join(",")
        queryBuilder = queryBuilder.or(localidadConditions)
      } else {
        queryBuilder = queryBuilder.or(`Zona.ilike.%${localidad}%,Region.ilike.%${localidad}%`)
      }
    }

    const { data: farmacias, error } = await queryBuilder

    if (error) {
      console.error("❌ Error en búsqueda de Red de Farmacias:", error)
      return NextResponse.json({ error: "Error en la búsqueda" }, { status: 500 })
    }

    console.log(`✅ Encontradas ${farmacias?.length || 0} farmacias en Red de Farmacias`)

    const transformedFarmacias = (farmacias || []).map((farmacia) => ({
      id: farmacia.id?.toString() || Math.random().toString(),
      nombre: farmacia.Nombre || farmacia.Farmacia || "",
      direccion: farmacia.Direccion || farmacia.Domicilio || "",
      zona: farmacia.Zona || "",
      region: farmacia.Region || "",
      telefono: farmacia.Telefono || "",
    }))

    return NextResponse.json({
      success: true,
      farmacias: transformedFarmacias,
      total: transformedFarmacias.length,
      query: query && query !== "*" ? query : null,
      filters: { localidad, especialidad },
      debug: {
        fieldsUsed: ["Nombre", "Farmacia", "Direccion", "Domicilio", "Zona", "Region", "Telefono"],
      },
    })
  } catch (error) {
    console.error("❌ API Error en red-farmacias/search:", error)
    const errorMessage = error instanceof Error ? error.message : "Error desconocido"
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}
