import validator from "validator";

const validate = (req) => {
  const { fName, lName, email, password } = req.body;

  if (
    typeof fName !== "string" ||
    typeof lName !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    throw new Error("All fields are required");
  }

  if (
    !validator.isLength(fName.trim(), { min: 3, max: 20 }) ||
    !validator.isAlpha(fName)
  ) {
    throw new Error("FirstName should be alphabetical");
  }
  if (
    !validator.isLength(lName.trim(), { min: 3, max: 20 }) ||
    !validator.isAlpha(lName)
  ) {
    throw new Error("LastName should be alphabetical");
  }

  if (!validator.isEmail(email.trim())) {
    throw new Error("Email is not valid");
  }
  if (!validator.isStrongPassword(password)) {
    throw new Error("Password should be strong:min 8 characters...");
  }
};

export const validation = (req) => {
  const allowed = [
    "fName","lName","age","about","gender","skills","github","linkedin","portfolio","lookingFor","role","experience","location",
  ];
  const isAllowed = Object.keys(req.body).every((data) =>
    allowed.includes(data),
  );
  return isAllowed;
};

export default validate;
