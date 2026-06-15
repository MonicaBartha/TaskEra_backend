import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import User, { IUser } from '../models/Users'

// rescrie request-ul din express pentru a recunoaste user-ul 
declare global {
  namespace Express {
    interface Request {
      // extinde interfata Request cu valoarea user
      user?: IUser
    }
  }
}

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  const bearer = req.headers.authorization
  if (!bearer) {
    const error = new Error('Not authorized!')
    return res.status(401).json({ error: error.message })
  }
  // ramane doar tokenul
  const token = bearer.split(' ')[1]

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    // verificam daca userul exista
    if (typeof decoded === 'object' && decoded.id) {
      const user = await User.findById(decoded.id).select('_id name email')
      if (user) {
        // rescrie obiectul request cu id-ul userului
        req.user = user
        next()
      } else {
        res.status(500).json({ error: 'Invalid Token!' })
      }
    }
  } catch (error) {
    res.status(500).json({ error: 'Invalid Token!' })
  }
}