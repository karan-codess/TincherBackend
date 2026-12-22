import crypto from "crypto";

export const genOtp =  () => {
  return crypto.randomInt(1000, 10000).toString();
};

export const hashOtp = (otp) => {
  return crypto.createHash("sha256").update(otp).digest("hex");
};
