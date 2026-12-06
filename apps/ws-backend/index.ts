import { WebSocketServer, WebSocket } from "ws";
import { verify, type JwtPayload} from "jsonwebtoken";
import { prisma } from "@repo/db/client";
import type { Extends } from "../../packages/db/generated/prisma/internal/prismaNamespace";

const wss = new WebSocketServer({port : 8080});
const JWT_SECRET = process.env.JWT_SECRET!;

export type User ={
    id: string;
    name: string;
    ws : WebSocket;
};

export type Game ={

    id: string
    status : "SEARCHING_FOR_PLAYER" | "OVER" | "RUNNING"
};

const onlineUsers: Map<string, User> = new Map();
const games: Map<string, Game> = new Map()

type Extendedws = WebSocket & { userId: string}

wss.on('connection', async(ws: Extendedws, req) => {

    // http://url.com?token=
    const token = req.url?.split("?token=")[1];
    if (!token){
        ws.close()
        return;
    }

    let decoded ;
    
    try{
        decoded = verify(token, JWT_SECRET) as JwtPayload;
    }catch(e){
        ws.close()
        return;
    }

    const user = await prisma.user.findUnique({
        where : { id : decoded.userId},
    })

    if (!user){
        ws.close()
        return;
    }

    onlineUsers.set(decoded.userId, {
        name : user.username,
        ws,
        id : user.id,
    })

    ws.userId = decoded.userId;

    wss.clients.forEach((ws) => {
        ws.send(
            JSON.stringify({
            type: "ONLINE_USERS",
            payload :{
                users : Array.from(onlineUsers)
            }
        }))

    })



    ws.on('message', (event) => {
        const parsedData = JSON.parse(event.toString());

        if (parsedData.type == "PLAY_GAME"){
            const {} = parsedData.payload;

            let runningGame: Game | null = null;

            for (const[gameId,  game] of games.entries()){
                if (game.status === "SEARCHING_FOR_PLAYER" ){
                    runningGame = game;
                    break;
                }

            }

            if(!runningGame){
                games.set({
                    members: [
                        {
                        id : user.id,
                        name : user.username
                       },
                    ],
                    adminId : user.id,
                    status : 'SEARCHING_FOR_PLAYER',
                    questions: [],
                    answers: [],
                })
    
                wss.clients.forEach((wsAll) => {
                    if(wsAll == ws) return;

                    wsAll.send(
                        JSON.stringify({
                        type: "GAME_REQUEST",
                        })
                    )
                })
                return;
                
            }
        } 
    })

})