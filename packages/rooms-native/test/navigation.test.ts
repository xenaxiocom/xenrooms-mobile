// Step 151 C: the stack's conversation header.
import { describe, expect, it } from 'vitest';
import { roomTitle } from '../src/navigation/title';

const rooms = new Map([
  ['!c', { id: '!c', kind: 'channel', name: 'allgemein' }],
  ['!d', { id: '!d', kind: 'dm', name: 'Jonas Weber' }],
]) as unknown as Map<string, import('../src/matrix/client').Room>;
const client = { rooms, roomName: (r: { name: string }) => r.name };

describe('Rooms stack', () => {
  it('names a channel with "#", a direct conversation by the person, an unknown room not at all', () => {
    expect(roomTitle(client, '!c')).toBe('# allgemein');
    expect(roomTitle(client, '!d')).toBe('Jonas Weber');
    expect(roomTitle(client, '!x')).toBeNull();
  });
});
