import type { App, types } from "@slack/bolt";
import type * as z from "zod";
import type { Config } from "./utils/config.js";

let groupUpdateQueue: Promise<void> = Promise.resolve();

function enqueueGroupUpdate<T>(task: () => Promise<T>): Promise<T> {
  const result = groupUpdateQueue.then(task);
  groupUpdateQueue = result.then(() => undefined, () => undefined);
  return result;
}

async function listPingGroupUsers(client: App["client"], usergroup: string): Promise<string[]> {
  const response = await client.usergroups.users.list({ usergroup });
  const users = response?.users;
  if (response?.ok === false || !Array.isArray(users)) {
    throw new Error(`couldn't list users in user group ${usergroup} (${response?.error ?? "no users array returned"})`);
  }
  return [...users];
}

async function addUserToPingGroup(client: App["client"], usergroup: string, userId: string): Promise<void> {
  const users = await listPingGroupUsers(client, usergroup);
  if (users.includes(userId)) return;
  users.push(userId);
  const response = await client.usergroups.users.update({ usergroup, users: users.join(",") });
  if (response?.ok === false) {
    throw new Error(`couldn't update user group ${usergroup} (${response?.error ?? "unknown error"})`);
  }
}

async function removeUserFromPingGroup(client: App["client"], usergroup: string, userId: string): Promise<void> {
  const users = await listPingGroupUsers(client, usergroup);
  if (!users.includes(userId)) return;
  const remainingUsers = users.filter((id) => id !== userId);
  const response = await client.usergroups.users.update({ usergroup, users: remainingUsers.join(",") });
  if (response?.ok === false) {
    throw new Error(`couldn't update user group ${usergroup} (${response?.error ?? "unknown error"})`);
  }
}

export default function registerMemberHandlers(app: App, config: z.infer<typeof Config>): void {
  const memberGreeter = config.memberGreeter;
  if (!memberGreeter) return;
  const { channel, pingGroup, rulesUrl } = memberGreeter;

  app.event("member_joined_channel", async ({ event, client, say }) => {
    if (event.channel !== channel) return;
    const userId = event.user;
    await say(`Everyone welcome <@${userId}> to <#${channel}>! OI <@${config.owner.userID}> GET OVER HERE`);
    let added = false;
    if (pingGroup) {
      const groupId = pingGroup;
      try {
        await enqueueGroupUpdate(() => addUserToPingGroup(client, groupId, userId));
        app.logger.info(`Added user ${userId} to group ${groupId}`);
        added = true;
      } catch (e) {
        app.logger.error(`Error handling channel join: ${e}`);
      }
    }
    let welcomeText = `Hi <@${userId}>! Welcome to <#${channel}>! This is where I do a lot of random stuff and whatnot. Fair warning, there will be a LOT of @channel pings.`;
    if (rulesUrl) welcomeText += ` Please do read the rules here: <${rulesUrl}>`;
    const blocks: types.KnownBlock[] = [
      { type: "section", text: { type: "mrkdwn", text: welcomeText } }
    ];
    if (pingGroup) {
      blocks.push({
        type: "actions",
        elements: [
          {
            type: "button",
            text: { type: "plain_text", text: "Opt out of pings" },
            style: "danger",
            action_id: "opt_out_pings",
            value: pingGroup
          }
        ]
      });
    }
    await client.chat.postEphemeral({
      channel,
      user: userId,
      text: added ? "Welcome! You've been added to the pinggroup." : "Welcome!",
      blocks
    });
  });

  app.action("opt_out_pings", async ({ ack, body, client, respond }) => {
    await ack();
    const userId = body.user.id;
    const groupId = config.memberGreeter?.pingGroup;
    if (!groupId) {
      app.logger.error("Error handling opt out: no ping group is configured!");
      await respond({ text: "⚠️ Failed to remove you from the group. Please contact an admin.", replace_original: false });
      return;
    }
    try {
      await enqueueGroupUpdate(() => removeUserFromPingGroup(client, groupId, userId));
      app.logger.info(`Removed user ${userId} from group ${groupId}`);
      await respond({ text: "You have successfully opted out of pings and been removed from the group.", replace_original: true });
    } catch (e) {
      app.logger.error(`Error handling opt out: ${e}`);
      await respond({ text: "⚠️ Failed to remove you from the group. Please contact an admin.", replace_original: false });
    }
  });

  app.event("member_left_channel", async ({ event, say }) => {
    if (event.channel !== channel) return;
    await say(`Bye <@${event.user}>! It was nice having you in <#${channel}>!`);
  });
}
