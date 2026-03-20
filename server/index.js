const path = require("path")
const express = require("express")
const cors = require("cors")
const { v4: uuid } = require("uuid")

const startProducers = require("./producers")
const multiplexer = require("./multiplexer")

const app = express()

app.use(cors())
app.use(express.static(path.join(__dirname, "..", "frontend")))

app.get("/events", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream")
  res.setHeader("Cache-Control", "no-cache")
  res.setHeader("Connection", "keep-alive")
  res.setHeader("X-Accel-Buffering", "no")

  if (typeof res.flushHeaders === "function") {
    res.flushHeaders()
  }

  req.socket.setKeepAlive(true)

  const clientId = uuid()
  const games = typeof req.query.games === "string"
    ? req.query.games.split(",")
    : []
  const lastEventId = req.get("Last-Event-ID")

  multiplexer.addClient(clientId, res, games, lastEventId)

  req.on("close", () => {
    multiplexer.removeClient(clientId)
  })
})

app.get("/stats", (req, res) => {
  res.json(multiplexer.getStats())
})

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "frontend", "index.html"))
})

startProducers(event => {
  multiplexer.publish(event)
})

const PORT = process.env.PORT || 8080

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})