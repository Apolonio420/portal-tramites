"use client"

import React from "react"
import { useFormContext } from "react-hook-form"
import { FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export interface FormInputProps {
  name: string
  label: string
  placeholder?: string
  type?: "text" | "email" | "tel" | "password" | "number" | "date" | "url"
  required?: boolean
  className?: string
  disabled?: boolean
  description?: string
  autoComplete?: string
  min?: number | string
  max?: number | string
  step?: number | string
}

export function FormInput({
  name,
  label,
  placeholder,
  type = "text",
  required = false,
  className,
  disabled = false,
  description,
  autoComplete,
  min,
  max,
  step,
}: FormInputProps) {
  const { control } = useFormContext()

  return (
    <FormField
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const hasError = !!fieldState.error

        return (
          <FormItem className={className}>
            <FormLabel className={cn("text-sm sm:text-base", required && "after:content-['*'] after:ml-1 after:text-destructive")}>
              {label}
            </FormLabel>
            {description && <FormDescription className="text-xs sm:text-sm">{description}</FormDescription>}
            <FormControl>
              <Input
                {...field}
                type={type}
                placeholder={placeholder}
                disabled={disabled}
                autoComplete={autoComplete}
                min={min}
                max={max}
                step={step}
                aria-required={required}
                aria-invalid={hasError}
                aria-describedby={hasError ? `${name}-error` : description ? `${name}-description` : undefined}
                className={cn(
                  "focus-visible:ring-2 focus-visible:ring-[#00613c] focus-visible:ring-offset-2",
                  hasError && "border-destructive focus-visible:ring-destructive",
                )}
              />
            </FormControl>
            <FormMessage id={`${name}-error`} />
          </FormItem>
        )
      }}
    />
  )
}

export interface FormMaskedInputProps {
  name: string
  label: string
  mask: string
  placeholder?: string
  required?: boolean
  className?: string
  disabled?: boolean
  description?: string
  autoComplete?: string
  formatChars?: Record<string, string>
}

export function FormMaskedInput({
  name,
  label,
  mask,
  placeholder,
  required = false,
  className,
  disabled = false,
  description,
  autoComplete,
  formatChars,
}: FormMaskedInputProps) {
  const { control } = useFormContext()

  return (
    <FormField
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const hasError = !!fieldState.error

        // Simple mask implementation (could be enhanced with react-input-mask library)
        const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
          let value = e.target.value.replace(/\D/g, "") // Remove non-digits for numeric masks
          
          // Apply mask pattern
          if (mask) {
            let maskedValue = ""
            let valueIndex = 0
            
            for (let i = 0; i < mask.length && valueIndex < value.length; i++) {
              if (mask[i] === "9" || mask[i] === "a" || mask[i] === "*") {
                maskedValue += value[valueIndex]
                valueIndex++
              } else {
                maskedValue += mask[i]
              }
            }
            
            value = maskedValue
          }
          
          field.onChange(value)
        }

        return (
          <FormItem className={className}>
            <FormLabel className={cn("text-sm sm:text-base", required && "after:content-['*'] after:ml-1 after:text-destructive")}>
              {label}
            </FormLabel>
            {description && <FormDescription className="text-xs sm:text-sm">{description}</FormDescription>}
            <FormControl>
              <Input
                {...field}
                value={field.value || ""}
                onChange={handleChange}
                placeholder={placeholder || mask}
                disabled={disabled}
                autoComplete={autoComplete}
                aria-required={required}
                aria-invalid={hasError}
                aria-describedby={hasError ? `${name}-error` : description ? `${name}-description` : undefined}
                className={cn(
                  "focus-visible:ring-2 focus-visible:ring-[#00613c] focus-visible:ring-offset-2",
                  hasError && "border-destructive focus-visible:ring-destructive",
                )}
              />
            </FormControl>
            <FormMessage id={`${name}-error`} />
          </FormItem>
        )
      }}
    />
  )
}


