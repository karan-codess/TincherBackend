import mongoose from "mongoose"

const connectDB=async()=>{
    await mongoose.connect("mongodb+srv://ksy70a_db_user:GzcbW80GKiEJEHC5@cluster0.3zq7a7m.mongodb.net/devTinder")
}


export default connectDB