# nivey
Kaihangs's personal bot for Slack! \


## Features
### Daily Recaps
The bot automatically posts a public message for me to talk about how my day went. It also automatically shows my status from [Universal Status](https://status.novatea.dev), a previous project of novas. \
Once I respond to the public recap and mark it as done, it automatically posts a message in my private channel for me to give a more detailed recap. \
The bot also reminds me 10 minutes before a recap, so I can prepare and send it on time. \
Setting `channels.primary` to `null` skips the public recap and posts only the private one.
### Channel Requests
A command (by default `/spacetime`) lets users request to join my private channel. Each request is sent to me as a DM with buttons to accept or deny it. This was inspired by join workflows in the Hack Club Slack, but mine has the ability to deny channel invites as well. It also doesn't allow users already in the channel to request to join it (which just produces unnecessary messages).
### Member Greeter
When someone joins my channel, the bot welcomes them publicly, adds them to my user group so I can ping them, and sends them an ephemeral ("only visible to you") message with a link to my rules and an "Opt out of pings" button that removes them from the group. It also says goodbye when someone leaves. This is configured under `memberGreeter` (`channel`, `pingGroup`, and `rulesUrl`); the ping group and rules link can each be `null`, and leaving the section out or setting it to `null` disables the feature.
### Slack ID Replies
If anyone sends a message containing "slack id", the bot replies with their Slack user ID. This is on by default, and can be turned off with `slackIdReplies: false` in the config.
### Cheese Reactions
The bot adds the `:let-us-cheese:` reaction to any message containing "cheese" (any case, including words like "cheeseburger") in channels it has joined. The emoji name is set with `cheeseReaction` in the config (no colons), the emoji must exist in the workspace, and setting it to `null` turns the feature off. It is on by default.
### Heartbeat
If the `UPPIES_PUSH_URL` environment variable is set, the bot requests that URL once at startup and then every 60 seconds, so an uptime monitor can tell when it stops responding. In Socket Mode it only does so while the Slack connection is up, so the monitor also notices when the bot is running but has lost Slack.
## Usage
Right now, you can use the bot in [#novabot-playground](https://hackclub.enterprise.slack.com/archives/C0ADSBWENAY) if you are in the Hack Club Slack.
### Self-Hosting
Some steps on how to self host the bot!
1. Set up an app on [Slack's API portal](https://api.slack.com/apps). You can use the manifest in [`slack-manifest.json`](https://raw.githubusercontent.com/gnahiak2/nivey-slack/refs/heads/main/slack-manifest.json), feel free to change it as you wish. If you already have the bot installed, update the app's bot scopes and events from the manifest, reinstall it, and make sure your workspace lets the bot edit user groups.
2. Decide if you want to use Socket Mode. It means you don't need to open a port, but it's slower and generally not recommended for production. The manifest currently has it enabled by default, though. Without Socket Mode, set the request URLs in Slack to `https://<your domain>/slack/nivey/events`.
3. Deploy the app, following the instructions below for your platform choice. Then, skip down to step 4. Make sure you replace the placeholders with the appropriate values from the Slack API portal.
#### With Docker Compose
1. Clone this repository with `git clone https://github.com/gnahiak2/nivey-slack` and enter the directory.
2. Copy `.env.example` to `.env` and fill it in with the appropriate values from the Slack API portal.
3. Run `docker compose up -d --build` to build and start the bot.
4. Edit `config/config.json` to match your details (this should automatically generate when you start the bot for the first time), then run `docker compose restart` to apply the changes.
#### With `docker run`
Build the image locally first:
```bash
docker build -t nivey-slack .
```
Run this command in your terminal if you are using Socket Mode (filling in the empty spaces):
```bash
docker run -d \
  --name nivey-slack \
  -e SLACK_BOT_TOKEN="" \
  -e SLACK_APP_TOKEN="" \
  -e SOCKET_MODE=true \
  -v "$(pwd)/config:/config" \
  --restart unless-stopped \
  nivey-slack
```
Alternatively, run this command if you are not using Socket Mode (once again, filling in the empty spaces):
```bash
docker run -d \
  --name nivey-slack \
  -e SLACK_BOT_TOKEN="" \
  -e SLACK_SIGNING_SECRET="" \
  -e SOCKET_MODE=false \
  -p 3000:3000 \
  -v "$(pwd)/config:/config" \
  --restart unless-stopped \
  nivey-slack
```
You can also optionally set `UPPIES_PUSH_URL` to a URL the bot will request every 60 seconds for uptime monitoring (add `-e UPPIES_PUSH_URL=""` to your `docker run` command above, filling in the URL).
4. Edit the config file to match your details. This should automatically generate when you start the bot for the first time.

## License
This project is licensed under the [MIT License](LICENSE). It is forked from [novabot-slack](https://github.com/aelithron/novabot-slack) by Nova.
