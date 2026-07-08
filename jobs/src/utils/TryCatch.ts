import {Request,Response,NextFunction,RequestHandler} from "express"
import ErrorHandler from "./errorHandler.js"
export const TryCatch=
    (
    controller:(
        req:Request,
        res:Response,
        next:NextFunction
    )=> Promise<any>
):RequestHandler=>
    async(req,res,next)=>{
        try{
            await controller(req,res,next);
        }
        catch(error:any){
            if(error instanceof ErrorHandler){
                return res.status(error.statusCode).json({
                    message:error.message,
                })
            }
             console.log(error)
            res.status(500).json({
                message:error.message,
            })
        }
    }
//controller : (req: Request, res: Response, next: NextFunction) => Promise<any>
// \______/   \_____________________________________________________________/
// Variable                     The TypeScript Type Blueprint
//   Name

//"The variable controller must be a function that accepts
//  three arguments (a Request, a Response, and a NextFunction) and must return a Promise."