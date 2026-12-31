import { User } from "../models/user.js"
import jwt from "jsonwebtoken"

const authentication=async(req,res,next)=>{
   try {
    const {token}=req.cookies
    if(!token){
        return res.status(401).json({message:"Please login first"})
    }
    const decoded=await jwt.verify(token,process.env.JWT_SECRET)
    const {_id}=decoded

    const user=await User.findById(_id)
    if(!user){
        return res.status(401).json({message:"User not found. Please login again"})
    }
    req.user=user
    next()
   } catch (error) {
    res.status(400).json({message: error.message})
   }
}


export default authentication