import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { format } from "date-fns"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | null | undefined) {
  if (!date) return "N/A"
  return format(new Date(date), "MMM d, yyyy")
}

export function formatCurrency(amount: number | null | undefined) {
  if (amount == null) return "N/A"
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount)
}

export function getStatusColor(status: string) {
  switch (status) {
    case "pending": return "bg-yellow-100 text-yellow-800 border-yellow-200"
    case "in_progress": return "bg-blue-100 text-blue-800 border-blue-200"
    case "review": return "bg-purple-100 text-purple-800 border-purple-200"
    case "completed": return "bg-green-100 text-green-800 border-green-200"
    case "cancelled": return "bg-gray-100 text-gray-800 border-gray-200"
    default: return "bg-gray-100 text-gray-800 border-gray-200"
  }
}

export function formatStatus(status: string) {
  return status.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")
}
