import { Router } from 'express'
import { body, param } from 'express-validator'
import { ProjectController } from '../controllers/ProjectController'
import { handleInputErrors } from '../middleware/validation'
import { TaskController } from '../controllers/TaskController'
import { projectExists } from '../middleware/project'
import { hasAuthorization, taskBelongsToProject, taskExists } from '../middleware/task'
import { authenticate } from '../middleware/auth'
import { TeamMemberController } from '../controllers/TeamController'
import { NoteController } from '../controllers/NoteController'

const router = Router()

router.use(authenticate)

// C
router.post('/',
  body('projectName')
    .notEmpty().withMessage('Project name is mandatory'),
  body.apply('clientName')
    .notEmpty().withMessage('Client name is mandatory'),
  body.apply('description')
    .notEmpty().withMessage('Description is mandatory'),
  handleInputErrors,
  ProjectController.createProject)
// R
router.get('/', ProjectController.getAllProjects)

router.get('/:id',
  param('id').isMongoId().withMessage('Invalid ID'),
  handleInputErrors,
  ProjectController.getProjectById)

// Routes for tasks
router.param('projectId', projectExists)

// U
router.put('/:projectId',
  param('projectId').isMongoId().withMessage('Invalid ID'),
  body('projectName')
    .notEmpty().withMessage('Project name is mandatory'),
  body.apply('clientName')
    .notEmpty().withMessage('Client name is mandatory'),
  body.apply('description')
    .notEmpty().withMessage('Description is mandatory'),
  handleInputErrors,
  hasAuthorization,
  ProjectController.updateProject)

// D
router.delete('/:projectId',
  param('projectId').isMongoId().withMessage('Invalid ID'),
  handleInputErrors,
  hasAuthorization,
  ProjectController.deleteProject)

/** Tasks */
router.post('/:projectId/tasks',
  hasAuthorization,
  body('name')
    .notEmpty().withMessage('Task name is mandatory'),
  body.apply('description')
    .notEmpty().withMessage('Task description is mandatory'),
  handleInputErrors,
  TaskController.createTask
)

router.get('/:projectId/tasks',
  TaskController.getProjectTasks
)

router.param('taskId', taskExists)
router.param('taskId', taskBelongsToProject)

router.get('/:projectId/tasks/:taskId',
  param('taskId').isMongoId().withMessage('Invalid ID'),
  handleInputErrors,
  TaskController.getTaskById
)

router.put('/:projectId/tasks/:taskId',
  hasAuthorization,
  param('taskId').isMongoId().withMessage('Invalid ID'),
  body('name')
    .notEmpty().withMessage('Task name is mandatory'),
  body.apply('description')
    .notEmpty().withMessage('Task description is mandatory'),
  handleInputErrors,
  TaskController.updateTask
)

router.delete('/:projectId/tasks/:taskId',
  hasAuthorization,
  param('taskId').isMongoId().withMessage('Invalid ID'),
  handleInputErrors,
  TaskController.deleteTask
)

router.post('/:projectId/tasks/:taskId/status',
  param('taskId').isMongoId().withMessage('Invalid ID'),
  body('status')
    .notEmpty().withMessage('State is mandatory!'),
  handleInputErrors,
  TaskController.updateStatus
)

/** Routes for teams */
router.post('/:projectId/team/find',
  body('email')
    .isEmail().toLowerCase().withMessage('Invalid email!'),
  handleInputErrors,
  TeamMemberController.findMemberByEmail
)

router.get('/:projectId/team',
  TeamMemberController.getProjectTeam
)

router.post('/:projectId/team',
  body('id')
    .isMongoId().withMessage('Invalid ID!'),
  handleInputErrors,
  TeamMemberController.addMemberByEmail
)

router.delete('/:projectId/team/:userId',
  param('userId')
    .isMongoId().withMessage('Invalid ID!'),
  handleInputErrors,
  TeamMemberController.removeMemberByEmail
)

/* Routes for Notes */
router.post('/:projectId/tasks/:taskId/notes',
  body('content')
    .notEmpty().withMessage('Note content is required!'),
  handleInputErrors,
  NoteController.createNote
)

router.get('/:projectId/tasks/:taskId/notes',
  NoteController.getTaskNotes
)

router.delete('/:projectId/tasks/:taskId/notes/:noteId',
  param('noteId').isMongoId().withMessage('Invalid ID'),
  handleInputErrors,
  NoteController.deleteNote
)
export default router