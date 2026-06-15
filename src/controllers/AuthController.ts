import { Request, Response } from 'express'

import User from '../models/Users'
import { checkPassword, hashPassword } from '../utils/auth'
import Token from '../models/Token'
import { generateToken } from '../utils/token'
import { AuthEmail } from '../emails/AuthEmail'
import { generateJWT } from '../utils/jwt'

export class AuthController {

  static createAccount = async (req: Request, res: Response) => {
    try {
      const { password, email } = req.body

      // Prevent duplicates
      const userExists = await User.findOne({ email })
      if (userExists) {
        const error = new Error('User already exists.')
        return res.status(409).json({ error: error.message })
      }
      // Create user
      const user = new User(req.body)

      // Hash password
      user.password = await hashPassword(password)

      // Generate token
      const newToken = new Token()
      newToken.token = generateToken()
      newToken.user = user.id

      // Send email
      AuthEmail.sendConfirmationEmail({
        email: user.email,
        name: user.name,
        token: newToken.token
      })

      // salveaza in baza de date in acelasi timp
      await Promise.allSettled([user.save(), newToken.save()])

      res.send('Account successfully created. Check your e-mail to confirm.')

    } catch (error) {
      res.status(500).json({ error: 'Error to create account!' })
    }
  }

  static confirmAccount = async (req: Request, res: Response) => {
    try {
      const { token } = req.body

      const tokenExists = await Token.findOne({ token })
      if (!tokenExists) {
        const error = new Error('Error Invalid Token!')
        return res.status(404).json({ error: error.message })
      }
      const user = await User.findById(tokenExists.user)
      user.confirmed = true

      await Promise.allSettled([user.save(), tokenExists.deleteOne()])

      res.send('Account correctly confirmed!')

    } catch (error) {
      res.status(500).json({ error: 'Error to confirm account!' })
    }
  }

  static loginAccount = async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body
      const user = await User.findOne({ email })

      if (!user) {
        const error = new Error('User not founded!')
        return res.status(404).json({ error: error.message })
      }

      if (!user.confirmed) {
        const newToken = new Token()
        newToken.user = user.id
        newToken.token = generateToken()

        await newToken.save()

        // Send email
        AuthEmail.sendConfirmationEmail({
          email: user.email,
          name: user.name,
          token: newToken.token
        })

        const error = new Error('Account not confirmed! A confirmation e-mail was sent.')
        return res.status(401).json({ error: error.message })
      }

      // compara parola introdusa de utilizator cu parola din baza de date
      const isPasswordCorrect = await checkPassword(password, user.password)
      if (!isPasswordCorrect) {
        const error = new Error('Wrong password!')
        return res.status(401).json({ error: error.message })
      }

      const token = generateJWT({ id: user.id })
      res.send(token)

    } catch (error) {
      res.status(500).json({ error: 'Error login account!' })
    }
  }

  static requestConfirmationCode = async (req: Request, res: Response) => {
    try {
      const { email } = req.body

      // User exists
      const user = await User.findOne({ email })
      if (!user) {
        const error = new Error('User is not registered.')
        return res.status(404).json({ error: error.message })
      }
      if (user.confirmed) {
        const error = new Error('User is already confirmed.')
        return res.status(403).json({ error: error.message })
      }
      // Generate token
      const newToken = new Token()
      newToken.token = generateToken()
      newToken.user = user.id
      // Send email
      AuthEmail.sendConfirmationEmail({
        email: user.email,
        name: user.name,
        token: newToken.token
      })
      // salveaza in baza de date in acelasi timp
      await Promise.allSettled([user.save(), newToken.save()])

      res.send('A new token was sent to your e-mail.')
    } catch (error) {
      res.status(500).json({ error: 'Error to resend token!' })
    }
  }

  static forgotPassword = async (req: Request, res: Response) => {
    try {
      const { email } = req.body

      // User exists
      const user = await User.findOne({ email })
      if (!user) {
        const error = new Error('User is not registered.')
        return res.status(404).json({ error: error.message })
      }

      // Generate token
      const newToken = new Token()
      newToken.token = generateToken()
      newToken.user = user.id
      await newToken.save()
      // Send email
      AuthEmail.sendPasswordResetToken({
        email: user.email,
        name: user.name,
        token: newToken.token
      })

      res.send('Check your e-mail to change the password.')
    } catch (error) {
      res.status(500).json({ error: 'Error to resend token!' })
    }
  }

  static validateToken = async (req: Request, res: Response) => {
    try {
      const { token } = req.body

      const tokenExists = await Token.findOne({ token })
      if (!tokenExists) {
        const error = new Error('Error Invalid Token!')
        return res.status(404).json({ error: error.message })
      }
      res.send('Valid token. Set your new password!')
    } catch (error) {
      res.status(500).json({ error: 'Error to validate token!' })
    }
  }

  static updatePasswordWithToken = async (req: Request, res: Response) => {
    try {
      const { token } = req.params

      const tokenExists = await Token.findOne({ token })
      if (!tokenExists) {
        const error = new Error('Error Invalid Token!')
        return res.status(404).json({ error: error.message })
      }

      const user = await User.findById(tokenExists.user)
      user.password = await hashPassword(req.body.password)

      await Promise.allSettled([user.save(), tokenExists.deleteOne()])

      res.send('Password correctly updated!')
    } catch (error) {
      res.status(500).json({ error: 'Error to update password!' })
    }
  }

  static user = async (req: Request, res: Response) => {
    return res.json(req.user)
  }

  static updateProfile = async (req: Request, res: Response) => {
    const { name, email } = req.body
    const userExists = await User.findOne({ email })

    if (userExists && userExists.id.toString() !== req.user.id.toString()) {
      const error = new Error('This e-mail already exists!')
      return res.status(409).json({ error: error.message })
    }

    req.user.name = name
    req.user.email = email

    try {
      await req.user.save()
      res.send('Profile updated!')
    } catch (error) {
      res.status(500).send('There is an error!')
    }
  }

  static updateCurrentUserPassword = async (req: Request, res: Response) => {
    const { current_password, password } = req.body

    const user = await User.findById(req.user.id)

    const isPasswordCorrect = await checkPassword(current_password, user.password)
    if (!isPasswordCorrect) {
      const error = new Error('Incorrect current password!')
      return res.status(401).json({ error: error.message })
    }
    try {
      user.password = await hashPassword(password)
      await user.save()
      res.send('Password correctly updated!')
    } catch (error) {
      res.status(500).send('There is an error!')
    }
  }

  static checkPassword = async (req: Request, res: Response) => {
    const { password } = req.body
    const user = await User.findById(req.user.id)

    const isPasswordCorrect = await checkPassword(password, user.password)
    if (!isPasswordCorrect) {
      const error = new Error('Wrong password!')
      return res.status(401).json({ error: error.message })
    }
    res.send("Correct password!")
  }
}