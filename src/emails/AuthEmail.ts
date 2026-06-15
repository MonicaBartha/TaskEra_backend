import { transporter } from "../config/nodemailer"

interface IEmail {
  email: string
  name: string
  token: string
}

export class AuthEmail {
  // static nu are nevoie de instantiere
  static sendConfirmationEmail = async (user: IEmail) => {
    const info = await transporter.sendMail({
      from: 'TaskEra <admin@taskera.com>',
      to: user.email,
      subject: 'TaskEra - Confirm your account',
      text: 'TaskEra - Confirm your account',
      html: `<p>Hello ${user.name}, account created on TaskEra, confirm your account by clicking the link below:</p>
      <a href="${process.env.FRONTEND_URL}/auth/confirm-account">Confirm account</a>
      <p>Enter confirmation code: <b>${user.token}</b></p>
      <p>This code expires in 10 minutes</p>
      `
    })
    console.log('Message sent', info.messageId)
  }

  static sendPasswordResetToken = async (user: IEmail) => {
    const info = await transporter.sendMail({
      from: 'TaskEra <admin@taskera.com>',
      to: user.email,
      subject: 'TaskEra - Change your password',
      text: 'TaskEra - Change your password',
      html: `<p>Hello ${user.name}, you request to change your password. Click the link below to change the password:</p>
      <a href="${process.env.FRONTEND_URL}/auth/new-password">Change password</a>
      <p>Enter confirmation code: <b>${user.token} </b> </p>
      <p>This code expires in 10 minutes</p>
      `
    })
    console.log('Message sent', info.messageId)
  }
}