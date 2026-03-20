class GameEvent {
  constructor(game_id, home_team, away_team, home_score, away_score, clock) {
    this.game_id = game_id
    this.home_team = home_team
    this.away_team = away_team
    this.home_score = home_score
    this.away_score = away_score
    this.game_clock = clock
    this.event_type = "score_update"
  }
}

module.exports = GameEvent