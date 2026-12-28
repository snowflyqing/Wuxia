import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';
import JSZip from 'jszip';

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

type SectId = 'huashan' | 'wudang' | 'gaibang' | 'emei';

interface RoomMember {
  id: string;
  name: string;
  sectId: SectId;
  x: number;
  y: number;
  facing: number;
  hp: number;
  maxHp: number;
  phase: string;
  comboStep: number;
  ws: WebSocket;
  isAlive: boolean;
  windowStart: number;
  msgCount: number;
  lastChatMs: number;
  lastHitMs: number;
}

interface RoomState {
  id: string;
  members: Map<string, RoomMember>;
}

const VALID_SECTS = new Set<SectId>(['huashan', 'wudang', 'gaibang', 'emei']);
const MAX_ROOMS = 200;
const MAX_PLAYERS_PER_ROOM = 12;
const MAX_WS_PAYLOAD_BYTES = 8 * 1024;
const HEARTBEAT_INTERVAL_MS = 25_000;
const RATE_WINDOW_MS = 1000;
const MAX_MSGS_PER_WINDOW = 40;
const CHAT_COOLDOWN_MS = 800;
const HIT_COOLDOWN_MS = 180;
const rooms = new Map<string, RoomState>();

function clampNum(val: unknown, fallback: number, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeRoomId(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  const cleaned = s.replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]/g, '').slice(0, 20);
  return cleaned || 'huashan-1';
}

function sanitizeName(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  return s.slice(0, 14) || '江湖侠客';
}

function serializeRoomMembers(room: RoomState) {
  return Array.from(room.members.values()).map((m) => ({
    id: m.id,
    name: m.name,
    sectId: m.sectId,
    x: m.x,
    y: m.y,
    facing: m.facing,
    hp: m.hp,
    maxHp: m.maxHp,
    phase: m.phase,
    comboStep: m.comboStep,
  }));
}

function broadcast(room: RoomState, payload: Record<string, unknown>, excludeId?: string) {
  const raw = JSON.stringify(payload);
  for (const [id, member] of room.members) {
    if (excludeId && id === excludeId) continue;
    if (member.ws.readyState === WebSocket.OPEN) {
      member.ws.send(raw);
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      rooms: rooms.size,
      players: Array.from(rooms.values()).reduce((sum, r) => sum + r.members.size, 0),
    });
  });

  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.values()).map((r) => ({
      id: r.id,
      count: r.members.size,
    }));
    res.json({ rooms: list });
  });

  // Explicit allowlist for source bundle export (excludes secrets, .env, node_modules, .git).
  const EXPORT_ROOT_FILES = [
    'package.json',
    'tsconfig.json',
    'vite.config.ts',
    'index.html',
    'server.ts',
    'metadata.json',
    '.env.example',
    'firebase-applet-config.json',
  ];

  const EXPORT_SKIP_NAMES = new Set([
    'node_modules',
    '.git',
    '.playwright-cli',
    '.aistudio',
    '.env',
    '.env.local',
    'dist',
  ]);

  function addDirToZip(zip: JSZip, baseRoot: string, relDir: string) {
    const fullDir = path.resolve(baseRoot, relDir);
    if (!fullDir.startsWith(baseRoot + path.sep) || !fs.existsSync(fullDir)) return;
    const entries = fs.readdirSync(fullDir, { withFileTypes: true });
    for (const entry of entries) {
      if (EXPORT_SKIP_NAMES.has(entry.name) || entry.name.startsWith('.env')) continue;
      if (entry.isSymbolicLink()) continue;
      const entryRel = path.posix.join(relDir.replace(/\\/g, '/'), entry.name);
      const entryFull = path.resolve(baseRoot, entryRel);
      if (!entryFull.startsWith(baseRoot + path.sep)) continue;
      if (entry.isDirectory()) {
        addDirToZip(zip, baseRoot, entryRel);
      } else if (entry.isFile()) {
        zip.file(entryRel, fs.readFileSync(entryFull));
      }
    }
  }

  async function verifyGoogleBearerToken(authHeader: string | undefined): Promise<boolean> {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token || token.length < 16 || token.length > 4096) return false;
    try {
      const checkRes = await fetch(
        'https://www.googleapis.com/drive/v3/files?pageSize=1&fields=files(id)',
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      return checkRes.ok;
    } catch {
      return false;
    }
  }

  app.get('/api/export/project-zip', async (req, res) => {
    const authorized = await verifyGoogleBearerToken(req.headers.authorization);
    if (!authorized) {
      res.status(401).json({ error: '请先登录 Google 账号并授权 Google Drive 后再打包下载。' });
      return;
    }

    try {
      const rootDir = path.resolve(process.cwd());
      const zip = new JSZip();
      let fileCount = 0;

      for (const fileName of EXPORT_ROOT_FILES) {
        const resolved = path.resolve(rootDir, fileName);
        if (!resolved.startsWith(rootDir + path.sep)) continue;
        if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
          zip.file(fileName, fs.readFileSync(resolved));
          fileCount++;
        }
      }

      if (fs.existsSync(path.resolve(rootDir, 'src'))) {
        addDirToZip(zip, rootDir, 'src');
        fileCount++;
      } else if (fs.existsSync(path.resolve(rootDir, 'dist'))) {
        addDirToZip(zip, rootDir, 'dist');
        fileCount++;
      }

      if (fileCount === 0) {
        res.status(404).json({ error: '未找到可导出的游戏文件。' });
        return;
      }

      const readme = [
        '# 剑影江湖录 · Blade Shadow — 本地试玩说明',
        '',
        '## 运行方式（需 Node.js 20+）',
        '',
        '1. 解压本压缩包到任意文件夹。',
        '2. 在该文件夹打开终端，执行：',
        '   ```bash',
        '   npm install',
        '   npm run dev',
        '   ```',
        '3. 浏览器打开：`http://localhost:3000` 即可开始游玩！',
        '',
        '## 常用快捷键',
        '- `WASD` / 方向键：移动',
        '- `J` / 鼠标左键：四段连击',
        '- `K` / 鼠标右键：门派绝学',
        '- `L` / `Shift`：招架弹反',
        '- `空格`：轻功身法',
        '- `E`：参悟奇遇石碑',
        '- `B`：行囊与装备（穿戴、分解、锻造秘宝）',
        '- `M`：经脉修炼',
        '- `Q`：剧情任务',
        '- `O`：联机切磋',
        '- `X`：MOD 工坊',
        '- `U`：Google 云端硬盘备份',
        '- `V`：静音开关 · `Esc`：暂停',
        '',
        '备注：本导出包不包含 `.env` 私密配置与 `node_modules`。',
        '',
      ].join('\n');
      zip.file('试玩说明.md', readme);

      const buffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });

      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const utf8Name = `剑影江湖录_${stamp}.zip`;
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="blade-shadow-${stamp}.zip"; filename*=UTF-8''${encodeURIComponent(utf8Name)}`
      );
      res.send(buffer);
    } catch (err) {
      console.error('Export project zip failed:', err);
      res.status(500).json({ error: '打包游戏文件时出错，请稍后再试。' });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: MAX_WS_PAYLOAD_BYTES,
  });

  server.on('upgrade', (request, socket, head) => {
    try {
      const host = request.headers.host || 'localhost:3000';
      const { pathname } = new URL(request.url || '/', `http://${host}`);
      if (pathname === '/ws') {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
      }
    } catch {
      socket.destroy();
    }
  });

  let nextClientSeq = 1;

  const heartbeatTimer = setInterval(() => {
    for (const room of rooms.values()) {
      for (const member of room.members.values()) {
        if (!member.isAlive) {
          member.ws.terminate();
          continue;
        }
        member.isAlive = false;
        if (member.ws.readyState === WebSocket.OPEN) {
          member.ws.ping();
        }
      }
    }
  }, HEARTBEAT_INTERVAL_MS);

  server.on('close', () => {
    clearInterval(heartbeatTimer);
  });

  wss.on('connection', (ws) => {
    const clientId = `wuxia_${Date.now()}_${nextClientSeq++}`;
    let currentRoom: RoomState | null = null;
    let currentMember: RoomMember | null = null;
    let windowStart = Date.now();
    let msgCount = 0;

    ws.on('pong', () => {
      if (currentMember) currentMember.isAlive = true;
    });

    const leaveCurrentRoom = () => {
      if (!currentRoom || !currentMember) return;
      currentRoom.members.delete(clientId);
      broadcast(currentRoom, {
        type: 'chat:message',
        id: `sys_${Date.now()}`,
        sender: '江湖传书',
        text: `${currentMember.name} 抱拳离去。`,
        timestamp: Date.now(),
        isSystem: true,
      });
      if (currentRoom.members.size === 0) {
        rooms.delete(currentRoom.id);
      } else {
        broadcast(currentRoom, {
          type: 'room:state',
          room: currentRoom.id,
          players: serializeRoomMembers(currentRoom),
        });
      }
      currentRoom = null;
      currentMember = null;
    };

    ws.on('message', (data) => {
      const now = Date.now();
      if (now - windowStart >= RATE_WINDOW_MS) {
        windowStart = now;
        msgCount = 0;
      }
      msgCount += 1;
      if (msgCount > MAX_MSGS_PER_WINDOW) {
        return;
      }

      if (currentMember) {
        currentMember.isAlive = true;
      }

      let msg: Record<string, unknown>;
      try {
        const parsed = JSON.parse(String(data));
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
        msg = parsed as Record<string, unknown>;
      } catch {
        return;
      }

      const type = msg.type;
      if (type === 'room:join') {
        leaveCurrentRoom();
        const roomId = sanitizeRoomId(msg.room);
        const name = sanitizeName(msg.name);
        const rawSect = String(msg.sectId ?? 'huashan') as SectId;
        const sectId: SectId = VALID_SECTS.has(rawSect) ? rawSect : 'huashan';

        let room = rooms.get(roomId);
        if (!room) {
          if (rooms.size >= MAX_ROOMS) {
            ws.send(JSON.stringify({ type: 'room:error', message: '比武房间已满，请稍后再试。' }));
            return;
          }
          room = { id: roomId, members: new Map() };
          rooms.set(roomId, room);
        } else if (room.members.size >= MAX_PLAYERS_PER_ROOM) {
          ws.send(JSON.stringify({ type: 'room:error', message: '该房间人数已达上限（12人）。' }));
          return;
        }

        const spawnOffset = (room.members.size % 6) * 58;
        const member: RoomMember = {
          id: clientId,
          name,
          sectId,
          x: 680 + spawnOffset,
          y: 490 + ((room.members.size % 2 === 0 ? -1 : 1) * 40),
          facing: 0,
          hp: 120,
          maxHp: 120,
          phase: 'idle',
          comboStep: 0,
          ws,
          isAlive: true,
          windowStart: now,
          msgCount: 0,
          lastChatMs: 0,
          lastHitMs: 0,
        };
        room.members.set(clientId, member);
        currentRoom = room;
        currentMember = member;

        ws.send(
          JSON.stringify({
            type: 'room:welcome',
            id: clientId,
            room: room.id,
            players: serializeRoomMembers(room),
          })
        );

        broadcast(room, {
          type: 'room:state',
          room: room.id,
          players: serializeRoomMembers(room),
        });

        broadcast(room, {
          type: 'chat:message',
          id: `sys_${Date.now()}`,
          sender: '江湖传书',
          text: `${name} 踏入「${room.id}」比武台。`,
          timestamp: Date.now(),
          isSystem: true,
        });
      } else if (type === 'player:move' && currentRoom && currentMember) {
        currentMember.x = clampNum(msg.x, currentMember.x, 0, 2400);
        currentMember.y = clampNum(msg.y, currentMember.y, 0, 1600);
        currentMember.facing = clampNum(msg.facing, currentMember.facing, -Math.PI * 2, Math.PI * 2);
        currentMember.maxHp = clampNum(msg.maxHp, currentMember.maxHp, 1, 9999);
        currentMember.hp = clampNum(msg.hp, currentMember.hp, 0, currentMember.maxHp);
        currentMember.phase = typeof msg.phase === 'string' ? msg.phase.slice(0, 12) : 'idle';
        currentMember.comboStep = clampNum(msg.comboStep, 0, 0, 4);
        const rawSect = String(msg.sectId ?? currentMember.sectId) as SectId;
        if (VALID_SECTS.has(rawSect)) currentMember.sectId = rawSect;

        broadcast(
          currentRoom,
          {
            type: 'room:state',
            room: currentRoom.id,
            players: serializeRoomMembers(currentRoom),
          },
          clientId
        );
      } else if (type === 'combat:action' && currentRoom && currentMember) {
        const action = msg.action;
        if (action === 'slash' || action === 'skill' || action === 'parry') {
          broadcast(
            currentRoom,
            {
              type: 'combat:action',
              id: clientId,
              action,
              facing: clampNum(msg.facing, 0, -Math.PI * 2, Math.PI * 2),
              comboStep: Math.round(clampNum(msg.comboStep, 1, 1, 4)),
            },
            clientId
          );
        }
      } else if (type === 'combat:hit' && currentRoom && currentMember) {
        if (now - currentMember.lastHitMs < HIT_COOLDOWN_MS) return;
        const targetId = typeof msg.targetId === 'string' ? msg.targetId : '';
        if (!targetId || targetId === clientId) return;
        const target = currentRoom.members.get(targetId);
        if (target) {
          currentMember.lastHitMs = now;
          const damage = Math.round(clampNum(msg.damage, 10, 1, 80));
          const knockAngle = clampNum(msg.knockAngle, 0, -Math.PI * 2, Math.PI * 2);
          broadcast(currentRoom, {
            type: 'combat:hit',
            attackerId: clientId,
            targetId,
            damage,
            knockAngle,
          });
        }
      } else if (type === 'chat:send' && currentRoom && currentMember) {
        if (now - currentMember.lastChatMs < CHAT_COOLDOWN_MS) return;
        const text = typeof msg.text === 'string' ? msg.text.trim().slice(0, 80) : '';
        if (!text) return;
        currentMember.lastChatMs = now;
        broadcast(currentRoom, {
          type: 'chat:message',
          id: `msg_${Date.now()}_${clientId}`,
          sender: currentMember.name,
          text,
          timestamp: Date.now(),
        });
      }
    });

    ws.on('close', leaveCurrentRoom);
    ws.on('error', leaveCurrentRoom);
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: {
          server,
          path: '/__vite_hmr',
        },
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`剑影江湖录 server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
