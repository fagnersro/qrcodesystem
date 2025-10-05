"use client"

import { useDashboard } from "./hooks/useDashboard"
import Appointments from "./sections/Appointments"
import QRScanner from "./sections/QRScanner"
import Register from "./sections/Register"
import Reports from "./sections/Reports"
import Settings from "./sections/Settings"
import Start from "./sections/Start/Start"

export default function Dashboard () {
  const { section } = useDashboard()

  return (
    <>
      {section === "start" && <Start />}
      {section === "qr-scanner" && <QRScanner />}
      {section === "register" && <Register />}
      {section === "appointments" && <Appointments />}
      {section === "reports" && <Reports />}
      {section === "settings" && <Settings />}
    </>
  )
}