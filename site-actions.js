// Registers GrantRadar's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
import { App } from "./script.js";

/**
 * Describes the site's operations as actions the agents can call.
 *
 * Each action wraps a function the page already uses, so the assistant and the manual
 * UI share one set of rules. The runtime validates arguments against inputSchema before
 * execute runs.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.watchAction());
    actions.register(SiteActions.unwatchAction());
  }

  /**
   * Describe the read action that returns the board and watchlist.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_radar_state",
      description: "Read the full opportunity board (names, kinds, prizes, deadlines, skills, statuses, official URLs), the current filters, the watchlist and its version, and the page's own notes on freshness, listing rules, privacy and contact. Call it before answering about any listing, deadline, prize or the watchlist, and again in each turn that needs it: the visitor can also use the page.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: SiteActions.readState,
    };
  }

  /**
   * Return a fresh copy of the page state.
   *
   * :return: The page state as plain JSON data.
   */
  static readState() {
    return App.page.getState();
  }

  /**
   * Describe the watch action.
   *
   * :return: The action definition.
   */
  static watchAction() {
    return {
      name: "add_to_watchlist",
      description: "Add one opportunity to the visitor's watchlist by its id from the board. Reversible: remove_from_watchlist undoes it. Read the board first to get the exact id.",
      effect: "write",
      inputSchema: {
        type: "object",
        properties: {
          id: { type: "string", description: "The opportunity id from the board, such as \"name-that-llm\"." },
        },
        required: ["id"],
        additionalProperties: false,
      },
      execute: SiteActions.watch,
    };
  }

  /**
   * Add to the watchlist through the page's own method.
   *
   * :param args: {id}.
   * :return: The page method's result.
   */
  static watch(args) {
    return App.page.addToWatchlist(args.id);
  }

  /**
   * Describe the unwatch action.
   *
   * :return: The action definition.
   */
  static unwatchAction() {
    return {
      name: "remove_from_watchlist",
      description: "Remove one opportunity from the visitor's watchlist by its id. Reversible: add_to_watchlist undoes it.",
      effect: "write",
      inputSchema: {
        type: "object",
        properties: {
          id: { type: "string", description: "The opportunity id from the board or watchlist." },
        },
        required: ["id"],
        additionalProperties: false,
      },
      execute: SiteActions.unwatch,
    };
  }

  /**
   * Remove from the watchlist through the page's own method.
   *
   * :param args: {id}.
   * :return: The page method's result.
   */
  static unwatch(args) {
    return App.page.removeFromWatchlist(args.id);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
export default SiteActions;
