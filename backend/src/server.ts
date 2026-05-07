import 'dotenv/config'
import type { NextFunction, Request, Response } from 'express'
import cors from 'cors'
import express from 'express'

import { prisma } from './lib/prisma.js'

const app = express()
const port = Number(process.env.PORT ?? 4000)
const allowedOrigins = process.env.FRONTEND_ORIGIN?.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || !allowedOrigins?.length || allowedOrigins.includes(origin)) {
        callback(null, true)
        return
      }

      callback(new Error('Origin not allowed by CORS'))
    },
  }),
)

app.use(express.json())

app.get('/api/health', async (_request, response, next) => {
  try {
    const taskCount = await prisma.task.count()

    response.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      taskCount,
    })
  } catch (error) {
    next(error)
  }
})

app.get('/api/tasks', async (_request, response, next) => {
  try {
    const tasks = await prisma.task.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    })

    response.json(tasks)
  } catch (error) {
    next(error)
  }
})

app.post('/api/tasks', async (request, response, next) => {
  try {
    const title =
      typeof request.body.title === 'string' ? request.body.title.trim() : ''
    const description =
      typeof request.body.description === 'string'
        ? request.body.description.trim()
        : ''

    if (!title) {
      response.status(400).json({ message: 'Title is required.' })
      return
    }

    const task = await prisma.task.create({
      data: {
        title,
        description: description || null,
      },
    })

    response.status(201).json(task)
  } catch (error) {
    next(error)
  }
})

app.patch('/api/tasks/:id/toggle', async (request, response, next) => {
  try {
    const taskId = Number(request.params.id)

    if (!Number.isInteger(taskId)) {
      response.status(400).json({ message: 'Task id is invalid.' })
      return
    }

    const existingTask = await prisma.task.findUnique({
      where: { id: taskId },
    })

    if (!existingTask) {
      response.status(404).json({ message: 'Task not found.' })
      return
    }

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: {
        completed: !existingTask.completed,
      },
    })

    response.json(updatedTask)
  } catch (error) {
    next(error)
  }
})

app.use(
  (
    error: Error,
    _request: Request,
    response: Response,
    _next: NextFunction,
  ) => {
    console.error(error)
    response.status(500).json({
      message: 'Internal server error.',
    })
  },
)

const server = app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`)
})

const shutdown = async () => {
  await prisma.$disconnect()

  server.close(() => {
    process.exit(0)
  })
}

process.on('SIGINT', () => {
  void shutdown()
})

process.on('SIGTERM', () => {
  void shutdown()
})
