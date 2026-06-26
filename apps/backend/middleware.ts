import { NextFunction, Request, Response } from "express";
import { createClient } from "@supabase/supabase-js"
import ws from "ws"
import { prisma } from "db";

const supabase = createClient(
  "https://pdanhrumszqnjejbmrui.supabase.co",
  process.env.SUPABASE_ANON_KEY!,
  { realtime: { transport: ws } }
);

export async function middleware(req: Request, res: Response, next: NextFunction){
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;
    try {
        const { data: { user }, error } = await supabase.auth.getUser(token);

        const address: string = user?.user_metadata.custom_claims.address;
        const userDb = await prisma.user.upsert({
            where: {
                address
            },
            update: {
                address
            },
            create: {
                address,
                usdBalance: 0
            }
        })
        if(address){
            req.userId: userDb.id;
            next();
        }
        else if(error || !user) {
            return res.status(403).json({ message: "invalid creds" });
        }

        console.log(user);
    } catch (error) {
        return res.status(403).json({
            message: "invalid creds"
        })
    }
}