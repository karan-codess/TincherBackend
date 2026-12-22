import validator from "validator";

const validate=(req)=>{
    const{fName,lName,email,password}=req.body
    if(!fName || !lName){
        throw new Error("Name is not valid")
    }else if(fName.length<3 || lName.length<3){
        throw new Error("Name should be 3-20 character")
    }else if(!validator.isEmail(email)){
        throw new Error("Email is not valid")
    }else if(!validator.isStrongPassword(password)){
        throw new Error("Password should be strong")
    }
}


export const validation=(req)=>{
    const allowed=["fName","lName","age","about","photoUrl","gender","skills","github","linkedin","portfolio","lookingFor","role","experience","location"]
    const isAllowed=Object.keys(req.body).every((data)=>allowed.includes(data))
    return isAllowed
}

export default validate