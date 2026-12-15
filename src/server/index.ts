import { routePartykitRequest } from "partyserver";
import { CODE_PATTERN } from "../shared/types";

export { Room } from "./room";

export default {
  async fetch(request, env) {
    const res = await routePartykitRequest(request, env, {
      onBeforeConnect: (_req, lobby) => {
        if (!CODE_PATTERN.test(lobby.name)) return new Response("Bad room code", { status: 400 });
      },
    });
    return res ?? new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
