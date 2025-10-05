'use client'

import { Menu } from "lucide-react"
import { useDashboard } from "../hooks/useDashboard"
import Image from "next/image"

export default function Header() {
  const { open, setOpen } = useDashboard()

  return (
    <header className="h-16 bg-white border-b border-gray-200 px-4 flex items-center justify-between">
      <button
        onClick={() => setOpen(true)}
        className={`lg:hidden p-3 ${open ? "z-10 pointer-events-none" : "z-30"} border border-stone-300 text-stone-500 rounded-md`}
        aria-expanded={open}
        aria-controls="dashboard-sidebar"
      >
        <Menu size={24} />
      </button>
      <div className="h-14 px-4 flex items-center">
        <span className="font-bold">API DATA</span>
      </div>
      <div className="flex items-center gap-3 ml-auto">
        <span className="hidden sm:inline text-sm font-medium text-gray-700">
          João Silva
        </span>
        <Image
          src="https://avatar.iran.liara.run/public"
          alt="Avatar"
          className="w-10 h-10 rounded-full border border-gray-300"
          width={100}
          height={100}
          quality={100}
        />
      </div>
    </header>
  )
}


