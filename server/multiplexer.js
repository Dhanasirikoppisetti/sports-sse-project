const HEARTBEAT_INTERVAL_MS = 15000
const HISTORY_WINDOW_MS = 5 * 60 * 1000
const CLIENT_BUFFER_SIZE = 32

const clients = new Map()
const latestStates = new Map()
const history = []
const recentEventTimestamps = []

let droppedEvents = 0
let eventSequence = 0

function normalizeGames(games) {
  if (!Array.isArray(games) || games.length === 0) {
    return null
  }

  const cleaned = games
    .map(gameId => String(gameId).trim())
    .filter(Boolean)

  return cleaned.length > 0 ? new Set(cleaned) : null
}

function createEventId(timestampMs) {
  eventSequence += 1
  return `${timestampMs}-${String(eventSequence).padStart(12, "0")}`
}

function parseEventId(eventId) {
  if (!eventId || typeof eventId !== "string") {
    return null
  }

  const [timestampPart, sequencePart] = eventId.split("-")
  const timestamp = Number(timestampPart)
  const sequence = Number(sequencePart)

  if (Number.isNaN(timestamp) || Number.isNaN(sequence)) {
    return null
  }

  return { timestamp, sequence }
}

function compareEventIds(leftId, rightId) {
  const left = parseEventId(leftId)
  const right = parseEventId(rightId)

  if (!left || !right) {
    return 0
  }

  if (left.timestamp !== right.timestamp) {
    return left.timestamp - right.timestamp
  }

  return left.sequence - right.sequence
}

function trimHistory(now = Date.now()) {
  const cutoff = now - HISTORY_WINDOW_MS

  while (history.length > 0 && history[0].timestampMs < cutoff) {
    history.shift()
  }

  while (recentEventTimestamps.length > 0 && recentEventTimestamps[0] <= now - 1000) {
    recentEventTimestamps.shift()
  }
}

function buildSseFrame(eventName, event, eventId) {
  return `id: ${eventId}\nevent: ${eventName}\ndata: ${JSON.stringify(event)}\n\n`
}

function isSubscribed(client, gameId) {
  return !client.games || client.games.has(gameId)
}

function stopClient(client) {
  if (client.heartbeatTimer) {
    clearInterval(client.heartbeatTimer)
    client.heartbeatTimer = null
  }
}

function removeClient(id) {
  const client = clients.get(id)

  if (!client) {
    return
  }

  client.closed = true
  stopClient(client)
  clients.delete(id)
}

function flushClient(client) {
  if (client.closed || client.flushing) {
    return
  }

  client.flushing = true

  while (client.queue.length > 0) {
    const frame = client.queue.shift()

    try {
      const canContinue = client.res.write(frame)

      if (!canContinue) {
        client.res.once("drain", () => {
          client.flushing = false
          flushClient(client)
        })
        return
      }
    } catch {
      client.flushing = false
      removeClient(client.id)
      return
    }
  }

  client.flushing = false
}

function enqueueFrame(client, frame, shouldCountDrop = false) {
  if (client.closed) {
    return false
  }

  if (client.queue.length >= CLIENT_BUFFER_SIZE) {
    if (shouldCountDrop) {
      droppedEvents += 1
    }
    return false
  }

  client.queue.push(frame)
  flushClient(client)
  return true
}

function getReplayFrames(lastEventId, client) {
  if (!lastEventId) {
    return []
  }

  return history
    .filter(entry => compareEventIds(entry.id, lastEventId) > 0)
    .filter(entry => isSubscribed(client, entry.event.game_id))
    .map(entry => buildSseFrame("score_update", entry.event, entry.id))
}

function getInitialStateFrames(client) {
  const states = [...latestStates.values()]
    .filter(entry => isSubscribed(client, entry.event.game_id))
    .sort((left, right) => left.event.game_id.localeCompare(right.event.game_id))

  return states.map(entry => buildSseFrame("initial_state", entry.event, entry.id))
}

function startHeartbeat(client) {
  client.heartbeatTimer = setInterval(() => {
    enqueueFrame(client, ": ping\n\n")
  }, HEARTBEAT_INTERVAL_MS)
}

function addClient(id, res, games, lastEventId) {
  const client = {
    id,
    res,
    games: normalizeGames(games),
    queue: [],
    flushing: false,
    heartbeatTimer: null,
    closed: false
  }

  const bootstrapFrames = lastEventId
    ? getReplayFrames(lastEventId, client)
    : getInitialStateFrames(client)

  bootstrapFrames.forEach(frame => enqueueFrame(client, frame))
  clients.set(id, client)
  startHeartbeat(client)

  return client
}

function publish(event) {
  const timestampMs = Date.now()
  const eventId = createEventId(timestampMs)
  const entry = {
    id: eventId,
    timestampMs,
    event
  }

  latestStates.set(event.game_id, {
    id: eventId,
    timestampMs,
    event,
    lastUpdate: new Date(timestampMs).toISOString()
  })
  history.push(entry)
  recentEventTimestamps.push(timestampMs)
  trimHistory(timestampMs)

  const frame = buildSseFrame("score_update", event, eventId)

  clients.forEach(client => {
    if (!isSubscribed(client, event.game_id)) {
      return
    }

    enqueueFrame(client, frame, true)
  })
}

function getStats() {
  trimHistory()

  return {
    connected_clients: clients.size,
    events_per_second: recentEventTimestamps.length,
    total_dropped_events: droppedEvents,
    active_games: [...latestStates.values()]
      .sort((left, right) => left.event.game_id.localeCompare(right.event.game_id))
      .map(entry => ({
        game_id: entry.event.game_id,
        last_update: entry.lastUpdate
      }))
  }
}

module.exports = {
  addClient,
  removeClient,
  publish,
  getStats
}