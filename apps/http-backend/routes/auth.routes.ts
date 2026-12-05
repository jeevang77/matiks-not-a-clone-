import {Router} from "express";
import {prisma} from "@repo/db/client"
import {loginSchema, registerSchema, zodErrorMessage} from "@repo/common/common"
import {compare, hash} from "bcryptjs";
import { sign } from "jsonwebtoken";
import { JWT_SECRET } from "../utils";
import { auth } from "../auth.middleware";

export const authRouter = Router();


authRouter.post("/register", async(req, res) => {
    //email, password
    const { success, data, error } = registerSchema.safeParse(req.body)

    if(!success){
        res.status(403).json({message : zodErrorMessage({ error })})
        return
    }
    const {email, password} = data;


    const existinguser = await prisma.user.findUnique({
        where : {email}
    });
    if(!existinguser) {
        res.status(400).json({message: "user already exists"})
        return;
    }


    const username = email.split('@')[0]!;
    const hashedpassword = await hash(password, 4) 

    await prisma.user.create({
        data:{
            email,
            password : hashedpassword,
            username,
        }
    });
    return res.status(201).json({ message :"registration successfull"});
});




authRouter.post("/login", async (req, res) => {
    
    //email, password
    const { success, data, error } = loginSchema.safeParse(req.body)

    if(!success){
        res.status(403).json({message : zodErrorMessage({ error })})
        return
    }
    const {email, password} = data;


    const existinguser = await prisma.user.findUnique({
        where : {email}
    });
    if(!existinguser) {
        res.status(400).json({message: "user not found!"})
        return;
    }

    const isPasswordValid = await compare(password,existinguser.password)

    if(!isPasswordValid){
        return res.status(403).json({message: "invalid password"})
        return;
    }

    const token = sign({userId : existinguser.id }, JWT_SECRET)



    return res.status(201).json({ message :"Login successfull", data: { token }});
});



authRouter.post("/me", auth, async(req, res) =>{
    try{

        const userId = req.userId;

        const user = await prisma.user.findFirst({
            where : { id : userId},
            omit : {
                password : true
            },
            include : {
                rating : true,
                gameMember :{
                    include :{
                        game : true
                    }
                }
            }
        });
    
        return res.json ({message: "user found", data: { user }})

    }catch(e){
        res.status(500).json({message: "something went wrong"})
        return;


    }

});