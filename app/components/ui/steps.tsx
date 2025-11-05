"use client"

import React from "react"
import { cn } from "@/lib/utils"

interface StepProps {
  title: string
  description?: string
}

interface StepsProps {
  currentStep: number
  children: React.ReactElement<StepProps>[]
  className?: string
}

export function Steps({ currentStep, children, className }: StepsProps) {
  return (
    <div className={cn("flex items-center justify-between w-full", className)}>
      {React.Children.map(children, (child, index) => {
        const stepNumber = index
        const isActive = stepNumber === currentStep
        const isCompleted = stepNumber < currentStep

        return (
          <div className="flex flex-col items-center flex-1">
            <div className="flex items-center w-full">
              <div
                className={cn(
                  "flex items-center justify-center w-8 h-8 rounded-full border-2 text-sm font-medium",
                  isActive && "border-[#00613c] bg-[#00613c] text-white",
                  isCompleted && "border-[#00613c] bg-[#00613c] text-white",
                  !isActive && !isCompleted && "border-gray-300 bg-white text-gray-500",
                )}
              >
                {String(stepNumber + 1)}
              </div>
              {index < children.length - 1 && (
                <div className={cn("flex-1 h-0.5 mx-2", isCompleted ? "bg-[#00613c]" : "bg-gray-300")} />
              )}
            </div>
            <div className="mt-2 text-center">
              <div
                className={cn(
                  "text-sm font-medium",
                  isActive && "text-[#00613c]",
                  isCompleted && "text-[#00613c]",
                  !isActive && !isCompleted && "text-gray-500",
                )}
              >
                {child.props.title}
              </div>
              {child.props.description && <div className="text-xs text-gray-500 mt-1">{child.props.description}</div>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function Step({ title, description }: StepProps) {
  return null // Este componente es solo para tipado
}
