"use client"

import React from "react"
import { cn } from "@/lib/utils"
import { CheckIcon } from "lucide-react"

export interface StepProps {
  title: string
  description?: string
}

interface StepperProps {
  currentStep: number
  steps: StepProps[]
  className?: string
  orientation?: "horizontal" | "vertical"
}

export function Stepper({ currentStep, steps, className, orientation = "horizontal" }: StepperProps) {
  const totalSteps = steps.length

  if (orientation === "vertical") {
    return (
      <div
        className={cn("flex flex-col space-y-4", className)}
        role="progressbar"
        aria-valuenow={currentStep + 1}
        aria-valuemin={1}
        aria-valuemax={totalSteps}
        aria-label={`Paso ${currentStep + 1} de ${totalSteps}`}
      >
        {steps.map((step, index) => {
          const stepNumber = index + 1
          const isActive = index === currentStep
          const isCompleted = index < currentStep
          const isPending = index > currentStep

          return (
            <div key={index} className="flex items-start space-x-4">
              {/* Step Circle */}
              <div className="flex flex-col items-center flex-shrink-0">
                <div
                  className={cn(
                    "flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 text-sm font-medium transition-all",
                    isActive && "border-[#00613c] bg-[#00613c] text-white ring-2 ring-[#00613c] ring-offset-2",
                    isCompleted && "border-[#00613c] bg-[#00613c] text-white",
                    isPending && "border-gray-300 bg-white text-gray-500",
                  )}
                  aria-current={isActive ? "step" : undefined}
                  aria-label={`Paso ${stepNumber}: ${step.title}${isCompleted ? " completado" : isActive ? " actual" : ""}`}
                >
                  {isCompleted ? (
                    <CheckIcon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                  ) : (
                    <span>{stepNumber}</span>
                  )}
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={cn(
                      "w-0.5 h-full min-h-8 mt-2",
                      isCompleted ? "bg-[#00613c]" : "bg-gray-300",
                    )}
                    aria-hidden="true"
                  />
                )}
              </div>

              {/* Step Content */}
              <div className="flex-1 pb-8">
                <div
                  className={cn(
                    "text-base sm:text-lg font-medium",
                    isActive && "text-[#00613c]",
                    isCompleted && "text-[#00613c]",
                    isPending && "text-gray-500",
                  )}
                >
                  {step.title}
                </div>
                {step.description && (
                  <div className="text-sm sm:text-base text-gray-600 mt-1">{step.description}</div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  // Horizontal orientation (default)
  return (
    <nav
      className={cn("w-full", className)}
      aria-label="Pasos del proceso"
      role="progressbar"
      aria-valuenow={currentStep + 1}
      aria-valuemin={1}
      aria-valuemax={totalSteps}
    >
      <ol className="flex items-center justify-between w-full space-x-2 sm:space-x-4">
        {steps.map((step, index) => {
          const stepNumber = index + 1
          const isActive = index === currentStep
          const isCompleted = index < currentStep
          const isPending = index > currentStep

          return (
            <li key={index} className="flex flex-col items-center flex-1 relative">
              {/* Step Indicator */}
              <div className="flex items-center w-full">
                {/* Step Circle */}
                <div
                  className={cn(
                    "flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 text-xs sm:text-sm font-medium transition-all relative z-10",
                    "focus-within:outline-none focus-within:ring-2 focus-within:ring-[#00613c] focus-within:ring-offset-2",
                    isActive && "border-[#00613c] bg-[#00613c] text-white ring-2 ring-[#00613c] ring-offset-2",
                    isCompleted && "border-[#00613c] bg-[#00613c] text-white",
                    isPending && "border-gray-300 bg-white text-gray-500",
                  )}
                  aria-current={isActive ? "step" : undefined}
                  aria-label={`Paso ${stepNumber}: ${step.title}${isCompleted ? " completado" : isActive ? " actual" : ""}`}
                  tabIndex={isActive ? 0 : -1}
                >
                  {isCompleted ? (
                    <CheckIcon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                  ) : (
                    <span>{stepNumber}</span>
                  )}
                </div>

                {/* Connector Line */}
                {index < steps.length - 1 && (
                  <div
                    className={cn(
                      "flex-1 h-0.5 sm:h-1 mx-1 sm:mx-2 transition-colors",
                      isCompleted ? "bg-[#00613c]" : "bg-gray-300",
                    )}
                    aria-hidden="true"
                  />
                )}
              </div>

              {/* Step Label */}
              <div className="mt-2 sm:mt-3 text-center min-w-0">
                <div
                  className={cn(
                    "text-xs sm:text-sm font-medium break-words",
                    isActive && "text-[#00613c]",
                    isCompleted && "text-[#00613c]",
                    isPending && "text-gray-500",
                  )}
                >
                  {step.title}
                </div>
                {step.description && (
                  <div className="hidden sm:block text-xs text-gray-500 mt-1">{step.description}</div>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}


