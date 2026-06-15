import type { Request, Response } from 'express'
import User from '../models/Users'
import Project from '../models/Project'

export class TeamMemberController {
  static findMemberByEmail = async (req: Request, res: Response) => {
    const { email } = req.body
    // Find user
    const user = await User.findOne({ email }).select('id email name')
    if (!user) {
      const error = new Error('User not founded!')
      return res.status(404).json({ error: error.message })
    }

    res.json(user)
  }

  static getProjectTeam = async (req: Request, res: Response) => {
    const project = await Project.findById(req.project.id).populate({
      path: 'team',
      select: 'id email name'
    })

    res.json(project.team)
  }

  static addMemberByEmail = async (req: Request, res: Response) => {
    const { id } = req.body

    const user = await User.findById(id).select('id')
    if (!user) {
      const error = new Error('User not founded!')
      return res.status(404).json({ error: error.message })
    }
    if (req.project.team.some(team => team.toString() === user.id.toString())) {
      const error = new Error('User already exists for this project.')
      return res.status(409).json({ error: error.message })
    }
    // adauga id-ul utilizatorului la lista de colaboratori/team
    req.project.team.push(user.id)
    await req.project.save()

    res.send('User was correctly added!')
  }

  static removeMemberByEmail = async (req: Request, res: Response) => {
    const { userId } = req.params

    if (!req.project.team.some(team => team.toString() === userId)) {
      const error = new Error('User does not exists in this project.')
      return res.status(409).json({ error: error.message })
    }

    req.project.team = req.project.team.filter(teamMember => teamMember.toString() !== userId)
    await req.project.save()
    res.send('User was correctly removed!')
  }
}