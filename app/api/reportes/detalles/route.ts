import { type NextRequest, NextResponse } from "next/server"
import { getSupabaseClient } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const fechaInicio = searchParams.get("fechaInicio")
    const fechaFin = searchParams.get("fechaFin")
    const categoria = searchParams.get("categoria")
    const estado = searchParams.get("estado")
    const motivo = searchParams.get("motivo")
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "50")
    const search = searchParams.get("search")

    const fechaDesde = searchParams.get("fechaDesde")
    const fechaHasta = searchParams.get("fechaHasta")
    const dniFilter = searchParams.get("dniFilter")
    const categoriaFilter = searchParams.get("categoriaFilter")
    const emailFilter = searchParams.get("emailFilter")
    const telefonoFilter = searchParams.get("telefonoFilter")
    const estadoFilter = searchParams.get("estadoFilter")

    const sortBy = searchParams.get("sortBy")
    const sortDirection = searchParams.get("sortDirection") || "asc"

    console.log("[v0] API DETALLES - Parámetros recibidos:", {
      fechaInicio,
      fechaFin,
      categoria,
      estado,
      motivo,
      page,
      limit,
      search,
      fechaDesde,
      fechaHasta,
      dniFilter,
      categoriaFilter,
      emailFilter,
      telefonoFilter,
      estadoFilter,
      sortBy,
      sortDirection,
    })

    const supabase = getSupabaseClient()

    // Construir query base
    let query = supabase.from("Reclamos").select("*", { count: "exact" })

    // Aplicar filtros básicos (desde filtros principales)
    if (fechaInicio) {
      query = query.gte("created_at", fechaInicio)
    }
    if (fechaFin) {
      const fechaFinCompleta = new Date(fechaFin)
      fechaFinCompleta.setHours(23, 59, 59, 999)
      query = query.lte("created_at", fechaFinCompleta.toISOString())
    }
    if (categoria) {
      query = query.eq("categoria", categoria)
    }
    if (estado) {
      query = query.eq("estado", estado)
    }
    if (motivo) {
      query = query.eq("subcategoria", motivo)
    }

    // Filtros de columna específicos
    if (fechaDesde) {
      query = query.gte("created_at", fechaDesde)
    }
    if (fechaHasta) {
      const fechaHastaCompleta = new Date(fechaHasta)
      fechaHastaCompleta.setHours(23, 59, 59, 999)
      query = query.lte("created_at", fechaHastaCompleta.toISOString())
    }
    if (dniFilter) {
      query = query.ilike("dni", `%${dniFilter}%`)
    }
    if (categoriaFilter) {
      const categorias = categoriaFilter.split(",").filter(Boolean)
      if (categorias.length > 0) {
        query = query.in("categoria", categorias)
      }
    }
    if (emailFilter) {
      query = query.ilike("email", `%${emailFilter}%`)
    }
    if (telefonoFilter) {
      query = query.ilike("numero_telefono", `%${telefonoFilter}%`)
    }
    if (estadoFilter) {
      const estados = estadoFilter.split(",").filter(Boolean)
      if (estados.length > 0) {
        query = query.in("estado", estados)
      }
    }

    // Búsqueda por texto
    if (search) {
      query = query.or(`dni.ilike.%${search}%,categoria.ilike.%${search}%,subcategoria.ilike.%${search}%`)
    }

    if (sortBy) {
      const ascending = sortDirection === "asc"

      switch (sortBy) {
        case "fecha":
          query = query.order("created_at", { ascending })
          break
        case "dni":
          query = query.order("dni", { ascending })
          break
        case "categoria":
          query = query.order("categoria", { ascending })
          break
        case "email":
          query = query.order("email", { ascending, nullsFirst: !ascending })
          break
        case "telefono":
          query = query.order("numero_telefono", { ascending, nullsFirst: !ascending })
          break
        case "estado":
          // For estado, we need custom ordering: nuevo/sin_empezar -> en_proceso -> resuelto
          if (ascending) {
            query = query.order("estado", { ascending: true })
          } else {
            query = query.order("estado", { ascending: false })
          }
          break
        case "observaciones":
          query = query.order("observaciones", { ascending, nullsFirst: !ascending })
          break
        default:
          // Default sort by created_at descending
          query = query.order("created_at", { ascending: false })
      }
    } else {
      // Default sort by created_at descending when no sort is specified
      query = query.order("created_at", { ascending: false })
    }

    // Paginación
    const offset = (page - 1) * limit
    query = query.range(offset, offset + limit - 1)

    const { data: reclamos, error, count } = await query

    if (error) {
      console.error("[v0] API DETALLES - Error en consulta:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Procesar datos para incluir información extraída del detalle
    const reclamosProcesados = (reclamos || []).map((reclamo) => {
      const detalle = reclamo.detalle || {}

      // Extraer email con múltiples variaciones
      const email =
        reclamo.email || detalle.email || detalle.correo || detalle.email_contacto || detalle.correoContacto || ""

      // Extraer teléfono con múltiples variaciones
      const telefono =
        reclamo.telefono ||
        reclamo.numero_telefono ||
        detalle.telefono ||
        detalle.numero_telefono ||
        detalle.telefono_contacto ||
        detalle.telefonoContacto ||
        ""

      return {
        ...reclamo,
        email_extraido: email,
        telefono_extraido: telefono,
        region_extraida: detalle.region || detalle.provincia || "",
        localidad_extraida: detalle.localidad || detalle.ciudad || "",
        especialidad_extraida: detalle.especialidad || "",
        prestador_extraido: detalle.prestador || "",
        farmacia_extraida: detalle.farmacia || "",
      }
    })

    const totalPages = Math.ceil((count || 0) / limit)

    return NextResponse.json({
      success: true,
      data: reclamosProcesados,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    })
  } catch (error: any) {
    console.error("[v0] API DETALLES - Error inesperado:", error)
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
  }
}
