import { Separator } from "@/components/ui/separator"

export function SeparatorDemo() {
  return (
    <div>
      <div className="space-y-1">
        <h4 className="text-sm leading-none font-medium text-green-500">operando</h4>
        <p className="text-muted-foreground text-sm">
          R. Visc. de Inhaúma, 1333 - Maurício de Nassau, Caruaru - PE, 55014-410.
        </p>
      </div>
      <Separator className="my-4" />
      <div className="flex h-5 items-center space-x-4 text-sm">
      </div>
    </div>
  )
}
