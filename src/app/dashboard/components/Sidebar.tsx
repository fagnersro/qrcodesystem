'use client'
import { X } from "lucide-react"
import { useDashboard } from "../hooks/useDashboard"


const Links = [
  {name: "Inicio", key: "start"},
  {name: "QR Scanner", key: "qr-scanner"},
  {name: "Cadastro", key: "register"}, 
  {name: "Relatórios", key: "reports"},
  {name: "Agendamentos", key: "appointments"},
  {name: "Configuração", key: "settings"},
]

export default function Sidebar () {
  const { section, setSection, open, setOpen } = useDashboard()

  return (
    <>
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
        />
      )}
      
      <aside
        className={`
          fixed lg:static z-50 top-0 left-0 h-screen
          ${open ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
          w-64 bg-stone-900 text-white
          transition-transform duration-300 flex flex-col  
        `}
      >
        {/*Header*/}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <span className="font-bold">Orlisystem</span>
          
          <div className="w-12 flex items-center justify-between">
          <span className="bg-lime-400 border-1 border-white rounded-full animate-pulse w-3 h-3"></span>
          <button onClick={() => setOpen(false)} className="lg:hidden">
            <X size={20}/>
          </button>
          </div>
        </div>
        
        {/* Links */}
        <nav className="flex-1 p-2">
          {Links.map((link) => {
            return (
              <button
                key={link.key}
                onClick={() => {
                  setSection(link.key as any)
                  setOpen(false)
                }} // closed on mobile in navigation
                className={`block w-full text-left rounded-md px-3 py-2 mb-1 transition ${
                  section === link.key
                    ? "bg-blue-600 text-white"
                    : "text-gray-300 hover:bg-gray-800"
                }`}
              >
                {link.name}
              </button>
            )
          })}
        </nav>
      </aside>
    </>
  )
}