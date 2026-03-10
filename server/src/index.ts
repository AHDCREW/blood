import express from 'express'
import cors from 'cors'
import { requireAuth } from './middleware/auth'
import { createBloodRequest, respondToBloodRequest } from './routes/bloodRequests'

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }))
app.use(express.json())

app.post('/api/blood-requests', requireAuth, createBloodRequest)
app.post('/api/blood-requests/:requestId/respond', requireAuth, respondToBloodRequest)

app.get('/health', (_req, res) => {
  res.json({ ok: true })
})

app.listen(PORT, () => {
  console.log(`Blood SOS API listening on http://localhost:${PORT}`)
})
