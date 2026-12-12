import { describe, expect, it } from 'vitest';
import { loadNotifications, markAllRead, pushNotification, unreadCount } from './notify';

describe('central de notificações (modo local)', () => {
  it('começa vazia no servidor', () => {
    expect(loadNotifications()).toEqual([]);
    expect(unreadCount()).toBe(0);
  });
  it('push e leitura funcionam sem quebrar no node', () => {
    pushNotification({ kind: 'test', title: 'x' });
    markAllRead();
    expect(loadNotifications()).toEqual([]);
  });
});
