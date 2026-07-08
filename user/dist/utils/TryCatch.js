import ErrorHandler from "./errorHandler.js";
export const TryCatch = (controller) => async (req, res, next) => {
    try {
        await controller(req, res, next);
    }
    catch (error) {
        if (error instanceof ErrorHandler) {
            return res.status(error.statusCode).json({
                message: error.message,
            });
        }
        console.log(error);
        res.status(500).json({
            message: error.message,
        });
    }
};
//controller : (req: Request, res: Response, next: NextFunction) => Promise<any>
// \______/   \_____________________________________________________________/
// Variable                     The TypeScript Type Blueprint
//   Name
//"The variable controller must be a function that accepts
//  three arguments (a Request, a Response, and a NextFunction) and must return a Promise."
