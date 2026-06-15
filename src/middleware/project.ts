import type { Request, Response, NextFunction } from 'express'
import Project, { IProject } from '../models/Project'

// rescrie scopul global a lui req si adauga project pentru a accesa project id
// adaugam alt interface la Request
declare global {
  namespace Express {
    interface Request {
      project: IProject
    }
  }
}

export async function projectExists(req: Request, res: Response, next: NextFunction) {
  try {
    const { projectId } = req.params
    const project = await Project.findById(projectId)
    if (!project) {
      const error = new Error('Project not founded!')
      return res.status(404).json({ error: error.message })
    }
    // se transmite proiectul
    req.project = project
    next()
  } catch (error) {
    res.status(500).json({ error: 'There is an error!' })
  }
}