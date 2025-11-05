// NO importar supabase en el scope del módulo

export interface FiltrosReporte {
  fechaInicio?: string
  fechaFin?: string
  estado?: string
  categoria?: string
  motivo?: string
  subcategoria?: string
  subsubcategoria?: string
  categoriaSeleccionada?: string
}

export interface EstadisticasReporte {
  totalReclamos: number
  reclamosConReiteraciones: number
  promedioReiteraciones: number
  reclamosPorEstado: { estado: string; cantidad: number }[]
  reclamosPorCategoria: { categoria: string; cantidad: number }[]
  reclamosPorSubcategoria: { subcategoria: string; cantidad: number }[]
  reclamosPorSubsubcategoria: { subsubcategoria: string; cantidad: number }[]
  topLocalidades: { localidad: string; cantidad: number }[]
  topRegiones: { region: string; cantidad: number }[]
  topEspecialidades: { especialidad: string; cantidad: number }[]
  reclamosPorMes: { mes: string; cantidad: number }[]
}

export class ReportesService {
  async obtenerEstadisticas(filtros: FiltrosReporte = {}): Promise<{
    success: boolean
    data?: EstadisticasReporte
    error?: string
  }> {
    try {
      const { getSupabaseClient } = await import("@/lib/supabase")
      const supabase = getSupabaseClient()

      console.log("📊 [REPORTES SERVICE] Starting statistics calculation with filters:", filtros)

      let query = supabase.from("Reclamos").select("*")

      if (filtros.fechaInicio) {
        query = query.gte("created_at", filtros.fechaInicio)
      }
      if (filtros.fechaFin) {
        const fechaFinCompleta = new Date(filtros.fechaFin)
        fechaFinCompleta.setHours(23, 59, 59, 999)
        query = query.lte("created_at", fechaFinCompleta.toISOString())
      }
      if (filtros.estado) {
        query = query.eq("estado", filtros.estado)
      }
      if (filtros.categoria) {
        query = query.eq("categoria", filtros.categoria)
      }
      if (filtros.subcategoria) {
        query = query.eq("subcategoria", filtros.subcategoria)
      }
      if (filtros.subsubcategoria) {
        query = query.eq("subsubcategoria", filtros.subsubcategoria)
      }

      console.log("📊 [REPORTES SERVICE] Executing query...")
      const { data: reclamos, error } = await query

      if (error) {
        console.error("❌ [REPORTES SERVICE] Error in Supabase query:", error)
        return { success: false, error: error.message }
      }

      if (!reclamos) {
        console.log("📊 [REPORTES SERVICE] No data returned from query")
        return { success: false, error: "No se pudieron obtener los reclamos" }
      }

      console.log(`📊 [REPORTES SERVICE] Processing ${reclamos.length} reclamos`)

      if (reclamos.length === 0) {
        console.log("📊 [REPORTES SERVICE] No reclamos found for the given filters")
        return {
          success: true,
          data: {
            totalReclamos: 0,
            reclamosConReiteraciones: 0,
            promedioReiteraciones: 0,
            reclamosPorEstado: [],
            reclamosPorCategoria: [],
            reclamosPorSubcategoria: [],
            reclamosPorSubsubcategoria: [],
            topLocalidades: [],
            topRegiones: [],
            topEspecialidades: [],
            reclamosPorMes: [],
          },
        }
      }

      let subcategoriaData = reclamos
      let subsubcategoriaData = reclamos
      if (filtros.categoriaSeleccionada) {
        subcategoriaData = reclamos.filter((r) => r.categoria === filtros.categoriaSeleccionada)
        subsubcategoriaData = reclamos.filter((r) => r.categoria === filtros.categoriaSeleccionada)
        console.log(
          `📊 [REPORTES SERVICE] Filtered data for categoria "${filtros.categoriaSeleccionada}": ${subcategoriaData.length} items`,
        )
      }

      const estadisticas: EstadisticasReporte = {
        totalReclamos: reclamos.length,
        reclamosConReiteraciones: reclamos.filter((r) => r.reiteraciones && r.reiteraciones > 0).length,
        promedioReiteraciones:
          reclamos.length > 0 ? reclamos.reduce((sum, r) => sum + (r.reiteraciones || 0), 0) / reclamos.length : 0,
        reclamosPorEstado: this.calcularPorCampo(reclamos, "estado"),
        reclamosPorCategoria: this.calcularPorCampo(reclamos, "categoria"),
        reclamosPorSubcategoria: this.calcularPorCampoJerarquico(
          subcategoriaData,
          "subcategoria",
          "categoria",
          filtros.categoriaSeleccionada,
        ),
        reclamosPorSubsubcategoria: this.calcularPorCampoJerarquico(
          subsubcategoriaData,
          "subsubcategoria",
          "categoria",
          filtros.categoriaSeleccionada,
        ),
        topLocalidades: this.calcularPorCampoDetalle(reclamos, "localidad").slice(0, 10),
        topRegiones: this.calcularPorCampoDetalle(reclamos, "region").slice(0, 10),
        topEspecialidades: this.calcularPorCampoDetalle(reclamos, "especialidad").slice(0, 10),
        reclamosPorMes: this.calcularTendenciaMensual(reclamos),
      }

      console.log("📊 [REPORTES SERVICE] Statistics calculated:", {
        totalReclamos: estadisticas.totalReclamos,
        categorias: estadisticas.reclamosPorCategoria.length,
        subcategorias: estadisticas.reclamosPorSubcategoria.length,
        subsubcategorias: estadisticas.reclamosPorSubsubcategoria.length,
        categoriaSeleccionada: filtros.categoriaSeleccionada,
      })

      return { success: true, data: estadisticas }
    } catch (error: any) {
      console.error("❌ [REPORTES SERVICE] Error in obtenerEstadisticas:", error)
      return { success: false, error: error.message }
    }
  }

  private calcularPorCampo(reclamos: any[], campo: string): any[] {
    const conteo: { [key: string]: number } = {}

    reclamos.forEach((reclamo) => {
      const valor = reclamo[campo] || "Sin especificar"
      conteo[valor] = (conteo[valor] || 0) + 1
    })

    const resultado = Object.entries(conteo)
      .map(([key, cantidad]) => ({
        [campo]: key,
        cantidad,
      }))
      .sort((a, b) => b.cantidad - a.cantidad)

    console.log(`📊 [REPORTES SERVICE] ${campo}:`, resultado.slice(0, 5))
    return resultado
  }

  private calcularPorCampoJerarquico(
    reclamos: any[],
    campo: string,
    campoParent: string,
    categoriaSeleccionada?: string,
  ): any[] {
    const conteo: { [key: string]: number } = {}

    reclamos.forEach((reclamo) => {
      const valor = reclamo[campo] || "Sin especificar"
      const parent = reclamo[campoParent] || "Sin categoría"

      // If no categoria is selected, show hierarchical labels
      const label = categoriaSeleccionada ? valor : `${parent} → ${valor}`

      conteo[label] = (conteo[label] || 0) + 1
    })

    const resultado = Object.entries(conteo)
      .map(([key, cantidad]) => ({
        [campo]: key,
        cantidad,
      }))
      .sort((a, b) => b.cantidad - a.cantidad)

    console.log(`📊 [REPORTES SERVICE] ${campo} (jerárquico):`, resultado.slice(0, 5))
    return resultado
  }

  private calcularPorCampoDetalle(reclamos: any[], campo: string): any[] {
    const conteo: { [key: string]: number } = {}

    reclamos.forEach((reclamo) => {
      let valor = `Sin ${campo}`
      try {
        if (reclamo.detalle && typeof reclamo.detalle === "object") {
          valor = reclamo.detalle[campo] || `Sin ${campo}`
          // Para región, también revisar provincia
          if (campo === "region" && valor === `Sin ${campo}`) {
            valor = reclamo.detalle.provincia || `Sin ${campo}`
          }
        }
      } catch (error) {
        console.error(`Error extrayendo ${campo}:`, error)
        valor = `Sin ${campo}`
      }

      conteo[valor] = (conteo[valor] || 0) + 1
    })

    const resultado = Object.entries(conteo)
      .map(([key, cantidad]) => ({
        [campo]: key,
        cantidad,
      }))
      .sort((a, b) => b.cantidad - a.cantidad)

    console.log(`📊 ${campo} (detalle):`, resultado.slice(0, 5))
    return resultado
  }

  private calcularTendenciaMensual(reclamos: any[]): { mes: string; cantidad: number }[] {
    const conteoMensual: { [key: string]: number } = {}

    reclamos.forEach((reclamo) => {
      if (reclamo.created_at) {
        const fecha = new Date(reclamo.created_at)
        const mes = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}`
        conteoMensual[mes] = (conteoMensual[mes] || 0) + 1
      }
    })

    return Object.entries(conteoMensual)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([mes, cantidad]) => ({ mes, cantidad }))
  }

  async obtenerDatosParaExportar(filtros: FiltrosReporte = {}): Promise<{
    success: boolean
    data?: any[]
    error?: string
  }> {
    return this.exportarDatos(filtros)
  }

  async exportarDatos(filtros: FiltrosReporte = {}): Promise<{
    success: boolean
    data?: any[]
    error?: string
  }> {
    try {
      const { getSupabaseClient } = await import("@/lib/supabase")
      const supabase = getSupabaseClient()

      let query = supabase.from("Reclamos").select("*")

      if (filtros.fechaInicio) {
        query = query.gte("created_at", filtros.fechaInicio)
      }
      if (filtros.fechaFin) {
        query = query.lte("created_at", filtros.fechaFin)
      }
      if (filtros.estado) {
        query = query.eq("estado", filtros.estado)
      }
      if (filtros.categoria) {
        query = query.eq("categoria", filtros.categoria)
      }
      if (filtros.subcategoria) {
        query = query.eq("subcategoria", filtros.subcategoria)
      }
      if (filtros.subsubcategoria) {
        query = query.eq("subsubcategoria", filtros.subsubcategoria)
      }

      const { data, error } = await query

      if (error) {
        return { success: false, error: error.message }
      }

      return { success: true, data: data || [] }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  async actualizarEstadoReclamo(
    id: string,
    estado: string,
  ): Promise<{
    success: boolean
    error?: string
  }> {
    try {
      const { getSupabaseClient } = await import("@/lib/supabase")
      const supabase = getSupabaseClient()

      const { error } = await supabase
        .from("Reclamos")
        .update({
          estado,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)

      if (error) {
        console.error("❌ [REPORTES SERVICE] Error updating status:", error)
        return { success: false, error: error.message }
      }

      console.log(`✅ [REPORTES SERVICE] Status updated for claim ${id}: ${estado}`)
      return { success: true }
    } catch (error: any) {
      console.error("❌ [REPORTES SERVICE] Error in actualizarEstadoReclamo:", error)
      return { success: false, error: error.message }
    }
  }

  async obtenerDatosJerarquicos(
    categoria?: string,
    subcategoria?: string,
  ): Promise<{
    success: boolean
    data?: any[]
    error?: string
  }> {
    try {
      const { getSupabaseClient } = await import("@/lib/supabase")
      const supabase = getSupabaseClient()

      let query = supabase.from("Reclamos").select("*")

      if (categoria) {
        query = query.eq("categoria", categoria)
      }
      if (subcategoria) {
        query = query.eq("subcategoria", subcategoria)
      }

      const { data, error } = await query

      if (error) {
        return { success: false, error: error.message }
      }

      return { success: true, data: data || [] }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }
}

export const reportesService = new ReportesService()
