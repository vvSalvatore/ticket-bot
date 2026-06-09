# Draw Bot Dashboard - PRD

## Problem Statement (original)
استضافة بوتات ديسكورد كاملة بجميع اللغات. كلاود سيفنق لاستضافة بوتاتي. تصميم أسود/كحلي داكن أسطوري. اسمه "Draw Bot Dashboard". خذ فكرة من orihost.com و wispbyte. **الاستضافة حقيقية 100%**، تسجيل دخول بإيميل/سر + دسكورد (لاحقاً)، باقات Free/Basic/Premium/VIP/North Friends (سر: "North").

## Architecture
- **Backend:** FastAPI + MongoDB (motor) + bcrypt + JWT
- **Bot Runtime:** Real subprocess.Popen execution (Python + Node.js installed), per-user isolated storage `/app/bot_storage/{uid}/{bid}/`
- **Frontend:** React + Tailwind + framer-motion + recharts + react-icons + lucide-react
- **Theme:** Pure black + dark navy, RTL, Cairo/Outfit/IBM Plex Sans Arabic + JetBrains Mono

## Implemented (Phase 1 - MVP)
- ✅ Auth: email/password JWT (register, login, logout, /me), httpOnly cookie + Bearer fallback
- ✅ Plans: 5 tiers including password-protected North Friends
- ✅ Bot CRUD with plan-based max_bots limits
- ✅ Real bot execution (start/stop/restart) via subprocess with PID tracking, process groups
- ✅ Live logs (file tail, polled every 2.5s)
- ✅ Live stats (CPU/RAM/uptime/PID) via psutil
- ✅ File Manager: list, read, write, upload (zip auto-extract), delete, create new file
- ✅ Install deps: pip install / npm install with output piped to logs
- ✅ Landing page with hero, features bento grid, pricing, language showcase
- ✅ Dashboard with stat cards, plan banner, bot grid
- ✅ Bot detail page: Console + Files (editor) + Settings + Stats (recharts)
- ✅ Protected routes, RTL, beautiful glassmorphism dark theme

## P1 Backlog (next iterations)
- Discord OAuth login
- Stripe payments for paid plans
- WebSocket logs (replace polling)
- Code editor with syntax highlighting (Monaco)
- Auto-restart on crash
- Resource limits enforcement (cgroups)
- Backups / snapshots
- Bot scheduling / cron

## P2 Backlog
- Multi-region selection
- Custom domains
- Discord server linking
- Team collaboration
