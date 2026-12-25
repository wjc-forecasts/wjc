# World Juniors 2027: live model

A one-page site with win probabilities, the model's own odds (decimal or American, with an adjustable margin),
group standings by IIHF rules and tournament chances for the IIHF World Junior Championship 2027.

Everything runs in the browser:

- `engine.js`: a team rating model (each team's strength in goals with an uncertainty, updated after every final
  score by a Kalman step), an in-game goal model for live probabilities, IIHF tie-breaking rules and a
  simulation of the rest of the tournament (20,000 runs, in `sim-worker.js`).
- `app.js`: the page. Two editors enter goals and final scores; changes are kept in a shared log (Firebase
  Realtime Database, see `config.js`) so both see them live, and any change can be undone.
- `data/model.json`: the ratings at the start of the tournament and the schedule.

The model was tested on 509 games of 2010–2026, each predicted only from earlier days (log loss 0.454 against
0.693 for a coin flip). Odds are shown for interest; they are not betting advice and no profit is claimed.

Game results used to build the ratings come from Wikipedia (CC BY-SA 4.0).
