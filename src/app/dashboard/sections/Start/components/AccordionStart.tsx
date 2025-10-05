"use client"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { SeparatorDemo } from "./SeparatorDemo"

import { columns, Payment } from "./payments/columns"
import { DataTable } from "./payments/data-table"

function getData(): Payment[] {
  return [
  {
    id: "728ed52f",
    amount: 100,
    status: "processing",
    email: "m@exampler.com"
  },
  {
    id: "728ed2j8",
    amount: 155,
    status: "pending",
    email: "m@fagner.com"
  },
  {
    id: "728ekju2",
    amount: 120,
    status: "failed",
    email: "m@juliana.com"
  }
  ]
}

export default function AccordionStart() {
  
  const data = getData()

  return (

  <Accordion
      type="single"
      collapsible
      className="w-full"
      defaultValue=""
    >
      <AccordionItem value="item-1">
        <AccordionTrigger className="px-2">Quitandaria Caruaru</AccordionTrigger>
        <AccordionContent className="flex flex-col gap-7 text-balance px-3">
          <div className="h-24 p-1.5">
            <div className="flex justify-between">
               <SeparatorDemo />
            </div>
            <span className="font-bold">Registro de Manutênção</span>
          </div>
          <div className="h-44">
            <DataTable columns={columns} data={data} />
          </div>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="item-2">
        <AccordionTrigger className="px-2">Quitandaria Espinheiro</AccordionTrigger>
        <AccordionContent className="flex flex-col gap-4 text-balance px-3">
          <p>
            We offer worldwide shipping through trusted courier partners.
            Standard delivery takes 3-5 business days, while express shipping
            ensures delivery within 1-2 business days.
          </p>
          <p>
            All orders are carefully packaged and fully insured. Track your
            shipment in real-time through our dedicated tracking portal.
          </p>
        </AccordionContent>
      </AccordionItem>
      
      <AccordionItem value="item-3">
        <AccordionTrigger className="px-2">Quitandaria Aflitos</AccordionTrigger>
        <AccordionContent className="flex flex-col gap-4 text-balance px-3">
          <p>
            We stand behind our products with a comprehensive 30-day return
            policy. If you&apos;re not completely satisfied, simply return the
            item in its original condition.
          </p>
          <p>
            Our hassle-free return process includes free return shipping and
            full refunds processed within 48 hours of receiving the returned
            item.
          </p>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="item-4">
        <AccordionTrigger className="px-2">Quitandaria Hipódromo</AccordionTrigger>
        <AccordionContent className="flex flex-col gap-4 text-balance px-3">
          <p>
            We stand behind our products with a comprehensive 30-day return
            policy. If you&apos;re not completely satisfied, simply return the
            item in its original condition.
          </p>
          <p>
            Our hassle-free return process includes free return shipping and
            full refunds processed within 48 hours of receiving the returned
            item.
          </p>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="item-5">
        <AccordionTrigger className="px-2">Quitandaria Bairro Novo</AccordionTrigger>
        <AccordionContent className="flex flex-col gap-4 text-balance px-3">
          <p>
            We stand behind our products with a comprehensive 30-day return
            policy. If you&apos;re not completely satisfied, simply return the
            item in its original condition.
          </p>
          <p>
            Our hassle-free return process includes free return shipping and
            full refunds processed within 48 hours of receiving the returned
            item.
          </p>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="item-6">
        <AccordionTrigger className="px-2">Quitandaria Casa Caiada</AccordionTrigger>
        <AccordionContent className="flex flex-col gap-4 text-balance px-3">
          <p>
            We stand behind our products with a comprehensive 30-day return
            policy. If you&apos;re not completely satisfied, simply return the
            item in its original condition.
          </p>
          <p>
            Our hassle-free return process includes free return shipping and
            full refunds processed within 48 hours of receiving the returned
            item.
          </p>
        </AccordionContent>
      </AccordionItem>
      
      <AccordionItem value="item-7">
        <AccordionTrigger className="px-2">Quitandaria Rio Doce</AccordionTrigger>
        <AccordionContent className="flex flex-col gap-4 text-balance px-3">
          <p>
            We stand behind our products with a comprehensive 30-day return
            policy. If you&apos;re not completely satisfied, simply return the
            item in its original condition.
          </p>
          <p>
            Our hassle-free return process includes free return shipping and
            full refunds processed within 48 hours of receiving the returned
            item.
          </p>
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="item-8">
        <AccordionTrigger className="px-2">Quitandaria Janga</AccordionTrigger>
        <AccordionContent className="flex flex-col gap-4 text-balance px-3">
          <p>
            We stand behind our products with a comprehensive 30-day return
            policy. If you&apos;re not completely satisfied, simply return the
            item in its original condition.
          </p>
          <p>
            Our hassle-free return process includes free return shipping and
            full refunds processed within 48 hours of receiving the returned
            item.
          </p>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}