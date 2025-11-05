/**
 * Manejo centralizado de errores de la aplicación
 * 
 * Proporciona una clase AppError y función toHttp para mapear errores
 * a códigos HTTP de forma consistente.
 */

/**
 * Códigos de error de la aplicación
 */
export enum ErrorCode {
  // Errores de autenticación/autorización
  UNAUTHORIZED = "UNAUTHORIZED",
  FORBIDDEN = "FORBIDDEN",

  // Errores de validación
  VALIDATION_ERROR = "VALIDATION_ERROR",
  INVALID_INPUT = "INVALID_INPUT",
  MISSING_REQUIRED = "MISSING_REQUIRED",

  // Errores de recurso no encontrado
  NOT_FOUND = "NOT_FOUND",
  RESOURCE_NOT_FOUND = "RESOURCE_NOT_FOUND",

  // Errores de estado
  INVALID_STATE = "INVALID_STATE",
  STATE_TRANSITION_ERROR = "STATE_TRANSITION_ERROR",

  // Errores del servidor
  INTERNAL_ERROR = "INTERNAL_ERROR",
  DATABASE_ERROR = "DATABASE_ERROR",
  EXTERNAL_SERVICE_ERROR = "EXTERNAL_SERVICE_ERROR",
}

/**
 * Clase de error personalizada para la aplicación
 */
export class AppError extends Error {
  public readonly code: ErrorCode
  public readonly statusCode: number
  public readonly details?: Record<string, any>

  constructor(code: ErrorCode, message: string, details?: Record<string, any>) {
    super(message)
    this.name = "AppError"
    this.code = code
    this.statusCode = toHttpStatus(code)
    this.details = details

    // Mantener el stack trace correcto
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AppError)
    }
  }

  /**
   * Crea un error de validación
   */
  static validation(message: string, details?: Record<string, any>): AppError {
    return new AppError(ErrorCode.VALIDATION_ERROR, message, details)
  }

  /**
   * Crea un error de entrada inválida
   */
  static invalidInput(message: string, details?: Record<string, any>): AppError {
    return new AppError(ErrorCode.INVALID_INPUT, message, details)
  }

  /**
   * Crea un error de recurso no encontrado
   */
  static notFound(resource: string, id?: string): AppError {
    const message = id ? `${resource} con ID ${id} no encontrado` : `${resource} no encontrado`
    return new AppError(ErrorCode.NOT_FOUND, message, { resource, id })
  }

  /**
   * Crea un error de no autorizado
   */
  static unauthorized(message: string = "No autenticado"): AppError {
    return new AppError(ErrorCode.UNAUTHORIZED, message)
  }

  /**
   * Crea un error de prohibido
   */
  static forbidden(message: string = "No autorizado"): AppError {
    return new AppError(ErrorCode.FORBIDDEN, message)
  }

  /**
   * Crea un error de estado inválido
   */
  static invalidState(message: string, details?: Record<string, any>): AppError {
    return new AppError(ErrorCode.INVALID_STATE, message, details)
  }

  /**
   * Crea un error interno del servidor
   */
  static internal(message: string = "Error interno del servidor", details?: Record<string, any>): AppError {
    return new AppError(ErrorCode.INTERNAL_ERROR, message, details)
  }

  /**
   * Convierte el error a un objeto JSON serializable
   */
  toJSON(): { code: ErrorCode; message: string; statusCode: number; details?: Record<string, any> } {
    return {
      code: this.code,
      message: this.message,
      statusCode: this.statusCode,
      ...(this.details && { details: this.details }),
    }
  }
}

/**
 * Mapea un código de error a un código de estado HTTP
 */
export function toHttpStatus(code: ErrorCode): number {
  switch (code) {
    case ErrorCode.UNAUTHORIZED:
      return 401

    case ErrorCode.FORBIDDEN:
      return 403

    case ErrorCode.VALIDATION_ERROR:
    case ErrorCode.INVALID_INPUT:
    case ErrorCode.MISSING_REQUIRED:
    case ErrorCode.INVALID_STATE:
    case ErrorCode.STATE_TRANSITION_ERROR:
      return 400

    case ErrorCode.NOT_FOUND:
    case ErrorCode.RESOURCE_NOT_FOUND:
      return 404

    case ErrorCode.INTERNAL_ERROR:
    case ErrorCode.DATABASE_ERROR:
    case ErrorCode.EXTERNAL_SERVICE_ERROR:
    default:
      return 500
  }
}

/**
 * Convierte cualquier error a una respuesta HTTP apropiada
 * Útil para manejar errores en API routes
 */
export function toHttpResponse(error: unknown): { status: number; error: string; code?: ErrorCode; details?: Record<string, any> } {
  if (error instanceof AppError) {
    return {
      status: error.statusCode,
      error: error.message,
      code: error.code,
      ...(error.details && { details: error.details }),
    }
  }

  if (error instanceof Error) {
    // Intentar inferir el código HTTP del mensaje
    const message = error.message.toLowerCase()

    if (message.includes("no autenticado") || message.includes("unauthorized")) {
      return { status: 401, error: error.message }
    }

    if (message.includes("no autorizado") || message.includes("forbidden") || message.includes("staff")) {
      return { status: 403, error: error.message }
    }

    if (
      message.includes("no encontrado") ||
      message.includes("not found") ||
      message.includes("no existe")
    ) {
      return { status: 404, error: error.message }
    }

    if (
      message.includes("requerido") ||
      message.includes("required") ||
      message.includes("inválido") ||
      message.includes("invalid") ||
      message.includes("borrador") ||
      message.includes("pendiente") ||
      message.includes("solo se pueden")
    ) {
      return { status: 400, error: error.message }
    }
  }

  // Error desconocido → 500
  return {
    status: 500,
    error: error instanceof Error ? error.message : "Error interno del servidor",
  }
}

/**
 * Helper para lanzar errores de validación con formato consistente
 */
export function throwValidation(message: string, details?: Record<string, any>): never {
  throw AppError.validation(message, details)
}

/**
 * Helper para lanzar errores de recurso no encontrado
 */
export function throwNotFound(resource: string, id?: string): never {
  throw AppError.notFound(resource, id)
}

/**
 * Helper para lanzar errores de no autorizado
 */
export function throwUnauthorized(message?: string): never {
  throw AppError.unauthorized(message)
}

/**
 * Helper para lanzar errores de prohibido
 */
export function throwForbidden(message?: string): never {
  throw AppError.forbidden(message)
}


