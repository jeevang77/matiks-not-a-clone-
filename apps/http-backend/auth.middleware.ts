import type { Request, Response, NextFunction } from "express";
import { verify, type JwtPayload } from "jsonwebtoken";
import { JWT_SECRET } from "./utils";


export const auth = async(req: Request, res:Response, next:NextFunction) => {

    try{
        const bearerToken = req.headers.authorization;

        if(!bearerToken){
            res.status(401).json({message: "invalid token"})
            return;
        }
    
        const extractedToken = bearerToken.split("Bearer ")[1]
    
        if(!extractedToken){
            res.status(401).json({message: "invalid token"})
            return;
        }
    
        const decoded = verify(extractedToken, JWT_SECRET) as JwtPayload;
    
        req.userId = decoded.userId;
        next()
    }catch(e){
        res.status(401).json({message: "invalid token" })
        return;
    }
};