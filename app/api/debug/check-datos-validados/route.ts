import { NextResponse } from "next/server"
import { getSupabaseClient } from "@/lib/supabase-dynamic"

export async function GET() {
  try {
    console.log("🔍 Verificando tabla DatosValidados...")

    const supabase = await getSupabaseClient(true) // service role

    // Verificar si la tabla existe
    const { data: tables, error: tablesError } = await supabase
      .from("information_schema.tables")
      .select("table_name")
      .eq("table_schema", "public")
      .eq("table_name", "DatosValidados")

    if (tablesError) {
      console.error("❌ Error verificando tablas:", tablesError)
      return NextResponse.json(
        {
          error: "Error verificando tablas",
          details: tablesError,
        },
        { status: 500 },
      )
    }

    const tableExists = tables && tables.length > 0
    console.log("📊 Tabla DatosValidados existe:", tableExists)

    if (!tableExists) {
      return NextResponse.json({
        exists: false,
        message: "La tabla DatosValidados no existe",
        availableTables: tables,
      })
    }

    // Si existe, verificar estructura
    const { data: columns, error: columnsError } = await supabase
      .from("information_schema.columns")
      .select("column_name, data_type")
      .eq("table_schema", "public")
      .eq("table_name", "DatosValidados")

    if (columnsError) {
      console.error("❌ Error verificando columnas:", columnsError)
    }

    // Intentar hacer una consulta simple
    const { data: testData, error: testError } = await supabase.from("DatosValidados").select("*").limit(1)

    return NextResponse.json({
      exists: true,
      structure: columns || [],
      testQuery: {
        success: !testError,
        error: testError?.message,
        sampleData: testData,
      },
      message: "Tabla DatosValidados verificada",
    })
  } catch (error) {
    console.error("❌ Error general:", error)
    return NextResponse.json(
      {
        error: "Error general verificando DatosValidados",
        details: error,
      },
      { status: 500 },
    )
  }
}
