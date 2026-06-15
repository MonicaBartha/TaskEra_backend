import type { Request, Response } from 'express';
import Task from '../models/Task';

export class TaskController {
  static createTask = async (req: Request, res: Response) => {
    try {
      const task = new Task(req.body)
      task.project = req.project.id
      req.project.tasks.push(task.id)

      // asigura ca promisiunile se executa si nu mai este nevoie de await-uri separate
      await Promise.allSettled([task.save(), req.project.save()])
      res.send('Task correctly created!')
    } catch (error) {
      res.status(500).json({ error: "Error create task!" })
    }
  }

  static getProjectTasks = async (req: Request, res: Response) => {
    try {
      const tasks = await Task.find({ project: req.project.id }).populate('project')
      res.json(tasks)
    } catch (error) {
      res.status(500).json({ error: "Project Task not founded!" })
    }
  }

  static getTaskById = async (req: Request, res: Response) => {
    try {
      const task = await Task.findById(req.task.id)
        .populate({ path: 'completedBy.user', select: 'id name email' })
        .populate({ path: 'notes', populate: { path: 'createdBy', select: 'id name email' } })
      res.json(task)
    } catch (error) {
      res.status(500).json({ error: "Task not founded!" })
    }
  }

  static updateTask = async (req: Request, res: Response) => {
    try {
      req.task.name = req.body.name
      req.task.description = req.body.description

      await req.task.save()
      res.send("Task corectly updated!")
    } catch (error) {
      res.status(500).json({ error: "Error update task!" })
    }
  }

  static deleteTask = async (req: Request, res: Response) => {
    try {
      req.project.tasks = req.project.tasks.filter(task => task.toString() !== req.task.id.toString())

      await Promise.allSettled([req.task.deleteOne(), req.project.save()])
      res.send("Task deleted!")
    } catch (error) {
      res.status(500).json({ error: "Error delete task!" })
    }
  }

  static updateStatus = async (req: Request, res: Response) => {
    try {
      const { status } = req.body
      req.task.status = status

      const data = {
        user: req.user.id,
        status
      }
      req.task.completedBy.push(data)
      await req.task.save()
      res.send("Updated task status!")
    } catch (error) {
      res.status(500).json({ error: "Error update task status!" })
    }
  }
}