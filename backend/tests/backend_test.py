"""Backend API tests for Draw Bot Dashboard"""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://draw-hosting-pro.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def user():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    email = f"test_{uuid.uuid4().hex[:8]}@test.com"
    r = s.post(f"{API}/auth/register", json={"email": email, "password": "test1234", "username": "tester"})
    assert r.status_code == 200, r.text
    token = r.json()["token"]
    s.headers.update({"Authorization": f"Bearer {token}"})
    return {"session": s, "email": email, "token": token, "id": r.json()["user"]["id"]}


def test_auth_me(user):
    r = user["session"].get(f"{API}/auth/me")
    assert r.status_code == 200
    assert r.json()["email"] == user["email"]
    assert r.json()["plan"] == "free"


def test_login(user):
    r = requests.post(f"{API}/auth/login", json={"email": user["email"], "password": "test1234"})
    assert r.status_code == 200
    assert "token" in r.json()


def test_plans_list(user):
    r = user["session"].get(f"{API}/plans")
    assert r.status_code == 200
    data = r.json()
    for p in ["free", "basic", "premium", "vip", "north_friends"]:
        assert p in data


def test_north_friends_without_password(user):
    r = user["session"].post(f"{API}/plans/subscribe", json={"plan": "north_friends"})
    assert r.status_code == 403


def test_north_friends_with_password(user):
    r = user["session"].post(f"{API}/plans/subscribe", json={"plan": "north_friends", "password": "North"})
    assert r.status_code == 200
    # Revert to free to test bot creation limit afterwards
    me = user["session"].get(f"{API}/auth/me").json()
    assert me["plan"] == "north_friends"


def test_free_plan_bot_limit():
    # New user (free plan)
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    email = f"free_{uuid.uuid4().hex[:8]}@test.com"
    r = s.post(f"{API}/auth/register", json={"email": email, "password": "test1234", "username": "free"})
    assert r.status_code == 200
    s.headers.update({"Authorization": f"Bearer {r.json()['token']}"})
    # Create 1st bot (allowed)
    r1 = s.post(f"{API}/bots", json={"name": "b1", "language": "python"})
    assert r1.status_code == 200, r1.text
    # Create 2nd bot - should fail
    r2 = s.post(f"{API}/bots", json={"name": "b2", "language": "python"})
    assert r2.status_code == 403


def test_premium_plan_5_bots():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    email = f"prem_{uuid.uuid4().hex[:8]}@test.com"
    r = s.post(f"{API}/auth/register", json={"email": email, "password": "test1234", "username": "prem"})
    s.headers.update({"Authorization": f"Bearer {r.json()['token']}"})
    sub = s.post(f"{API}/plans/subscribe", json={"plan": "premium"})
    assert sub.status_code == 200
    for i in range(5):
        rr = s.post(f"{API}/bots", json={"name": f"b{i}", "language": "python"})
        assert rr.status_code == 200, f"bot {i}: {rr.text}"
    r6 = s.post(f"{API}/bots", json={"name": "b6", "language": "python"})
    assert r6.status_code == 403


@pytest.fixture(scope="module")
def bot(user):
    # Need to allow create more bots; subscribe premium for safety
    user["session"].post(f"{API}/plans/subscribe", json={"plan": "premium"})
    r = user["session"].post(f"{API}/bots", json={"name": "lifecycle_bot", "language": "python"})
    assert r.status_code == 200, r.text
    bot_id = r.json()["id"]
    yield bot_id
    user["session"].delete(f"{API}/bots/{bot_id}")


def test_file_write_and_read(user, bot):
    content = 'print("HELLO_FROM_TEST_BOT")\nimport time\nfor i in range(3):\n    print("tick", i)\n    time.sleep(0.2)\n'
    w = user["session"].post(f"{API}/bots/{bot}/files/write", json={"path": "bot.py", "content": content})
    assert w.status_code == 200
    r = user["session"].get(f"{API}/bots/{bot}/files/read", params={"path": "bot.py"})
    assert r.status_code == 200
    assert "HELLO_FROM_TEST_BOT" in r.json()["content"]


def test_files_list(user, bot):
    r = user["session"].get(f"{API}/bots/{bot}/files")
    assert r.status_code == 200
    names = [f["name"] for f in r.json()["files"]]
    assert "bot.py" in names


def test_start_logs_stats_stop(user, bot):
    # Start
    s = user["session"].post(f"{API}/bots/{bot}/start")
    assert s.status_code == 200, s.text
    assert isinstance(s.json().get("pid"), int)
    pid = s.json()["pid"]

    # Stats while running
    time.sleep(0.6)
    st = user["session"].get(f"{API}/bots/{bot}/stats")
    assert st.status_code == 200
    sj = st.json()
    # may have finished by now (short script), accept both
    if sj["running"]:
        assert sj["pid"] == pid

    # Wait for completion of short script
    time.sleep(1.5)

    # Logs contain output
    lg = user["session"].get(f"{API}/bots/{bot}/logs")
    assert lg.status_code == 200
    joined = "\n".join(lg.json()["lines"])
    assert "HELLO_FROM_TEST_BOT" in joined, joined[:500]

    # Stop (should succeed even if already exited)
    sp = user["session"].post(f"{API}/bots/{bot}/stop")
    assert sp.status_code == 200


def test_file_delete(user, bot):
    user["session"].post(f"{API}/bots/{bot}/files/write", json={"path": "trash.txt", "content": "x"})
    d = user["session"].delete(f"{API}/bots/{bot}/files", params={"path": "trash.txt"})
    assert d.status_code == 200
    r = user["session"].get(f"{API}/bots/{bot}/files/read", params={"path": "trash.txt"})
    assert r.status_code == 400


def test_delete_bot_removes_storage(user):
    r = user["session"].post(f"{API}/bots", json={"name": "to_del", "language": "python"})
    assert r.status_code == 200
    bid = r.json()["id"]
    d = user["session"].delete(f"{API}/bots/{bid}")
    assert d.status_code == 200
    g = user["session"].get(f"{API}/bots/{bid}")
    assert g.status_code == 404
