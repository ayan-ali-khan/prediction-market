import express from "express"
import cors from "cors"
import {uuid} from "uuidv4"
import { middleware } from "./middleware";
import { prisma } from "db";
import { CreateOrderSchema, Orderbook } from "./types";

const app = express()

app.use(express.json());

app.use(cors());

app.post('/buy', middleware, async (req, res) => {
    const {success, data} = CreateOrderSchema.safeParse(req.body);
    
    if(!success){
        return res.status(411).json({
            "message": "incorrect inputs"
        });
    }

    const userId:string = req.userId;
    const originalOrderId = uuid()

    await prisma.$transaction(async tx => {
        const response = await tx.$queryRaw<{yesOrderbook: string, noOrderbook: string, id: string, totalQty: number}[]>`SELECT * FROM "Market" WHERE id=${data.marketId} FOR UPDATE;`;
        const userResponse = await tx.$queryRaw<{id: string, address: string, usdBalance: number}[]>`SELECT * FROM "User" WHERE id=${userId} FOR UPDATE;`;
        console.log(response);

        const user = userResponse[0];
        if(!user) return;
        
        const market = response[0];
        if(!market) return;

        const yesOrderbook: Orderbook = JSON.parse(market.yesOrderbook)
        const noOrderbook: Orderbook = JSON.parse(market.noOrderbook)

        if(data.side == "yes" && data.type == "buy"){
            const usd = data.qty * data.price;
            if(user.usdBalance < usd){
                res.status(403).json({
                    message: "insuffiecient balance"
                })
                return;
            }

            let leftQty = data.qty;

            const prices = Object.keys(yesOrderbook).sort((a: string, b: string) => Number(a) - Number(b));
            
            await Promise.all(prices.map(async price => {
                if(Number(price) > data.price) return;

                const { availalbeQty, orders } = yesOrderbook[price];
                
                await Promise.all(orders.map(async order => {
                    const matchedQty = order.qty >= leftQty ? leftQty: order.qty
                    await prisma.position.update({
                        where: {
                            userId_marketId_type: {
                                userId: order.userId,
                                marketId: data.marketId,
                                type: "Yes"
                            },
                        },
                        data: {
                            qty: {
                                decrement: matchedQty
                            }
                        }
                    })
                    await prisma.user.update({
                        where: {
                            id: order.userId,
                        },
                        data: {
                            usdBalance: {
                                increment: Number(price) * matchedQty
                            }
                        }
                    })
                    await prisma.position.update({
                        where: {
                            userId_marketId_type: {
                                userId,
                                marketId: data.marketId,
                                type: "Yes"
                            },
                        },
                        data: {
                            qty: {
                                increment: matchedQty
                            }
                        }
                    })
                    await prisma.user.update({
                        where: {
                            id: userId,
                        },
                        data: {
                            usdBalance: {
                                decrement: Number(price) * matchedQty
                            }
                        }
                    })
                    leftQty -= matchedQty;
                    order.filledQty += matchedQty;
                    yesOrderbook[price].availalbeQty -= matchedQty;
                }))
            }))

            if(!yesOrderbook[data.price]){
                yesOrderbook[data.price] = {availalbeQty: 0, orders: []}
            }

            yesOrderbook[data.price]!.availalbeQty += leftQty;
            yesOrderbook[data.price]!.orders.push({qty: leftQty, userId, filledQty: 0, originalOrderId: originalOrderId})
        }

        if(data.side == "yes" && data.type == "sell"){
            const buyPrice = 100 - data.price;
            const buyQty = data.qty

            const userPosition = await prisma.position.findFirst({
                where: {
                    userId: userId,
                    marketId: data.marketId,
                    type: "Yes"
                }
            });

            if(!userPosition) return

            if(userPosition.qty < data.qty) return

            let leftQty =   
        }

        await tx.market.update({
            data: {
                yesOrderbook: JSON.stringify(yesOrderbook),
                noOrderbook: JSON.stringify(noOrderbook)
            },
            where: {
                id: data.marketId
            }
        })
    })

    return res.json("hi");
})


app.get('/market', middleware, async (req, res) => {
    const marketId = req.query.marketId as string;
    const market = await prisma.market.update({
        data: {
            title: "New title"
        },
        where: {
            id: marketId
        }
    })

    res.json({market})
})

app.post('/sell', middleware, (req, res) => {

})

app.post('/split', middleware, (req, res) => {

})
app.post('/merge', middleware, (req, res) => {

})
app.post('/history', middleware, (req, res) => {

})
app.get('/balance', middleware, (req, res) => {

})
app.get('/positions', middleware, (req, res) => {

})

app.listen(3001);