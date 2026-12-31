# Cold Front

A Cold War strategy game for the Raspberry Pi AI server. You lead the United States or the Soviet Union, with their real allies, and your own local models play the other side. It's an original game: the countries are real, while the leaders, newspapers and crises are invented.

It runs in one Docker container next to your chess and bridge apps. Nothing is sent to a cloud service.

| Part | Runs on | Does |
|---|---|---|
| Rules, chart and the choice of sensible plans | Your browser (phone or computer) | The game itself |
| AI HAT model, `hailo-ollama` on port 8000 | AI HAT+ 2 | Picks the rival's plan, speaks for the ambassadors, writes both newspapers |
| `gemma3:4b`, Ollama on port 11434 | The Pi's processor | The other leader on the hotline, your forecaster, the history book at the end |
| This container on port 8092 | The Pi | Serves the game, saves it, passes questions to the models |

## Install

1. Copy the zip file to the Pi 5 from your computer (use your own user name and the Pi's address):

   ```bash
   scp cold-front.zip YOUR_USER@PI5_IP:~
   ```

2. On the Pi:

   ```bash
   unzip cold-front.zip
   cd cold-front
   docker compose up -d --build
   ```

3. Open `http://PI5_IP:8092`.

Check both models at `http://PI5_IP:8092/api/status`. Each should say `"ok":true`.

## How to play

- Each chapter brings one crisis. **Press**, **trade** or **step back**. The other side chooses at the same moment.
- You also give two orders. Tap a country to send aid, run a covert operation or station missiles. Tap your own country for your arsenal and your orchestra.
- The barometer is the tension. Loud moves make it fall, and at the bottom of the dial there's war.
- **Ring** the other leader and write whatever you like, with or without an offer. A decent tone helps, and so does keeping your word. You can write in Greek if the model speaks it.
- Allies you neglect drift away. The number next to each country is what it's worth.
- Some nights the warning screens see things. Most of them are nothing, and every false alarm in the game is based on a real one.

There are three scenarios (1949 to 1989, October 1962, and 1979 to 1984) and three rivals on each side. Matvei Orlenko and Walter Haskell are the gentlest. Gleb Taranov and Buck Tolliver aren't.

## What the models decide, and what they don't

- **The rival's plan:** the game works out two or three sensible plans, and the model picks one and says why. It starts while you're still thinking, so you rarely wait.
- **The hotline:** the game decides whether an offer is accepted, based on trust, pressure and the tone of your message. The model says it in character. That way its words always match what happens.
- **Everything else** is colour: ambassadors, headlines, advice and the history book.

A sentence that names a real politician is dropped, because small models like to bring them up.

## If a model is not available

The whole game works without any model, using its own lines. If one model server fails, the game tries the other one.

- **"cannot connect"**: check the services with `systemctl status hailo-ollama ollama`.
- **"none of … is installed"**: list your models with `curl http://localhost:8000/api/tags` and `curl http://localhost:11434/api/tags`. Then copy `.env.example` to `.env`, put the exact name in `HAT_MODELS` or `CPU_MODELS`, and run `docker compose up -d`.
- **The first answer is slow**: the model is being loaded. Later answers start sooner.
- **The hotline is too slow for you**: set `TALK_ON=hat` in `.env` for quicker, simpler answers.

## Optional: connect it to the rest of your stack

- **Uptime Kuma**: HTTP(s) monitor, `http://PI5_IP:8092/healthz`
- **n8n**: an HTTP Request node on `http://host.docker.internal:8092/api/summary` returns the chapter, the pressure and the score.
- **Homepage** on the Pi 4, inside your AI group:

  ```yaml
  - Cold Front:
      href: http://PI5_IP:8092
      description: Cold War strategy game
      siteMonitor: http://PI5_IP:8092/healthz
  ```

## Change it

| File | What's in it |
|---|---|
| `prompts.js` | What the models are asked |
| `public/content.js` | Crises, leaders, lines, headlines, endings |
| `public/engine.js` | The rules and all the numbers |
| `public/chart.js` | The chart, the barometer and the faces |

After a change: `docker compose up -d --build`.

## Everyday commands (in this folder)

```bash
docker compose logs -f                                       # what it is doing
docker compose cp coldfront:/data/save.json ./save-backup.json   # back up the saved game
docker compose down                                          # stop; the saved game is kept
```

## Good to know

- There is no login, and one shared saved game, so you can start on the phone and carry on at the computer. Keep it on your home network or Tailscale; do not open port 8092 on your router.
- Map: Natural Earth, public domain, with borders as they stood in the Cold War. Fonts: Barlow and Old Standard TT, SIL Open Font License (`public/fonts/OFL.txt`).
- The true stories behind the false alarms: [PBS NOVA](https://www.pbs.org/wgbh/nova/article/nuclear-false-alarms) and the [National Security Archive](https://nsarchive.gwu.edu/node/2738).
