import { type NextRequest, NextResponse } from "next/server"
import { reportesService } from "@/app/lib/services/reportes-service"
import * as XLSX from "xlsx"

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const fechaInicio = searchParams.get("fechaInicio")
    const fechaFin = searchParams.get("fechaFin")
    const categoria = searchParams.get("categoria")
    const estado = searchParams.get("estado")
    const formato = searchParams.get("formato") || "xlsx"

    console.log("[v0] API EXPORTAR - Parámetros recibidos:", {
      fechaInicio,
      fechaFin,
      categoria,
      estado,
      formato,
    })

    // Validar fechas requeridas
    if (!fechaInicio || !fechaFin) {
      return NextResponse.json({ error: "fechaInicio y fechaFin son requeridos" }, { status: 400 })
    }

    // Construir filtros
    const filtros = {
      fechaInicio,
      fechaFin,
      categoria: categoria || undefined,
      estado: estado || undefined,
    }

    console.log("[v0] API EXPORTAR - Filtros construidos:", filtros)

    const resultado = await reportesService.exportarDatos(filtros)

    if (!resultado.success || !resultado.data) {
      console.error("[v0] API EXPORTAR - Error del servicio:", resultado.error)
      return NextResponse.json({ error: resultado.error || "Error al obtener datos" }, { status: 500 })
    }

    const reclamos = resultado.data

    if (formato === "xlsx" || formato === "excel") {
      // Función para extraer valores del JSON detalle con múltiples variaciones de nombres
      const extraerDetalle = (detalle: any, campos: string[]): string => {
        if (!detalle || typeof detalle !== "object") return ""

        // Intentar múltiples variaciones de nombres de campo
        for (const campo of campos) {
          if (detalle[campo]) return String(detalle[campo])
        }
        return ""
      }

      // Función para extraer email con múltiples variaciones
      const extraerEmail = (reclamo: any): string => {
        // Primero intentar campos directos
        if (reclamo.email) return String(reclamo.email)
        if (reclamo.correo) return String(reclamo.correo)
        if (reclamo.mail) return String(reclamo.mail)

        // Luego intentar en detalle con múltiples variaciones
        const detalle = reclamo.detalle || {}
        return extraerDetalle(detalle, [
          "email",
          "correo",
          "mail",
          "email_contacto",
          "correo_contacto",
          "emailContacto",
          "correoContacto",
          "Email",
          "Correo",
          "Mail",
        ])
      }

      // Función para extraer teléfono con múltiples variaciones
      const extraerTelefono = (reclamo: any): string => {
        // Primero intentar campos directos
        if (reclamo.telefono) return String(reclamo.telefono)
        if (reclamo.numero_telefono) return String(reclamo.numero_telefono)
        if (reclamo.phone) return String(reclamo.phone)

        // Luego intentar en detalle con múltiples variaciones
        const detalle = reclamo.detalle || {}
        return extraerDetalle(detalle, [
          "telefono",
          "numero_telefono",
          "phone",
          "telefono_contacto",
          "numeroTelefono",
          "telefonoContacto",
          "Telefono",
          "NumeroTelefono",
        ])
      }

      // Preparar datos para Excel
      const excelData = reclamos.map((reclamo: any) => {
        const detalle = reclamo.detalle || {}

        return {
          ID: reclamo.id || "",
          DNI: reclamo.dni || "",
          Categoría: reclamo.categoria || "",
          Subcategoría: reclamo.subcategoria || "",
          Subsubcategoría: reclamo.subsubcategoria || "",
          Estado: reclamo.estado || "",
          Prioridad: reclamo.prioridad || "",
          Reiteraciones: reclamo.reiteraciones || 0,
          "Fecha Creación": reclamo.created_at ? new Date(reclamo.created_at).toLocaleString("es-ES") : "",
          "Fecha Actualización": reclamo.updated_at ? new Date(reclamo.updated_at).toLocaleString("es-ES") : "",
          Email: extraerEmail(reclamo),
          Teléfono: extraerTelefono(reclamo),
          Región: extraerDetalle(detalle, ["region", "provincia", "Region", "Provincia"]),
          Localidad: extraerDetalle(detalle, ["localidad", "ciudad", "Localidad", "Ciudad"]),
          Especialidad: extraerDetalle(detalle, ["especialidad", "Especialidad"]),
          Prestador: extraerDetalle(detalle, ["prestador", "Prestador"]),
          Farmacia: extraerDetalle(detalle, ["farmacia", "Farmacia"]),
          "Detalle Adicional": extraerDetalle(detalle, [
            "detalle_adicional",
            "detalle",
            "observaciones",
            "comentarios",
          ]),
        }
      })

      // Crear workbook y worksheet
      const workbook = XLSX.utils.book_new()
      const worksheet = XLSX.utils.json_to_sheet(excelData)

      // Configurar ancho de columnas
      const columnWidths = [
        { wch: 10 }, // ID
        { wch: 12 }, // DNI
        { wch: 20 }, // Categoría
        { wch: 25 }, // Subcategoría
        { wch: 25 }, // Subsubcategoría
        { wch: 12 }, // Estado
        { wch: 10 }, // Prioridad
        { wch: 12 }, // Reiteraciones
        { wch: 20 }, // Fecha Creación
        { wch: 20 }, // Fecha Actualización
        { wch: 30 }, // Email
        { wch: 15 }, // Teléfono
        { wch: 15 }, // Región
        { wch: 20 }, // Localidad
        { wch: 25 }, // Especialidad
        { wch: 30 }, // Prestador
        { wch: 25 }, // Farmacia
        { wch: 40 }, // Detalle Adicional
      ]

      worksheet["!cols"] = columnWidths

      // Agregar worksheet al workbook
      XLSX.utils.book_append_sheet(workbook, worksheet, "Reclamos")

      // Generar buffer del archivo Excel
      const excelBuffer = XLSX.write(workbook, {
        type: "buffer",
        bookType: "xlsx",
        compression: true,
      })

      console.log("[v0] API EXPORTAR - Excel generado exitosamente")

      return new NextResponse(excelBuffer, {
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="reclamos_${fechaInicio}_${fechaFin}.xlsx"`,
        },
      })
    }

    if (formato === "csv") {
      // Función para extraer valores del JSON detalle
      const extraerDetalle = (detalle: any, campo: string): string => {
        if (!detalle || typeof detalle !== "object") return ""
        return detalle[campo] || ""
      }

      // Función para escapar campos CSV
      const escaparCSV = (valor: any): string => {
        if (valor === null || valor === undefined) return ""
        const str = String(valor)
        if (str.includes(",") || str.includes('"') || str.includes("\n")) {
          return `"${str.replace(/"/g, '""')}"`
        }
        return str
      }

      // Headers del CSV (sin acentos para compatibilidad)
      const headers = [
        "ID",
        "DNI",
        "Categoria",
        "Subcategoria",
        "Subsubcategoria",
        "Estado",
        "Prioridad",
        "Reiteraciones",
        "Fecha Creacion",
        "Fecha Actualizacion",
        "Email",
        "Telefono",
        "Detalle Adicional",
        "Region",
        "Localidad",
        "Especialidad",
        "Prestador",
        "Farmacia",
      ]

      // Generar filas CSV
      const filas = reclamos.map((reclamo: any) => {
        const detalle = reclamo.detalle || {}

        return [
          escaparCSV(reclamo.id),
          escaparCSV(reclamo.dni),
          escaparCSV(reclamo.categoria),
          escaparCSV(reclamo.subcategoria),
          escaparCSV(reclamo.subsubcategoria),
          escaparCSV(reclamo.estado),
          escaparCSV(reclamo.prioridad),
          escaparCSV(reclamo.reiteraciones),
          escaparCSV(reclamo.created_at),
          escaparCSV(reclamo.updated_at),
          escaparCSV(reclamo.email || extraerDetalle(detalle, "email") || extraerDetalle(detalle, "correo")),
          escaparCSV(reclamo.telefono || reclamo.numero_telefono || extraerDetalle(detalle, "telefono")),
          escaparCSV(extraerDetalle(detalle, "detalle_adicional")),
          escaparCSV(extraerDetalle(detalle, "region")),
          escaparCSV(extraerDetalle(detalle, "localidad")),
          escaparCSV(extraerDetalle(detalle, "especialidad")),
          escaparCSV(extraerDetalle(detalle, "prestador")),
          escaparCSV(extraerDetalle(detalle, "farmacia")),
        ].join(",")
      })

      // Construir CSV completo con BOM UTF-8
      const csvContent = "\uFEFF" + [headers.join(","), ...filas].join("\n")

      console.log("[v0] API EXPORTAR - CSV generado exitosamente")

      return new NextResponse(csvContent, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="reclamos_${fechaInicio}_${fechaFin}.csv"`,
        },
      })
    }

    return NextResponse.json({ error: "Formato no soportado. Use 'xlsx' o 'csv'" }, { status: 400 })
  } catch (error: any) {
    console.error("[v0] API EXPORTAR - Error inesperado:", error)
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
  }
}
