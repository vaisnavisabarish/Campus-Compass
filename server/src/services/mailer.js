import nodemailer from 'nodemailer'
import { config } from '../config.js'

let transport
/** Sends the login code. With no SMTP_URL (local dev only) the code is printed in the server console. */
export async function sendOtp(email, otp) {
  if (!config.smtpUrl) {
    if (config.production) throw new Error('SMTP_URL is not configured')
    console.log(`[dev mail] login code for ${email}: ${otp}`)
    return
  }
  transport ??= nodemailer.createTransport(config.smtpUrl)
  await transport.sendMail({
    from: config.mailFrom, to: email, subject: `Your Plate Quest code: ${otp}`,
    text: `Your Plate Quest login code is ${otp}. It expires in ${config.otp.minutes} minutes. If you did not ask for it, ignore this email.`,
  })
}
