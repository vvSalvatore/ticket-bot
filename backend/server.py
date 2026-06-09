from dotenv import load_dotenv
from pathlib import Path
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import re
import io
import jwt
import uuid
import shutil
import bcrypt
import psutil
import signal
import asyncio
import zipfile
import logging
import subprocess
from datetime import datetime, timezone, timedelta
from typing import Optional, List, Dict, Any

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, UploadFile, File, Form
from fastapi.responses import JSONResponse, FileResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr

# ---------- Config ----------
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALGORITHM = "HS256"
ACCESS_TTL = 60 * 60 * 24 * 7  # 7 days
NORTH_PASSWORD = os.environ.get("NORTH_FRIENDS_PASSWORD", "North")
BOT_STORAGE = Path(os.environ.get("BOT_STORAGE_PATH", "/app/bot_storage"))
BOT_STORAGE.mkdir(parents=True, exist_ok=True)

# Mongo
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

# ---------- Plans ----------
PLANS = {
    "free": {"name": "Free", "max_bots": 1, "ram_mb": 256, "cpu_pct": 25, "price": 0, "features": ["بوت واحد", "256MB رام", "تخزين 500MB", "دعم محدود"]},
    "basic": {"name": "Basic", "max_bots": 2, "ram_mb": 512, "cpu_pct": 50, "price": 5, "features": ["بوتين", "512MB رام", "تخزين 1GB", "دعم عبر التذاكر"]},
    "premium": {"name": "Premium", "max_bots": 5, "ram_mb": 1024, "cpu_pct": 75, "price": 12, "features": ["5 بوتات", "1GB رام", "تخزين 5GB", "دعم أولوية", "نسخ احتياطية"]},
    "vip": {"name": "VIP", "max_bots": 15, "ram_mb": 2048, "cpu_pct": 100, "price": 25, "features": ["15 بوت", "2GB رام", "تخزين 20GB", "دعم خاص 24/7", "نسخ احتياطية تلقائية", "نطاقات مخصصة"]},
    "north_friends": {"name": "North Friends", "max_bots": 999, "ram_mb": 4096, "cpu_pct": 100, "price": 0, "features": ["بوتات غير محدودة", "4GB رام", "تخزين غير محدود", "وصول كامل", "حصري للأصدقاء"]},
}

# Languages supported
LANGUAGES = {
    "python": {"name": "Python", "ext": ".py", "main_file": "bot.py", "run_cmd": ["python3", "-u", "bot.py"], "install_cmd": ["pip", "install", "--quiet", "--target", "./libs", "-r", "requirements.txt"]},
    "nodejs": {"name": "Node.js", "ext": ".js", "main_file": "bot.js", "run_cmd": ["node", "bot.js"], "install_cmd": ["npm", "install", "--silent"]},
    "java": {"name": "Java", "ext": ".java", "main_file": "Bot.java", "run_cmd": ["java", "Bot.java"], "install_cmd": None},
    "go": {"name": "Go", "ext": ".go", "main_file": "bot.go", "run_cmd": ["go", "run", "bot.go"], "install_cmd": None},
    "csharp": {"name": "C#", "ext": ".cs", "main_file": "Bot.cs", "run_cmd": ["dotnet", "run"], "install_cmd": None},
}

# Process registry: bot_id -> subprocess.Popen
PROCS: Dict[str, subprocess.Popen] = {}

# ---------- Helpers ----------
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False

def create_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(seconds=ACCESS_TTL),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> dict:
    return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])

async def get_current_user(request: Request) -> dict:
    token = None
    auth = request.headers.get("Authorization", "")
    if auth.startswith("Bearer "):
        token = auth[7:]
    if not token:
        token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = decode_token(token)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"password_hash": 0, "_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

def safe_filename(name: str) -> str:
    name = re.sub(r"[^a-zA-Z0-9_\-\.]", "_", name)
    return name or "file"

def bot_dir(user_id: str, bot_id: str) -> Path:
    p = BOT_STORAGE / user_id / bot_id
    p.mkdir(parents=True, exist_ok=True)
    return p

def is_safe_path(base: Path, target: Path) -> bool:
    try:
        target.resolve().relative_to(base.resolve())
        return True
    except Exception:
        return False

# ---------- App / Router ----------
app = FastAPI(title="Draw Bot Dashboard")
api = APIRouter(prefix="/api")

# ---------- Models ----------
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    username: str = Field(min_length=2, max_length=32)

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class BotCreate(BaseModel):
    name: str = Field(min_length=2, max_length=64)
    language: str
    description: Optional[str] = ""
    token: Optional[str] = ""  # discord bot token

class FileWrite(BaseModel):
    path: str
    content: str

class FileRename(BaseModel):
    path: str
    new_name: str

class PlanSubscribe(BaseModel):
    plan: str
    password: Optional[str] = None

# ---------- Auth endpoints ----------
@api.post("/auth/register")
async def register(data: RegisterIn, response: Response):
    email = data.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="هذا البريد مسجل مسبقاً")
    user_id = str(uuid.uuid4())
    doc = {
        "id": user_id,
        "email": email,
        "username": data.username,
        "password_hash": hash_password(data.password),
        "plan": "free",
        "avatar": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(doc)
    token = create_token(user_id, email)
    response.set_cookie("access_token", token, max_age=ACCESS_TTL, httponly=True, samesite="lax", path="/")
    return {"token": token, "user": {"id": user_id, "email": email, "username": data.username, "plan": "free"}}

@api.post("/auth/login")
async def login(data: LoginIn, response: Response):
    email = data.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="بيانات الدخول غير صحيحة")
    token = create_token(user["id"], email)
    response.set_cookie("access_token", token, max_age=ACCESS_TTL, httponly=True, samesite="lax", path="/")
    return {
        "token": token,
        "user": {"id": user["id"], "email": email, "username": user.get("username"), "plan": user.get("plan", "free")},
    }

@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}

@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user

# ---------- Plans ----------
@api.get("/plans")
async def list_plans():
    return PLANS

@api.post("/plans/subscribe")
async def subscribe(data: PlanSubscribe, user: dict = Depends(get_current_user)):
    if data.plan not in PLANS:
        raise HTTPException(status_code=400, detail="باقة غير موجودة")
    if data.plan == "north_friends":
        if not data.password or data.password != NORTH_PASSWORD:
            raise HTTPException(status_code=403, detail="كلمة سر باقة North Friends غير صحيحة")
    await db.users.update_one({"id": user["id"]}, {"$set": {"plan": data.plan}})
    return {"ok": True, "plan": data.plan}

# ---------- Languages ----------
@api.get("/languages")
async def langs():
    return [{"id": k, "name": v["name"]} for k, v in LANGUAGES.items()]

# ---------- Bot endpoints ----------
def serialize_bot(bot: dict) -> dict:
    bot.pop("_id", None)
    return bot

@api.get("/bots")
async def list_bots(user: dict = Depends(get_current_user)):
    bots = await db.bots.find({"user_id": user["id"]}, {"_id": 0}).to_list(1000)
    # refresh live status
    for b in bots:
        proc = PROCS.get(b["id"])
        if proc and proc.poll() is None:
            b["status"] = "online"
        else:
            if b.get("status") == "online":
                b["status"] = "offline"
    return bots

@api.post("/bots")
async def create_bot(data: BotCreate, user: dict = Depends(get_current_user)):
    if data.language not in LANGUAGES:
        raise HTTPException(status_code=400, detail="لغة غير مدعومة")
    # plan limits
    plan = PLANS.get(user.get("plan", "free"), PLANS["free"])
    count = await db.bots.count_documents({"user_id": user["id"]})
    if count >= plan["max_bots"]:
        raise HTTPException(status_code=403, detail=f"وصلت للحد الأقصى للبوتات في باقة {plan['name']}. قم بترقية الباقة")
    bot_id = str(uuid.uuid4())
    lang = LANGUAGES[data.language]
    bot = {
        "id": bot_id,
        "user_id": user["id"],
        "name": data.name,
        "language": data.language,
        "description": data.description or "",
        "token": data.token or "",
        "status": "offline",
        "main_file": lang["main_file"],
        "created_at": datetime.now(timezone.utc).isoformat(),
        "pid": None,
        "uptime_started": None,
    }
    await db.bots.insert_one(bot.copy())
    # Initialize storage with a starter file
    d = bot_dir(user["id"], bot_id)
    starter = d / lang["main_file"]
    if not starter.exists():
        if data.language == "python":
            starter.write_text(
                '"""بوت ديسكورد - Draw Bot Dashboard"""\n'
                'import os\n'
                '# pip install -U discord.py في تبويب الإعدادات أو ضمن requirements.txt\n'
                '# import discord\n\n'
                'print("Hello from Draw Bot Dashboard!")\n'
                'print("ضع كود البوت الخاص بك هنا.")\n'
            )
        elif data.language == "nodejs":
            starter.write_text(
                '// بوت ديسكورد - Draw Bot Dashboard\n'
                '// npm install discord.js عبر ملف package.json\n'
                'console.log("Hello from Draw Bot Dashboard!");\n'
                'console.log("ضع كود البوت الخاص بك هنا.");\n'
            )
        elif data.language == "java":
            starter.write_text('public class Bot { public static void main(String[] a){ System.out.println("Hello from Draw Bot Dashboard"); } }\n')
        elif data.language == "go":
            starter.write_text('package main\nimport "fmt"\nfunc main(){ fmt.Println("Hello from Draw Bot Dashboard") }\n')
        elif data.language == "csharp":
            starter.write_text('using System;\nclass Bot { static void Main(){ Console.WriteLine("Hello from Draw Bot Dashboard"); } }\n')
    # create requirements/package
    if data.language == "python" and not (d / "requirements.txt").exists():
        (d / "requirements.txt").write_text("# add your python deps here, one per line\n")
    if data.language == "nodejs" and not (d / "package.json").exists():
        (d / "package.json").write_text('{\n  "name": "discord-bot",\n  "version": "1.0.0",\n  "main": "bot.js",\n  "dependencies": {}\n}\n')
    (d / "bot.log").touch(exist_ok=True)
    return serialize_bot(bot)

@api.get("/bots/{bot_id}")
async def get_bot(bot_id: str, user: dict = Depends(get_current_user)):
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["id"]}, {"_id": 0})
    if not bot:
        raise HTTPException(status_code=404, detail="بوت غير موجود")
    proc = PROCS.get(bot_id)
    bot["status"] = "online" if proc and proc.poll() is None else "offline"
    return bot

@api.delete("/bots/{bot_id}")
async def delete_bot(bot_id: str, user: dict = Depends(get_current_user)):
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["id"]})
    if not bot:
        raise HTTPException(status_code=404, detail="بوت غير موجود")
    # Stop process if running
    proc = PROCS.pop(bot_id, None)
    if proc and proc.poll() is None:
        try:
            proc.terminate()
            proc.wait(timeout=3)
        except Exception:
            proc.kill()
    # Delete storage
    d = BOT_STORAGE / user["id"] / bot_id
    if d.exists():
        shutil.rmtree(d, ignore_errors=True)
    await db.bots.delete_one({"id": bot_id})
    return {"ok": True}

@api.post("/bots/{bot_id}/start")
async def start_bot(bot_id: str, user: dict = Depends(get_current_user)):
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["id"]})
    if not bot:
        raise HTTPException(status_code=404, detail="بوت غير موجود")
    existing = PROCS.get(bot_id)
    if existing and existing.poll() is None:
        raise HTTPException(status_code=400, detail="البوت يعمل بالفعل")
    lang = LANGUAGES[bot["language"]]
    d = bot_dir(user["id"], bot_id)
    main = d / lang["main_file"]
    if not main.exists():
        raise HTTPException(status_code=400, detail=f"الملف الرئيسي {lang['main_file']} غير موجود")
    log_path = d / "bot.log"
    # Truncate previous log if too large
    if log_path.exists() and log_path.stat().st_size > 2 * 1024 * 1024:
        log_path.write_text("")
    log_f = open(log_path, "ab")
    log_f.write(f"\n--- بدء التشغيل {datetime.now(timezone.utc).isoformat()} ---\n".encode())
    log_f.flush()
    env = os.environ.copy()
    if bot.get("token"):
        env["DISCORD_TOKEN"] = bot["token"]
        env["BOT_TOKEN"] = bot["token"]
    # For python, add ./libs to PYTHONPATH if exists
    libs = d / "libs"
    if libs.exists():
        env["PYTHONPATH"] = str(libs) + os.pathsep + env.get("PYTHONPATH", "")
    try:
        proc = subprocess.Popen(
            lang["run_cmd"],
            cwd=str(d),
            stdout=log_f,
            stderr=subprocess.STDOUT,
            stdin=subprocess.DEVNULL,
            env=env,
            preexec_fn=os.setsid,
        )
    except FileNotFoundError as e:
        log_f.write(f"خطأ: {lang['run_cmd'][0]} غير مثبت على الخادم. {e}\n".encode())
        log_f.close()
        raise HTTPException(status_code=500, detail=f"وقت التشغيل {lang['name']} غير متاح على الخادم حالياً")
    except Exception as e:
        log_f.close()
        raise HTTPException(status_code=500, detail=f"فشل التشغيل: {e}")
    PROCS[bot_id] = proc
    await db.bots.update_one(
        {"id": bot_id},
        {"$set": {"status": "online", "pid": proc.pid, "uptime_started": datetime.now(timezone.utc).isoformat()}},
    )
    return {"ok": True, "pid": proc.pid}

@api.post("/bots/{bot_id}/stop")
async def stop_bot(bot_id: str, user: dict = Depends(get_current_user)):
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["id"]})
    if not bot:
        raise HTTPException(status_code=404, detail="بوت غير موجود")
    proc = PROCS.pop(bot_id, None)
    if proc and proc.poll() is None:
        try:
            os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
            try:
                proc.wait(timeout=4)
            except subprocess.TimeoutExpired:
                os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
        except Exception:
            try:
                proc.kill()
            except Exception:
                pass
    await db.bots.update_one({"id": bot_id}, {"$set": {"status": "offline", "pid": None, "uptime_started": None}})
    d = bot_dir(user["id"], bot_id)
    log_path = d / "bot.log"
    if log_path.exists():
        with open(log_path, "ab") as f:
            f.write(f"\n--- تم الإيقاف {datetime.now(timezone.utc).isoformat()} ---\n".encode())
    return {"ok": True}

@api.post("/bots/{bot_id}/restart")
async def restart_bot(bot_id: str, user: dict = Depends(get_current_user)):
    try:
        await stop_bot(bot_id, user)
    except HTTPException:
        pass
    await asyncio.sleep(0.4)
    return await start_bot(bot_id, user)

@api.get("/bots/{bot_id}/logs")
async def bot_logs(bot_id: str, tail: int = 500, user: dict = Depends(get_current_user)):
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["id"]})
    if not bot:
        raise HTTPException(status_code=404, detail="بوت غير موجود")
    log_path = bot_dir(user["id"], bot_id) / "bot.log"
    if not log_path.exists():
        return {"lines": []}
    try:
        text = log_path.read_text(errors="ignore")
    except Exception:
        text = ""
    lines = text.splitlines()[-tail:]
    return {"lines": lines}

@api.post("/bots/{bot_id}/logs/clear")
async def clear_logs(bot_id: str, user: dict = Depends(get_current_user)):
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["id"]})
    if not bot:
        raise HTTPException(status_code=404, detail="بوت غير موجود")
    (bot_dir(user["id"], bot_id) / "bot.log").write_text("")
    return {"ok": True}

@api.get("/bots/{bot_id}/stats")
async def bot_stats(bot_id: str, user: dict = Depends(get_current_user)):
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["id"]})
    if not bot:
        raise HTTPException(status_code=404, detail="بوت غير موجود")
    proc = PROCS.get(bot_id)
    if not proc or proc.poll() is not None:
        return {"running": False, "cpu": 0, "ram_mb": 0, "uptime_seconds": 0, "pid": None}
    try:
        ps = psutil.Process(proc.pid)
        cpu = ps.cpu_percent(interval=0.1)
        mem = ps.memory_info().rss / (1024 * 1024)
        uptime = 0
        if bot.get("uptime_started"):
            started = datetime.fromisoformat(bot["uptime_started"])
            uptime = int((datetime.now(timezone.utc) - started).total_seconds())
        return {"running": True, "cpu": round(cpu, 1), "ram_mb": round(mem, 1), "uptime_seconds": uptime, "pid": proc.pid}
    except Exception:
        return {"running": False, "cpu": 0, "ram_mb": 0, "uptime_seconds": 0, "pid": None}

# ---------- File manager ----------
@api.get("/bots/{bot_id}/files")
async def list_files(bot_id: str, user: dict = Depends(get_current_user)):
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["id"]})
    if not bot:
        raise HTTPException(status_code=404, detail="بوت غير موجود")
    base = bot_dir(user["id"], bot_id)
    items = []
    for p in sorted(base.rglob("*")):
        if p.name == "bot.log":
            continue
        if "libs" in p.parts or "node_modules" in p.parts:
            continue
        rel = p.relative_to(base)
        items.append({
            "path": str(rel),
            "name": p.name,
            "is_dir": p.is_dir(),
            "size": p.stat().st_size if p.is_file() else 0,
        })
    return {"files": items}

@api.get("/bots/{bot_id}/files/read")
async def read_file(bot_id: str, path: str, user: dict = Depends(get_current_user)):
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["id"]})
    if not bot:
        raise HTTPException(status_code=404, detail="بوت غير موجود")
    base = bot_dir(user["id"], bot_id)
    target = base / path
    if not is_safe_path(base, target) or not target.exists() or not target.is_file():
        raise HTTPException(status_code=400, detail="مسار غير صالح")
    if target.stat().st_size > 2 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="حجم الملف كبير جداً (>2MB)")
    try:
        return {"content": target.read_text(errors="ignore"), "path": path}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"تعذر القراءة: {e}")

@api.post("/bots/{bot_id}/files/write")
async def write_file(bot_id: str, data: FileWrite, user: dict = Depends(get_current_user)):
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["id"]})
    if not bot:
        raise HTTPException(status_code=404, detail="بوت غير موجود")
    base = bot_dir(user["id"], bot_id)
    target = base / data.path
    if not is_safe_path(base, target):
        raise HTTPException(status_code=400, detail="مسار غير صالح")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(data.content)
    return {"ok": True}

@api.delete("/bots/{bot_id}/files")
async def delete_file(bot_id: str, path: str, user: dict = Depends(get_current_user)):
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["id"]})
    if not bot:
        raise HTTPException(status_code=404, detail="بوت غير موجود")
    base = bot_dir(user["id"], bot_id)
    target = base / path
    if not is_safe_path(base, target) or not target.exists() or target == base:
        raise HTTPException(status_code=400, detail="مسار غير صالح")
    if target.is_dir():
        shutil.rmtree(target)
    else:
        target.unlink()
    return {"ok": True}

@api.post("/bots/{bot_id}/files/upload")
async def upload_file(bot_id: str, file: UploadFile = File(...), path: str = Form(""), user: dict = Depends(get_current_user)):
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["id"]})
    if not bot:
        raise HTTPException(status_code=404, detail="بوت غير موجود")
    base = bot_dir(user["id"], bot_id)
    fname = safe_filename(file.filename or "upload.bin")
    target = base / (path or "") / fname
    if not is_safe_path(base, target):
        raise HTTPException(status_code=400, detail="مسار غير صالح")
    target.parent.mkdir(parents=True, exist_ok=True)
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="حجم الملف يتجاوز 10MB")
    target.write_bytes(content)
    # if zip, extract
    if fname.lower().endswith(".zip"):
        try:
            with zipfile.ZipFile(target, "r") as z:
                for member in z.namelist():
                    mp = (target.parent / member).resolve()
                    if not is_safe_path(base, mp):
                        continue
                z.extractall(target.parent)
            target.unlink()
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"تعذر فك الضغط: {e}")
    return {"ok": True, "name": fname}

@api.post("/bots/{bot_id}/install")
async def install_deps(bot_id: str, user: dict = Depends(get_current_user)):
    bot = await db.bots.find_one({"id": bot_id, "user_id": user["id"]})
    if not bot:
        raise HTTPException(status_code=404, detail="بوت غير موجود")
    lang = LANGUAGES[bot["language"]]
    if not lang.get("install_cmd"):
        raise HTTPException(status_code=400, detail="لا يوجد مدير حزم لهذه اللغة")
    d = bot_dir(user["id"], bot_id)
    log_path = d / "bot.log"
    with open(log_path, "ab") as f:
        f.write(f"\n--- تثبيت المكتبات {datetime.now(timezone.utc).isoformat()} ---\n".encode())
        try:
            proc = subprocess.run(lang["install_cmd"], cwd=str(d), capture_output=True, timeout=180)
            f.write(proc.stdout or b"")
            f.write(proc.stderr or b"")
            ok = proc.returncode == 0
            f.write(f"\n--- اكتمل التثبيت rc={proc.returncode} ---\n".encode())
        except subprocess.TimeoutExpired:
            f.write("\n--- مهلة التثبيت (3 دقائق) ---\n".encode())
            ok = False
        except Exception as e:
            f.write(f"\nخطأ: {e}\n".encode())
            ok = False
    return {"ok": ok}

# ---------- System health ----------
@api.get("/system/health")
async def system_health():
    return {
        "cpu": psutil.cpu_percent(interval=0.1),
        "ram_pct": psutil.virtual_memory().percent,
        "disk_pct": psutil.disk_usage("/").percent,
        "uptime_seconds": int(datetime.now(timezone.utc).timestamp() - psutil.boot_time()),
    }

@api.get("/")
async def root():
    return {"name": "Draw Bot Dashboard API", "status": "ok"}

# Register
app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("drawbot")

@app.on_event("startup")
async def on_start():
    await db.users.create_index("email", unique=True)
    await db.bots.create_index([("user_id", 1), ("id", 1)])

@app.on_event("shutdown")
async def on_shutdown():
    for bid, proc in list(PROCS.items()):
        try:
            if proc.poll() is None:
                os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
        except Exception:
            pass
    client.close()
