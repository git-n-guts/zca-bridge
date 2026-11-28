/**
 * Typed HTTP errors from the two Chatwoot APIs the bridge talks to.
 *
 * The distinction matters: a 404 from the PUBLIC INBOX API means "this conversation id no longer
 * exists for this contact_inbox" (safe to recreate). A 404 from the APPLICATION API almost always
 * means "this account/conversation pair is not visible with this token" — typically a wrong
 * account id (e.g. the inbox id pasted into `chatwoot_account_id`). Treating the latter as
 * "conversation gone" makes every retry create a brand-new empty conversation, which floods the
 * inbox with duplicate threads for a single contact.
 */
export type ChatwootApi = "public_inbox" | "application";

export class ChatwootHttpError extends Error {
  constructor(
    readonly api: ChatwootApi,
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ChatwootHttpError";
  }
}

/**
 * True only when the cached conversation id is genuinely dead from the public inbox API's point of
 * view — the single case where recreating the conversation is the right recovery.
 */
export function isConversationGoneError(err: unknown): boolean {
  return err instanceof ChatwootHttpError && err.api === "public_inbox" && err.status === 404;
}

/** Config-error hint for Application API 404s (account id / token mismatch, not a dead conversation). */
export function isApplicationApiNotFound(err: unknown): boolean {
  return err instanceof ChatwootHttpError && err.api === "application" && err.status === 404;
}
