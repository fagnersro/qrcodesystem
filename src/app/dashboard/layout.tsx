import type { Metadata } from "next";
import React from "react";
import Sidebar from "./components/Sidebar";
import { DashboardProvider } from "./context/DashboardContext";
import Header from "./components/Header";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Área administrativa do aplicativo",
};

export default function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <DashboardProvider>
        <section className="flex min-h-screen bg-gray-50">
          <Sidebar />
          <div className="flex-1 flex flex-col">
            {/* Topbar */}
            <Header />
            <main className="p-4 flex-1">{children}</main>
          </div>
        </section>
    </DashboardProvider>
  );
}