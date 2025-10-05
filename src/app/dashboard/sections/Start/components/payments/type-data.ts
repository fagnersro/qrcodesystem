type Payment = {
  id: string
  amount: number
  status: "pending" | "processing" | "success" | "failed"
  email: string
}

export const payments: Payment[] = [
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
