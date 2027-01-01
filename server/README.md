# Legenda Nusa server (runs on your laptop)

This folder is the game server. It keeps everyone's accounts and saves, and runs the shared world:
monsters, loot, other players, chat, parties and dungeon runs. It also serves the game page itself.

## One-time setup (Windows)

1. **Install Node.js**: download the **LTS** version from https://nodejs.org and install it (all defaults are fine).
2. **Get the files**: on https://github.com/bebuildbee/legenda-nusa click **Code > Download ZIP** and unzip it
   somewhere easy, for example `Documents\legenda-nusa`. (Later updates: download the ZIP again and copy it over,
   your `server\data` folder with all accounts and saves is kept as long as you don't delete it.)
3. **Install ngrok** (gives your laptop a fixed internet address):
   - Make a free account at https://ngrok.com and verify your email.
   - Open PowerShell and run: `winget install ngrok.ngrok`
     (or download ngrok for Windows from https://ngrok.com/download and put `ngrok.exe` in this `server` folder).
   - In the ngrok dashboard open **Your Authtoken**, copy the command it shows
     (`ngrok config add-authtoken ...`) and run it once in PowerShell.
   - In the dashboard open **Domains** and claim your free static domain (looks like `something.ngrok-free.app`).
   - Paste that domain into `server\ngrok-domain.txt` and save.

## Every time you want to host

1. Double-click `start-server.bat` (keep the window open).
2. Double-click `start-ngrok.bat` (keep this window open too).
3. Share `https://your-domain.ngrok-free.app` with players. They register with a username and password and play.
   The first time, ngrok shows a "You are about to visit" page: click **Visit Site**.

You can also play on the laptop itself at http://localhost:8080 .
Players on the same Wi-Fi can use `http://<your laptop IP>:8080` (Windows may ask to allow Node.js through the firewall).

## Private VRM characters (VRoid)

The VRoid characters are never uploaded to GitHub. They live only on this laptop and only the accounts you list can see them.

1. Put the `.vrm` files in `server\private\vrm` (the folder appears after the server has started once).
   Bodies are named like `pendekar_f_body.vrm`, hairstyles like `hair_f_short.vrm`.
2. Open `server\private\vrm-players.txt` with Notepad and add your username on its own line. Save.
   Put `*` on a line instead when every player should see them.
3. Log in again in the game. Listed accounts see everyone as VRoid characters (Novice and the first jobs;
   second jobs and costumes still use the old models), and get the VRoid hairstyles in character creation and at Salon Mbak Ayu.
   Everyone else keeps seeing the old models and never receives the files.

Changes to the list or the folder work right away (log in again); no restart needed.
When you update the server from a new ZIP, the `private` folder is kept as long as you don't delete it.

## Good to know

- The laptop must stay on and awake while people play: in Windows **Settings > System > Power**, set
  "When plugged in, put my device to sleep after" to **Never**, and keep it plugged in.
- Accounts and saves are in `server\data`. Back this folder up now and then.
- Passwords are stored as salted scrypt hashes, never as plain text.
- To change the port, edit `config.json` (and use the same port in `start-ngrok.bat`).
