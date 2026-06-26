import z from "zod";

export const CreateOrderSchema = z.object({
    marketId: z.string(),
    side: z.enum(["yes", "no"]),
    type: z.enum(["buy", "sell"]),
    price: z.int(),
    qty: z.int()
})

export type Orderbook = {[key: string]: {
    availalbeQty: number,
    orders: {userId: string, qty: number, filledQty: number, originalOrderId: string, reverseOrder: boolean}[]
}}