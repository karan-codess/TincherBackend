import { User } from "../models/user.js"
import jwt from "jsonwebtoken"

const authentication=async(req,res,next)=>{
   try {
    const {token}=req.cookies
    if(!token){
        return res.status(401).send("No token here.Pls login")
    }
    const decoded=await jwt.verify(token,"DEV")
    const {_id}=decoded

    const user=await User.findById(_id)
    if(!user){
        throw new Error("You are not User")
    }
    req.user=user
    req.token=token
    next()
    // res.send({user,token})
   } catch (error) {
    res.status(400).send("Error : "+ error.message)
   }
}


export default authentication