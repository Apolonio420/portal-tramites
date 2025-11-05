"use server"
import { getSupabaseClient } from "@/lib/supabase-dynamic"
import { redirect } from "next/navigation"
import { cookies } from "next/headers"

export async function guardarDatosValidados(data: {
  dni: string
  telefono: string | null
  email: string | null
  datosActualizados?: { telefono?: string; email?: string }
}) {
  try {
    console.log("💾 Guardando datos validados para DNI:", data.dni)

    const supabase = await getSupabaseClient(true) // service role
    const upsertData = {
      dni: data.dni,
      telefono_validado: data.telefono,
      email_validado: data.email,
      metodo_verificacion: "manual",
      fecha_validacion: new Date().toISOString(),
    }

    console.log("💾 Datos a guardar:", upsertData)

    const { error } = await supabase
      .from("DatosValidados")
      .upsert(upsertData, { onConflict: "dni", ignoreDuplicates: false })

    if (error) {
      console.error("❌ Error guardando datos validados:", error)
      throw error
    }

    console.log("✅ Datos validados guardados correctamente")
    return { success: true }
  } catch (error) {
    console.error("❌ Error en guardarDatosValidados:", error)
    throw error
  }
}

export async function obtenerDatosValidados() {
  try {
    // Obtener el DNI del usuario desde las cookies
    const cookieStore = cookies()
    const dni = cookieStore.get("user_dni")?.value

    if (!dni) {
      console.log("❌ No hay DNI en las cookies para obtener datos validados")
      return null
    }

    console.log("🔍 Obteniendo datos validados para DNI:", dni)

    const supabase = await getSupabaseClient()
    const { data, error } = await supabase.from("DatosValidados").select("*").eq("dni", dni).single()

    if (error) {
      if (error.code === "PGRST116") {
        console.log("ℹ️ No hay datos validados para este DNI (normal en primera vez)")
        return null
      }
      console.log("❌ Error obteniendo datos validados:", error.message)
      return null
    }

    console.log("✅ Datos validados obtenidos:", data)
    return data
  } catch (error) {
    console.error("❌ Error inesperado en obtenerDatosValidados:", error)
    return null
  }
}

export async function validateUserData(formData: FormData) {
  try {
    console.log("🔍 Validando datos de usuario...")

    const telefono = formData.get("telefono") as string
    const email = formData.get("email") as string

    // Obtener DNI de las cookies
    const cookieStore = cookies()
    const dni = cookieStore.get("user_dni")?.value

    if (!dni) {
      throw new Error("No se encontró el DNI del usuario")
    }

    if (!telefono && !email) {
      throw new Error("Debe proporcionar al menos teléfono o email")
    }

    console.log("💾 Guardando datos validados:", { dni, telefono, email })

    // Guardar datos validados
    await guardarDatosValidados({
      dni,
      telefono: telefono || null,
      email: email || null,
    })

    console.log("✅ Datos validados guardados correctamente")
  } catch (error) {
    console.error("❌ Error en validateUserData:", error)
    throw error
  }

  redirect("/new-claim")
}
