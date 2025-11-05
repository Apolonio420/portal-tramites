import DOMPurify from "isomorphic-dompurify"

// Sanitización de texto general
export function sanitizeText(input: string | undefined | null): string {
  if (!input) return ""

  // Remover caracteres peligrosos y normalizar
  return DOMPurify.sanitize(input.trim(), {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  })
    .replace(/[<>{}]/g, "") // Remover caracteres HTML adicionales
    .substring(0, 1000) // Limitar longitud
}

// Sanitización específica para nombres
export function sanitizeName(input: string | undefined | null): string {
  if (!input) return ""

  return sanitizeText(input)
    .replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s\-']/g, "") // Solo letras, espacios, guiones y apostrofes
    .substring(0, 100)
}

// Sanitización para DNI (solo números)
export function sanitizeDNI(input: string | undefined | null): string {
  if (!input) return ""

  return input.replace(/[^0-9]/g, "").substring(0, 15)
}

// Sanitización para teléfono (números, espacios, guiones, paréntesis, +)
export function sanitizePhone(input: string | undefined | null): string {
  if (!input) return ""

  return input.replace(/[^0-9\s\-$$$$+]/g, "").substring(0, 20)
}

// Sanitización para email
export function sanitizeEmail(input: string | undefined | null): string {
  if (!input) return ""

  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9@._-]/g, "")
    .substring(0, 254)
}

// Sanitización para parámetros de búsqueda
export function sanitizeSearchParam(input: string | undefined | null): string {
  if (!input) return ""

  return sanitizeText(input)
    .replace(/['"`;\\]/g, "") // Remover caracteres de inyección SQL
    .substring(0, 200)
}

// Sanitización para texto largo (detalles)
export function sanitizeLongText(input: string | undefined | null): string {
  if (!input) return ""

  return DOMPurify.sanitize(input.trim(), {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  })
    .replace(/[<>{}]/g, "")
    .substring(0, 5000) // Permitir texto más largo para detalles
}

// Sanitización para categorías/opciones predefinidas
export function sanitizeOption(input: string | undefined | null, allowedValues: string[]): string {
  if (!input) return ""

  const sanitized = sanitizeText(input)
  return allowedValues.includes(sanitized) ? sanitized : ""
}
