import { CONFIGURED_WS_URL, resolveWsUrl } from '../../config/runtimeFeatures';
import { AttackPhase, ChatMessage, RemotePlayerMeta, SectId } from '../types';

export interface NetworkCallbacks {
  onStatus: (connected: boolean, room: string, players: RemotePlayerMeta[]) => void;
  onChat: (msg: ChatMessage) => void;
  onRemoteHit?: (payload: { attackerId: string; targetId: string; damage: number; knockAngle: number }) => void;
  onRemoteAction?: (payload: { id: string; action: 'slash' | 'skill' | 'parry'; facing: number; comboStep: number }) => void;
  onError?: (message: string) => void;
}

export function computeReconnectDelayMs(attempt: number): number {
  const safeAttempt = Math.max(0, Math.min(6, Math.floor(attempt)));
  return Math.min(20_000, 1500 * 2 ** safeAttempt);
}

/**
 * Reconnecting WebSocket client connected to our Express + ws server (/ws).
 * Uses event-driven delta updates with zero faked multiplayer.
 */
export class JianghuNetworkClient {
  private ws: WebSocket | null = null;
  private room = '';
  private selfId = '';
  private selfName = '执剑侠客';
  private selfSect: SectId = 'huashan';
  private connected = false;
  private shouldReconnect = false;
  private reconnectAttempt = 0;
  private reconnectTimer: number | null = null;
  private lastSendAt = 0;
  private cb: NetworkCallbacks;

  constructor(cb: NetworkCallbacks) {
    this.cb = cb;
  }

  getClientId(): string {
    return this.selfId;
  }

  isConnected(): boolean {
    return this.connected;
  }

  connect(room: string, name: string, sectId: SectId): void {
    this.room = room.trim() || 'huashan-1';
    this.selfName = name.trim() || '执剑侠客';
    this.selfSect = sectId;
    this.shouldReconnect = true;
    this.reconnectAttempt = 0;
    this.openSocket();
  }

  private openSocket(): void {
    this.cleanupSocket();
    if (typeof window === 'undefined') return;
    const url = resolveWsUrl(CONFIGURED_WS_URL, window.location.protocol, window.location.host);

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.addEventListener('open', () => {
        this.connected = true;
        ws.send(
          JSON.stringify({
            type: 'room:join',
            room: this.room,
            name: this.selfName,
            sectId: this.selfSect,
          })
        );
      });

      ws.addEventListener('message', (ev) => {
        this.handleMessage(String(ev.data));
      });

      ws.addEventListener('close', () => {
        this.connected = false;
        this.cb.onStatus(false, this.room, []);
        if (this.shouldReconnect) {
          const delay = computeReconnectDelayMs(this.reconnectAttempt);
          this.reconnectAttempt += 1;
          this.reconnectTimer = window.setTimeout(() => this.openSocket(), delay);
        }
      });

      ws.addEventListener('error', () => {
        // Close handler manages clean state & reconnect
      });
    } catch {
      this.connected = false;
      this.cb.onStatus(false, this.room, []);
    }
  }

  private handleMessage(raw: string): void {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return;
    }

    const type = msg.type;
    if (type === 'room:welcome') {
      this.reconnectAttempt = 0;
      this.selfId = String(msg.id ?? '');
      const players = Array.isArray(msg.players) ? (msg.players as RemotePlayerMeta[]) : [];
      this.cb.onStatus(true, String(msg.room ?? this.room), players);
    } else if (type === 'room:error') {
      const message = String(msg.message ?? '无法加入房间，请稍后再试。');
      this.shouldReconnect = false;
      this.cb.onError?.(message);
      this.cb.onChat({
        id: `sys_err_${Date.now()}`,
        sender: '江湖传书',
        text: message,
        timestamp: Date.now(),
        isSystem: true,
      });
    } else if (type === 'room:state') {
      const players = Array.isArray(msg.players) ? (msg.players as RemotePlayerMeta[]) : [];
      this.cb.onStatus(true, String(msg.room ?? this.room), players);
    } else if (type === 'chat:message') {
      this.cb.onChat({
        id: String(msg.id ?? Date.now()),
        sender: String(msg.sender ?? '江湖侠客'),
        text: String(msg.text ?? ''),
        timestamp: Number(msg.timestamp ?? Date.now()),
        isSystem: Boolean(msg.isSystem),
      });
    } else if (type === 'combat:action') {
      this.cb.onRemoteAction?.({
        id: String(msg.id ?? ''),
        action: msg.action as 'slash' | 'skill' | 'parry',
        facing: Number(msg.facing ?? 0),
        comboStep: Number(msg.comboStep ?? 1),
      });
    } else if (type === 'combat:hit') {
      this.cb.onRemoteHit?.({
        attackerId: String(msg.attackerId ?? ''),
        targetId: String(msg.targetId ?? ''),
        damage: Number(msg.damage ?? 0),
        knockAngle: Number(msg.knockAngle ?? 0),
      });
    }
  }

  sendState(state: {
    x: number;
    y: number;
    facing: number;
    hp: number;
    maxHp: number;
    phase: AttackPhase;
    comboStep: number;
    sectId: SectId;
  }): void {
    if (!this.connected || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const now = performance.now();
    if (now - this.lastSendAt < 50) return; // 20 Hz delta sync
    this.lastSendAt = now;
    this.ws.send(JSON.stringify({ type: 'player:move', ...state }));
  }

  sendAction(action: 'slash' | 'skill' | 'parry', facing: number, comboStep: number): void {
    if (!this.connected || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'combat:action', action, facing, comboStep }));
  }

  sendHit(targetId: string, damage: number, knockAngle: number): void {
    if (!this.connected || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'combat:hit', targetId, damage, knockAngle }));
  }

  sendChat(text: string): void {
    const clean = text.trim();
    if (!clean || !this.connected || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: 'chat:send', text: clean.slice(0, 80) }));
  }

  disconnect(): void {
    this.shouldReconnect = false;
    this.cleanupSocket();
    this.connected = false;
    this.cb.onStatus(false, '', []);
  }

  private cleanupSocket(): void {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }
}
