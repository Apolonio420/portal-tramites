import { NextResponse } from "next/server"
import { supabase } from "@/lib/supabase"

export async function GET() {
  try {
    console.log("🔍 Verificando todas las tablas disponibles...")

    // Obtener lista de tablas
    const { data: tables, error: tablesError } = await supabase.rpc("get_table_names")

    if (tablesError) {
      console.log("No se pudo obtener lista de tablas, probando tablas conocidas...")
    }

    // Tablas conocidas que podrían tener datos geográficos
    const tablesToCheck = [
      "Base Geografica",
      "Cartilla",
      "Red Farmacias",
      "DatosValidados",
      "BaseContactos",
      "Afiliado",
    ]

    const results = {}

    for (const tableName of tablesToCheck) {
      try {
        console.log(`🔍 Verificando tabla: ${tableName}`)

        // Obtener muestra de datos
        const { data, error } = await supabase.from(tableName).select("*").limit(5)

        if (!error && data && data.length > 0) {
          // Buscar columnas que podrían tener datos geográficos
          const firstRow = data[0]
          const geoColumns = Object.keys(firstRow).filter(
            (key) =>
              key.toLowerCase().includes("provincia") ||
              key.toLowerCase().includes("localidad") ||
              key.toLowerCase().includes("ciudad") ||
              key.toLowerCase().includes("region") ||
              key.toLowerCase().includes("partido"),
          )

          results[tableName] = {
            success: true,
            totalRows: data.length,
            geoColumns: geoColumns,
            sample: data.map((row) => {
              const geoData = {}
              geoColumns.forEach((col) => {
                geoData[col] = row[col]
              })
              return geoData
            }),
            allColumns: Object.keys(firstRow),
          }

          // Si encontramos datos geográficos, buscar provincias únicas
          if (geoColumns.length > 0) {
            const provinciaCol = geoColumns.find((col) => col.toLowerCase().includes("provincia"))

            if (provinciaCol) {
              const { data: provinciaData } = await supabase.from(tableName).select(provinciaCol).limit(1000)

              if (provinciaData) {
                const provinciasUnicas = [
                  ...new Set(
                    provinciaData
                      .map((row) => row[provinciaCol])
                      .filter(Boolean)
                      .map((p) => p.toString().trim()),
                  ),
                ].sort()

                results[tableName].provinciasUnicas = provinciasUnicas
                results[tableName].totalProvincias = provinciasUnicas.length
              }
            }
          }
        } else {
          results[tableName] = {
            success: false,
            error: error?.message || "No data found",
          }
        }
      } catch (err) {
        results[tableName] = {
          success: false,
          error: err instanceof Error ? err.message : "Unknown error",
        }
      }
    }

    return NextResponse.json({
      success: true,
      results: results,
      summary: {
        tablesWithGeoData: Object.keys(results).filter(
          (table) => results[table].success && results[table].geoColumns?.length > 0,
        ),
        totalTablesChecked: tablesToCheck.length,
      },
    })
  } catch (error) {
    console.error("❌ Error verificando tablas:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Error desconocido",
      },
      { status: 500 },
    )
  }
}
