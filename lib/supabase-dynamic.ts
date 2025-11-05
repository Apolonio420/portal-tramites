import { getSupabaseClient as getClient, getSupabaseServiceRoleClient as getServiceClient } from "./supabase"

export async function getSupabaseClient(isService = false) {
  try {
    if (isService) {
      console.log("🔧 Usando cliente Supabase con service role...")
      return getServiceClient()
    } else {
      console.log("🔧 Usando cliente Supabase normal...")
      return getClient()
    }
  } catch (error) {
    console.error("❌ Error obteniendo cliente Supabase:", error)
    throw error
  }
}
