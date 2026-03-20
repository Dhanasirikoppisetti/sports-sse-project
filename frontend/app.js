const scoreboard = document.querySelector('[data-testid="scoreboard"]')
const connectionStatus = document.querySelector('[data-testid="connection-status"]')
const connectedClientsEl = document.querySelector('[data-testid="connected-clients"]')
const eventsPerSecondEl = document.querySelector('[data-testid="events-per-second"]')
const droppedEventsEl = document.querySelector('[data-testid="dropped-events"]')

const cards = new Map()
let eventSource
let reconnectTimer

function setConnectionStatus(status) {
  if (status === "connected" && reconnectTimer) {
    window.clearTimeout(reconnectTimer)
    reconnectTimer = null
  }

  connectionStatus.dataset.status = status
  connectionStatus.textContent = status.replace(/(^.|-.?)/g, value => value.replace("-", " ").toUpperCase())
}

function updateStats(stats) {
  connectedClientsEl.textContent = String(stats.connected_clients)
  eventsPerSecondEl.textContent = String(stats.events_per_second)
  droppedEventsEl.textContent = String(stats.total_dropped_events)
}

function flashScore(element) {
  element.classList.remove("score-flash")
  void element.offsetWidth
  element.classList.add("score-flash")
}

function ensureScorecard(game) {
  if (cards.has(game.game_id)) {
    return cards.get(game.game_id)
  }

  const card = document.createElement("article")
  card.className = "scorecard"
  card.setAttribute("data-testid", `scorecard-${game.game_id}`)

  card.innerHTML = `
    <div class="scorecard-header">
      <span class="scorecard-id">${game.game_id}</span>
      <span class="scorecard-clock" data-role="clock">${game.game_clock}</span>
    </div>
    <div class="team-row">
      <span class="team-name" data-role="home-team">${game.home_team}</span>
      <span class="team-score" data-testid="score-home-${game.game_id}">${game.home_score}</span>
    </div>
    <div class="team-row">
      <span class="team-name" data-role="away-team">${game.away_team}</span>
      <span class="team-score" data-testid="score-away-${game.game_id}">${game.away_score}</span>
    </div>
    <div class="scorecard-footer">
      <span data-role="event-type">${game.event_type}</span>
    </div>
  `

  scoreboard.appendChild(card)

  const entry = {
    root: card,
    homeScore: card.querySelector(`[data-testid="score-home-${game.game_id}"]`),
    awayScore: card.querySelector(`[data-testid="score-away-${game.game_id}"]`),
    clock: card.querySelector('[data-role="clock"]'),
    homeTeam: card.querySelector('[data-role="home-team"]'),
    awayTeam: card.querySelector('[data-role="away-team"]'),
    eventType: card.querySelector('[data-role="event-type"]')
  }

  cards.set(game.game_id, entry)
  return entry
}

function applyGameUpdate(game) {
  const card = ensureScorecard(game)
  const previousHome = card.homeScore.textContent
  const previousAway = card.awayScore.textContent

  card.homeTeam.textContent = game.home_team
  card.awayTeam.textContent = game.away_team
  card.homeScore.textContent = String(game.home_score)
  card.awayScore.textContent = String(game.away_score)
  card.clock.textContent = game.game_clock
  card.eventType.textContent = game.event_type

  if (previousHome !== String(game.home_score)) {
    flashScore(card.homeScore)
  }

  if (previousAway !== String(game.away_score)) {
    flashScore(card.awayScore)
  }
}

function handleIncomingEvent(eventName, payload) {
  const parsedPayload = typeof payload === "string"
    ? JSON.parse(payload)
    : payload

  if (!parsedPayload || !parsedPayload.game_id) {
    return
  }

  if (eventName === "initial_state" || eventName === "score_update") {
    applyGameUpdate(parsedPayload)
  }
}

function connectToScores(gameIds) {
  if (eventSource) {
    eventSource.close()
  }

  const query = gameIds.length > 0
    ? `?games=${encodeURIComponent(gameIds.join(","))}`
    : ""

  eventSource = new EventSource(`/events${query}`)

  eventSource.onopen = () => {
    setConnectionStatus("connected")
  }

  eventSource.onerror = () => {
    if (eventSource.readyState === EventSource.CLOSED) {
      setConnectionStatus("disconnected")
      return
    }

    setConnectionStatus("reconnecting")

    if (reconnectTimer) {
      window.clearTimeout(reconnectTimer)
    }

    reconnectTimer = window.setTimeout(() => {
      if (eventSource && eventSource.readyState !== EventSource.OPEN) {
        setConnectionStatus("disconnected")
      }
    }, 4000)
  }

  ;["initial_state", "score_update"].forEach(eventName => {
    eventSource.addEventListener(eventName, event => {
      handleIncomingEvent(eventName, JSON.parse(event.data))
    })
  })
}

async function refreshStats() {
  const response = await fetch("/stats")
  const stats = await response.json()

  updateStats(stats)

  return stats
}

async function init() {
  setConnectionStatus("reconnecting")

  const stats = await refreshStats()
  const gameIds = stats.active_games.map(game => game.game_id)

  connectToScores(gameIds)
  window.setInterval(refreshStats, 5000)
}

window.__applyScoreEvent = (eventName, payload) => {
  handleIncomingEvent(eventName, payload)
}

window.__setConnectionStatus = setConnectionStatus

init().catch(() => {
  setConnectionStatus("disconnected")
})