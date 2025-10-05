"use client"

import {
  createContext, useState, ReactNode,
  Dispatch,
  SetStateAction
} from "react"
import { useSearchParams, useRouter } from "next/navigation"

type Section = "start" | "qr-scanner" | "register" | "reports" | "appointments" | "settings"

type DashboardContextType = {
  section: Section
  setSection: (section: Section) => void
  open: boolean
  setOpen: Dispatch<SetStateAction<boolean>>
}

export const DashboardContext = createContext<DashboardContextType | undefined>(undefined)

export function DashboardProvider({ children } : { children: ReactNode }){
  const router = useRouter()
  const searchParams = useSearchParams()
  const [open, setOpen] = useState<boolean>(false)

  const section = (searchParams.get("tab") as Section) || "start"

  function setSection(section: Section) {
    const params = new URLSearchParams(searchParams.toString())
    params.set("tab", section)
    router.replace(`?${params.toString()}`) // substitue sem recarregar
  }

  return (
    <DashboardContext.Provider value={{ 
      section, 
      setSection,
      open,
      setOpen
    }}>
      {children}
    </DashboardContext.Provider>
  )
}