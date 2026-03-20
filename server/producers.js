const GameEvent = require("./events")

function formatClock(clockSeconds) {
  const minutes = Math.floor(clockSeconds / 60)
  const seconds = clockSeconds % 60

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
}

function startProducers(publish) {
  const games = [
    { id: "game-1", home: "India", away: "Australia" },
    { id: "game-2", home: "Barcelona", away: "Madrid" },
    { id: "game-3", home: "Lakers", away: "Warriors" }
  ]

  games.forEach((game, index) => {
    let homeScore = 0
    let awayScore = 0
    let clockSeconds = 12 * 60

    const emitEvent = () => {
      publish(new GameEvent(
        game.id,
        game.home,
        game.away,
        homeScore,
        awayScore,
        formatClock(clockSeconds)
      ))
    }

    emitEvent()

    setInterval(() => {
      const scoredByHome = Math.random() > 0.5
      const points = [1, 2, 3][Math.floor(Math.random() * 3)]

      if (scoredByHome) {
        homeScore += points
      } else {
        awayScore += points
      }

      clockSeconds = Math.max(0, clockSeconds - (15 + Math.floor(Math.random() * 20)))
      emitEvent()
    }, 2000 + (index * 250))
  })
}

module.exports = startProducers