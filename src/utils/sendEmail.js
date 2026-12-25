import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});
export const sendEmail=async({to,subject,text,html})=>{
  try {
    if (!to || !subject || (!text && !html)) {
      throw new Error("Missing required email fields");
    }
    const info = await transporter.sendMail({
      from: `"Tincher" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
      html,
    });

    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error) {
    console.error("Email sending failed:", error.message);
    throw error;
  }
}
