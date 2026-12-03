// Mounts the assistant inside the existing page. Load it with:
//   <script type="module" src="site.js"></script>
// The page needs the mount markup in index.html's assistant section.
import { ChatFollow } from "./chat-follow.js";

/**
 * Boots the browser runtime in the page's assistant section.
 *
 * GrantRadar has no irreversible actions and calls no partner sites, so the runtime's
 * own confirmation and consent handling applies unchanged.
 */
export class AssistantMount {
  /** The first chat message once the visitor has a key: what the assistant can do here. */
  static GREETING = "I can walk you through the open cash competitions, bounties, grants and freelance gigs on this board, filter them by skill or deadline, and manage your watchlist. I cannot apply to anything for you.";

  /**
   * Boot the runtime and report the result in the status line.
   *
   * :return: The runtime engine, or null when boot failed.
   */
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      ChatFollow.start(document.querySelector("#agent-app"));
      const needsKey = !booted.engine.mockLLM
        && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      status.textContent = needsKey
        ? "Assistant needs your AI provider key. Add it in AI model settings below."
        : "Assistant connected to this page.";
      if (!needsKey) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      status.textContent = "The assistant could not load. You can still use the page directly.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /** Replace the runtime's general first chat message with GREETING. */
  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
    }
  }
}

// Boot only in a browser. Node tests import this file without one.
if (typeof window !== "undefined") {
  await AssistantMount.start();
}
