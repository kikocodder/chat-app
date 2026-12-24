import { Router } from "express";
import path from "path";
import fs from "fs";
import multer from "multer";
import { prisma } from "../lib/prisma";
import { calculateChatStreak } from "../lib/streak";
import { requireAuth, AuthRequest } from "../middleware/auth";

const router = Router();

const uploadDir = path.join(process.cwd(), process.env.UPLOAD_DIR || "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const authReq = req as AuthRequest;
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `${authReq.user!.userId}-${Date.now()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed"));
    }
    cb(null, true);
  },
});

// List / search users (excluding self)
router.get("/", requireAuth, async (req: AuthRequest, res) => {
  const me = req.user!.userId;
  const q = (req.query.q as string | undefined)?.trim();
  const [users, messages] = await Promise.all([
    prisma.user.findMany({
      where: {
        id: { not: me },
        ...(q ? { username: { contains: q, mode: "insensitive" } } : {}),
      },
      select: {
        id: true,
        username: true,
        avatarUrl: true,
        isOnline: true,
        lastSeen: true,
        bio: true,
      },
      orderBy: { username: "asc" },
      take: 50,
    }),
    prisma.message.findMany({
      where: {
        OR: [{ senderId: me }, { receiverId: me }],
      },
      select: {
        senderId: true,
        receiverId: true,
        createdAt: true,
      },
    }),
  ]);

  const datesByPeer = new Map<string, Date[]>();
  for (const m of messages) {
    const peerId = m.senderId === me ? m.receiverId : m.senderId;
    let list = datesByPeer.get(peerId);
    if (!list) {
      list = [];
      datesByPeer.set(peerId, list);
    }
    list.push(m.createdAt);
  }

  const now = new Date();
  const result = users.map((u) => {
    const { streak, activeToday } = calculateChatStreak(datesByPeer.get(u.id) ?? [], now);
    return { ...u, streak, activeToday };
  });

  res.json(result);
});

router.get("/:id", requireAuth, async (req: AuthRequest, res) => {
  const me = req.user!.userId;
  const otherId = req.params.id;
  const user = await prisma.user.findUnique({
    where: { id: otherId },
    select: {
      id: true,
      username: true,
      avatarUrl: true,
      isOnline: true,
      lastSeen: true,
      bio: true,
    },
  });
  if (!user) return res.status(404).json({ error: "User not found" });

  const messages = await prisma.message.findMany({
    where: {
      OR: [
        { senderId: me, receiverId: otherId },
        { senderId: otherId, receiverId: me },
      ],
    },
    select: { createdAt: true },
  });
  const { streak, activeToday } = calculateChatStreak(messages.map((m) => m.createdAt));

  res.json({ ...user, streak, activeToday });
});

router.patch("/me", requireAuth, async (req: AuthRequest, res) => {
  const { username, bio } = req.body as { username?: string; bio?: string };
  const data: { username?: string; bio?: string } = {};
  if (username) data.username = username;
  if (bio !== undefined) data.bio = bio;

  try {
    const updated = await prisma.user.update({
      where: { id: req.user!.userId },
      data,
      select: { id: true, username: true, avatarUrl: true, bio: true },
    });
    res.json(updated);
  } catch {
    res.status(409).json({ error: "Username already taken" });
  }
});

router.post("/me/avatar", requireAuth, upload.single("avatar"), async (req: AuthRequest, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const avatarUrl = `/uploads/${req.file.filename}`;
  const updated = await prisma.user.update({
    where: { id: req.user!.userId },
    data: { avatarUrl },
    select: { id: true, username: true, avatarUrl: true, bio: true },
  });
  res.json(updated);
});

export default router;
