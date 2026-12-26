// Platform step 164: a message of an app that only this person sees (Slack's "ephemeral"),
// e.g. "this was not sent to the customer". Ported from the web client (xenaxiocom/webmail,
// lib/xenaxio/chat/notes.ts): it comes past the room (a to-device message) and lives only in
// memory — never counted as unread, not for colleagues. Differences: the phone shows the plain
// text, so of the blocks only the link buttons are kept, and it has no screen for a thread yet
// (R2), so a thread's notes stand in the conversation.
import type { RawEvent, Room } from "./client";
import type { TimelineRow } from "./view";

export const NOTE_TYPE = "com.xenaxio.app.ephemeral";
/** Older ones are not shown (they waited for a person who was away). */
export const NOTE_MAX_AGE_MS = 3600_000;
const MAX_PER_ROOM = 50;

export interface NoteLink {
  text: string;
  url: string;
}

export interface AppNote {
  id: string;
  roomId: string;
  threadRoot: string | null;
  sender: string;
  ts: number;
  body: string;
  links: NoteLink[];
}

const str = (v: unknown, max: number): string | null => (typeof v === "string" && v.length > 0 && v.length <= max ? v : null);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const list = (v: unknown, max: number): Record<string, unknown>[] => (Array.isArray(v) ? v.slice(0, max).map(obj) : []);

/** Bots of apps on this person's own server: the platform alone makes them, and the server sets the sender. */
function isOwnAppBot(sender: string, me: string): boolean {
  return /^@xenaxio\.app\.[0-9a-f]+:/.test(sender) && sender.slice(sender.indexOf(":")) === me.slice(me.indexOf(":"));
}

/** Only link buttons: the message is not on the server, so there is nothing to check a click against. */
function linksOf(message: Record<string, unknown>): NoteLink[] {
  const blocks = obj(message["com.xenaxio.blocks"]);
  if (blocks.v !== 1) return [];
  return list(blocks.blocks, 60)
    .filter((b) => b.type === "actions")
    .flatMap((b) => list(b.buttons, 25))
    .flatMap((b) => {
      const text = str(b.text, 75);
      const url = str(b.url, 3000);
      return text && url && /^https?:\/\/[^\s/]+\S*$/i.test(url) ? [{ text, url }] : [];
    });
}

/** The message, checked field by field; null when it is not one for `me` or too old. */
export function noteOf(ev: RawEvent, me: string, now: number): AppNote | null {
  if (ev.type !== NOTE_TYPE || typeof ev.sender !== "string" || !isOwnAppBot(ev.sender, me)) return null;
  const c = obj(ev.content);
  const message = obj(c.message);
  const id = str(c.id, 64);
  const roomId = str(c.room_id, 255);
  const body = str(message.body, 60_000);
  if (c.v !== 1 || !id || !roomId || !body || typeof c.ts !== "number" || !(now - c.ts < NOTE_MAX_AGE_MS)) return null;
  // A clock that is ahead must not keep it at the end for ever.
  return { id, roomId, threadRoot: str(c.thread_root, 255), sender: ev.sender, ts: Math.min(c.ts, now), body, links: linksOf(message) };
}

/** Keeps a note with its room, once. */
export function addNote(room: Pick<Room, "notes">, note: AppNote): void {
  if (room.notes.some((n) => n.id === note.id && n.sender === note.sender)) return;
  room.notes = [...room.notes, note].sort((a, b) => a.ts - b.ts).slice(-MAX_PER_ROOM);
}

/** The notes of a room that still show. */
export function notesFor(room: Pick<Room, "notes">, now: number): AppNote[] {
  return room.notes.filter((n) => now - n.ts < NOTE_MAX_AGE_MS);
}

export type NoteRow = TimelineRow | { kind: "note"; key: string; note: AppNote };

/** Puts the notes between the messages, each after the last message that is not younger. */
export function withNotes(rows: TimelineRow[], notes: AppNote[]): NoteRow[] {
  const out: NoteRow[] = [...rows];
  for (const note of notes) {
    let at = out.length;
    while (at > 0) {
      const row = out[at - 1]!;
      if (row.kind === "note" ? row.note.ts <= note.ts : row.kind === "message" && row.message.ts <= note.ts) break;
      at--;
    }
    out.splice(at, 0, { kind: "note", key: `note-${note.id}`, note });
    // The name shows again under a note.
    const next = out[at + 1];
    if (next?.kind === "message" && next.continued) out[at + 1] = { ...next, continued: false };
  }
  return out;
}
