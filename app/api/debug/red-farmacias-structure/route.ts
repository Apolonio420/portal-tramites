import { NextResponse } from "next/server"
import { getSupabaseClient } from "@/lib/supabase"

export async function GET() {
  const supabase = getSupabaseClient()

  try {
    const { data: farmacias, error } = await supabase.from("red_de_farmacias").select(`
        id,
        nombre,
        direccion,
        telefono,
        latitud,
        longitud,
        horario,
        coordenadas,
        ciudad (
          id,
          nombre,
          provincia_id
        )
      `)

    if (error) {
      console.error("Error fetching data:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data: farmacias }, { status: 200 })
  } catch (error: any) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
