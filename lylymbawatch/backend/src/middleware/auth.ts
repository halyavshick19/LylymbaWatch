import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

export interface AuthRequest extends Request {
  user?: {
    id: string
    username: string
    email: string
  }
}

export const authMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' })
    }

    const token = authHeader.split(' ')[1]
    const JWT_SECRET = process.env.JWT_SECRET || 'default-secret'

    const decoded = jwt.verify(token, JWT_SECRET) as {
      id: string
      username: string
      email: string
    }

    req.user = decoded
    next()
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' })
  }
}

export const optionalAuthMiddleware = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1]
      const JWT_SECRET = process.env.JWT_SECRET || 'default-secret'

      const decoded = jwt.verify(token, JWT_SECRET) as {
        id: string
        username: string
        email: string
      }

      req.user = decoded
    }
    
    next()
  } catch (error) {
    // If token is invalid, continue without user
    next()
  }
}
