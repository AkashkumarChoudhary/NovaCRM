import { describe, it, expect } from 'vitest';
import { presence } from './presence';

describe('presence (memory)', () => {
  it('tracks connect/disconnect with socket counts', async () => {
    await presence.connect('u1', 'socket-a');
    await presence.connect('u1', 'socket-b');
    expect(await presence.isOnline('u1')).toBe(true);
    await presence.disconnect('u1', 'socket-a');
    expect(await presence.isOnline('u1')).toBe(true); // still has socket-b
    const wentOffline = await presence.disconnect('u1', 'socket-b');
    expect(wentOffline).toBe(true);
    expect(await presence.isOnline('u1')).toBe(false);
  });
});
