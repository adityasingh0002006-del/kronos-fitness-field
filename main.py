import os
import secrets
from datetime import datetime
from contextlib import asynccontextmanager
from urllib.parse import urlparse

from fastapi import FastAPI, Request, Form, Depends, HTTPException, status
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from starlette.middleware.sessions import SessionMiddleware
from sqlalchemy.orm import Session

from database import get_db
import models
import auth


SESSION_SECRET_KEY = os.getenv("SESSION_SECRET_KEY")
if not SESSION_SECRET_KEY or len(SESSION_SECRET_KEY) < 32:
    raise RuntimeError("Set SESSION_SECRET_KEY to a random value of at least 32 characters")
DUMMY_ADMIN_PASSWORD_HASH = auth.hash_password(secrets.token_urlsafe(32))

# 7-day canonical list
DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

# Startup no longer seeds credentials or demo records.

@asynccontextmanager
async def lifespan(app: FastAPI):
    yield

app = FastAPI(
    title="KRONOS Fitness Field Management System",
    description="Full-stack gym management and member portal web app for KRONOS Fitness Field, Kanpur",
    version="1.0.0",
    lifespan=lifespan
)

# Signed cookie sessions remain for members. Admins use opaque SQLite-backed sessions.
app.add_middleware(
    SessionMiddleware,
    secret_key=SESSION_SECRET_KEY,
    session_cookie="kronos_session",
    max_age=86400 * 7,  # 7 days
    same_site="lax",
    https_only=False
)


class SecureCookiesOnHttpsMiddleware:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        async def send_with_secure_cookies(message):
            if scope.get("type") == "http" and scope.get("scheme") == "https" and message.get("type") == "http.response.start":
                headers = []
                for name, value in message.get("headers", []):
                    if name.lower() == b"set-cookie" and b"; secure" not in value.lower():
                        value += b"; Secure"
                    headers.append((name, value))
                message["headers"] = headers
            await send(message)

        await self.app(scope, receive, send_with_secure_cookies)


app.add_middleware(SecureCookiesOnHttpsMiddleware)

templates = Jinja2Templates(directory="templates")


def csrf_token_for_member(request: Request) -> str:
    token = request.session.get("csrf_token")
    if not isinstance(token, str) or len(token) < 32:
        token = secrets.token_urlsafe(32)
        request.session["csrf_token"] = token
    return token


def csrf_origin_matches(request: Request) -> bool:
    origin = request.headers.get("origin")
    referer = request.headers.get("referer")
    source = origin or referer
    if not source:
        return True
    try:
        parsed = urlparse(source)
        return parsed.netloc.lower() == request.url.netloc.lower() and parsed.scheme == request.url.scheme
    except ValueError:
        return False


def csrf_is_valid(request: Request, expected: str | None, submitted: str) -> bool:
    return csrf_origin_matches(request) and auth.verify_csrf(expected, submitted)


def admin_auth_for_request(db: Session, request: Request):
    return auth.get_admin_session(db, request)


# ============================================================
# ROOT & AUTHENTICATION REDIRECTS
# ============================================================

@app.get("/", response_class=HTMLResponse)
async def root(request: Request):
    user_type = request.session.get("user_type")
    if user_type == "member":
        return RedirectResponse(url="/dashboard", status_code=status.HTTP_302_FOUND)
    return RedirectResponse(url="/login", status_code=status.HTTP_302_FOUND)


# ============================================================
# ROLE 2: MEMBER WAR ROOM (`/login` & `/dashboard`)
# ============================================================

@app.get("/login", response_class=HTMLResponse)
async def member_login_page(request: Request, error: str = None, success: str = None):
    # If already logged in, redirect
    if request.session.get("user_type") == "member":
        return RedirectResponse(url="/dashboard", status_code=status.HTTP_302_FOUND)
    return templates.TemplateResponse(
        request=request,
        name="login.html",
        context={"session": request.session, "error": error, "success": success, "csrf_token": csrf_token_for_member(request)}
    )

@app.post("/login", response_class=HTMLResponse)
async def member_login_submit(
    request: Request,
    username: str = Form(...),
    password: str = Form(...),
    csrf_token: str = Form(...),
    db: Session = Depends(get_db)
):
    if not csrf_is_valid(request, request.session.get("csrf_token"), csrf_token):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Request rejected")
    member = db.query(models.Member).filter(models.Member.username == username.strip()).first()
    if not member or not auth.verify_password(password, member.password_hash):
        return templates.TemplateResponse(
            request=request,
            name="login.html",
            context={
                "session": request.session,
                "error": "Invalid username or password.",
                "username": username,
                "csrf_token": csrf_token_for_member(request),
            },
            status_code=status.HTTP_401_UNAUTHORIZED
        )

    # Establish session
    request.session.clear()
    request.session["csrf_token"] = secrets.token_urlsafe(32)
    request.session["user_type"] = "member"
    request.session["user_id"] = member.id
    request.session["username"] = member.username
    request.session["full_name"] = member.full_name

    return RedirectResponse(url="/dashboard", status_code=status.HTTP_302_FOUND)


@app.get("/dashboard", response_class=HTMLResponse)
async def member_dashboard(
    request: Request,
    db: Session = Depends(get_db),
    error: str = None,
    success: str = None
):
    if request.session.get("user_type") != "member":
        return RedirectResponse(url="/login?error=Please+login+to+access+War+Room", status_code=status.HTTP_302_FOUND)

    member_id = request.session.get("user_id")
    member = db.query(models.Member).filter(models.Member.id == member_id).first()
    if not member:
        request.session.clear()
        return RedirectResponse(url="/login?error=Athlete+record+not+found", status_code=status.HTTP_302_FOUND)

    # Prepare 7-day workout plans in order
    plans = db.query(models.WorkoutPlan).filter(models.WorkoutPlan.member_id == member.id).all()
    plans_dict = {p.day_of_week: p for p in plans}

    # Determine current day of week (e.g., "Monday", "Tuesday", etc.)
    today_name = datetime.now().strftime("%A")
    today_workout = plans_dict.get(today_name)

    csrf_token = csrf_token_for_member(request)
    return templates.TemplateResponse(
        request=request,
        name="dashboard.html",
        context={
            "session": request.session,
            "member": member,
            "days_order": DAYS_OF_WEEK,
            "plans_dict": plans_dict,
            "today_name": today_name,
            "today_workout": today_workout,
            "error": error,
            "success": success,
            "csrf_token": csrf_token,
        }
    )


@app.post("/logout")
async def member_logout(request: Request, csrf_token: str = Form(...)):
    if not csrf_is_valid(request, request.session.get("csrf_token"), csrf_token):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Request rejected")
    request.session.clear()
    return RedirectResponse(url="/login?success=Athlete+logged+out+safely", status_code=status.HTTP_302_FOUND)


# ============================================================
# ROLE 1: GYM OWNER / ADMIN (`/admin`)
# ============================================================

@app.get("/admin", response_class=HTMLResponse)
async def admin_root(request: Request, db: Session = Depends(get_db)):
    if admin_auth_for_request(db, request):
        return RedirectResponse(url="/admin/dashboard", status_code=status.HTTP_302_FOUND)
    return RedirectResponse(url="/admin/login", status_code=status.HTTP_302_FOUND)


@app.get("/admin/login", response_class=HTMLResponse)
async def admin_login_page(request: Request, db: Session = Depends(get_db), error: str = None, success: str = None):
    if admin_auth_for_request(db, request):
        return RedirectResponse(url="/admin/dashboard", status_code=status.HTTP_302_FOUND)
    return templates.TemplateResponse(
        request=request,
        name="admin_login.html",
        context={"session": request.session, "error": error, "success": success, "csrf_token": csrf_token_for_member(request)}
    )


@app.post("/admin/login", response_class=HTMLResponse)
async def admin_login_submit(
    request: Request,
    username: str = Form(...),
    password: str = Form(...),
    csrf_token: str = Form(...),
    db: Session = Depends(get_db)
):
    if not csrf_is_valid(request, request.session.get("csrf_token"), csrf_token):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Request rejected")
    normalized_username = username.strip()
    attempt_key = auth.login_attempt_key(normalized_username, request.client.host if request.client else "unknown")
    if auth.login_is_blocked(db, attempt_key):
        error = "Unable to sign in. Try again later."
        response_status = status.HTTP_429_TOO_MANY_REQUESTS
        admin = None
    else:
        admin = db.query(models.Admin).filter(models.Admin.username == normalized_username).first()
        verified = auth.verify_password(password, admin.password_hash if admin else DUMMY_ADMIN_PASSWORD_HASH)
        if not admin or not admin.is_active or not verified:
            auth.record_login_failure(db, attempt_key)
            admin = None
            error = "Invalid username or password."
            response_status = status.HTTP_401_UNAUTHORIZED
        else:
            error = None
            response_status = status.HTTP_200_OK

    if admin is None:
        return templates.TemplateResponse(
            request=request,
            name="admin_login.html",
            context={
                "session": request.session,
                "error": error,
                "username": username,
                "csrf_token": csrf_token_for_member(request),
            },
            status_code=response_status
        )

    if auth.password_hash_needs_upgrade(admin.password_hash):
        admin.password_hash = auth.hash_password(password)
    auth.clear_login_failures(db, attempt_key)
    raw_token, _admin_session = auth.create_admin_session(db, admin)
    request.session.clear()
    response = RedirectResponse(url="/admin/dashboard", status_code=status.HTTP_303_SEE_OTHER)
    response.set_cookie(
        auth.ADMIN_SESSION_COOKIE,
        raw_token,
        max_age=int(auth.SESSION_ABSOLUTE_LIFETIME.total_seconds()),
        httponly=True,
        secure=request.url.scheme == "https",
        samesite="lax",
        path="/",
    )
    return response


@app.get("/admin/dashboard", response_class=HTMLResponse)
async def admin_dashboard(
    request: Request,
    db: Session = Depends(get_db),
    error: str = None,
    success: str = None
):
    admin_auth = admin_auth_for_request(db, request)
    if not admin_auth:
        return RedirectResponse(url="/admin/login?error=Staff+command+authentication+required", status_code=status.HTTP_302_FOUND)
    admin, admin_session = admin_auth

    members = db.query(models.Member).order_by(models.Member.created_at.desc()).all()
    trainers = {m.trainer_name for m in members if m.trainer_name}

    return templates.TemplateResponse(
        request=request,
        name="admin_dashboard.html",
        context={
            "session": {"user_type": "admin", "username": admin.username},
            "members": members,
            "active_trainers_count": len(trainers) if trainers else 1,
            "error": error,
            "success": success,
            "csrf_token": admin_session.csrf_token,
        }
    )


@app.post("/admin/members/new")
async def admin_create_member(
    request: Request,
    full_name: str = Form(...),
    username: str = Form(...),
    password: str = Form(...),
    trainer_name: str = Form("Floor Trainer"),
    has_diet_plan: bool = Form(False),
    diet_details: str = Form(None),
    csrf_token: str = Form(...),
    db: Session = Depends(get_db)
):
    admin_auth = admin_auth_for_request(db, request)
    if not admin_auth:
        return RedirectResponse(url="/admin/login", status_code=status.HTTP_302_FOUND)
    if not csrf_is_valid(request, admin_auth[1].csrf_token, csrf_token):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Request rejected")

    clean_username = username.strip()
    existing = db.query(models.Member).filter(models.Member.username == clean_username).first()
    if existing:
        return RedirectResponse(
            url=f"/admin/dashboard?error=Athlete+with+Phone+{clean_username}+already+exists!",
            status_code=status.HTTP_302_FOUND
        )

    # Create Member
    new_member = models.Member(
        username=clean_username,
        full_name=full_name.strip(),
        password_hash=auth.hash_password(password.strip()),
        trainer_name=trainer_name.strip(),
        has_diet_plan=has_diet_plan,
        diet_details=diet_details.strip() if (has_diet_plan and diet_details) else None
    )
    db.add(new_member)
    db.commit()
    db.refresh(new_member)

    # Read form data for all 7 days
    form_data = await request.form()
    for day in DAYS_OF_WEEK:
        muscle = form_data.get(f"muscle_{day}", "REST & RECOVERY").strip()
        exercises = form_data.get(f"exercises_{day}", "Rest day protocol.").strip()
        
        db.add(models.WorkoutPlan(
            member_id=new_member.id,
            day_of_week=day,
            muscle_group=muscle,
            exercise_list=exercises
        ))
    
    db.commit()

    return RedirectResponse(
        url=f"/admin/dashboard?success=Athlete+{new_member.full_name}+enrolled+successfully!",
        status_code=status.HTTP_302_FOUND
    )


@app.get("/admin/members/{member_id}/edit", response_class=HTMLResponse)
async def admin_edit_member_page(
    member_id: int,
    request: Request,
    db: Session = Depends(get_db),
    error: str = None,
    success: str = None
):
    admin_auth = admin_auth_for_request(db, request)
    if not admin_auth:
        return RedirectResponse(url="/admin/login", status_code=status.HTTP_302_FOUND)
    admin, admin_session = admin_auth

    member = db.query(models.Member).filter(models.Member.id == member_id).first()
    if not member:
        return RedirectResponse(url="/admin/dashboard?error=Athlete+not+found", status_code=status.HTTP_302_FOUND)

    plans = db.query(models.WorkoutPlan).filter(models.WorkoutPlan.member_id == member.id).all()
    plans_dict = {p.day_of_week: p for p in plans}

    return templates.TemplateResponse(
        request=request,
        name="admin_edit_member.html",
        context={
            "session": {"user_type": "admin", "username": admin.username},
            "member": member,
            "plans_dict": plans_dict,
            "days_order": DAYS_OF_WEEK,
            "error": error,
            "success": success,
            "csrf_token": admin_session.csrf_token,
        }
    )


@app.post("/admin/members/{member_id}/edit")
async def admin_edit_member_submit(
    member_id: int,
    request: Request,
    full_name: str = Form(...),
    username: str = Form(...),
    password: str = Form(None),
    trainer_name: str = Form("Floor Trainer"),
    has_diet_plan: bool = Form(False),
    diet_details: str = Form(None),
    csrf_token: str = Form(...),
    db: Session = Depends(get_db)
):
    admin_auth = admin_auth_for_request(db, request)
    if not admin_auth:
        return RedirectResponse(url="/admin/login", status_code=status.HTTP_302_FOUND)
    if not csrf_is_valid(request, admin_auth[1].csrf_token, csrf_token):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Request rejected")

    member = db.query(models.Member).filter(models.Member.id == member_id).first()
    if not member:
        return RedirectResponse(url="/admin/dashboard?error=Athlete+not+found", status_code=status.HTTP_302_FOUND)

    clean_username = username.strip()
    # Check if username changed and conflicts with another member
    if clean_username != member.username:
        clash = db.query(models.Member).filter(models.Member.username == clean_username, models.Member.id != member.id).first()
        if clash:
            return RedirectResponse(
                url=f"/admin/members/{member.id}/edit?error=Phone+{clean_username}+is+already+registered+to+another+member!",
                status_code=status.HTTP_302_FOUND
            )
        member.username = clean_username

    member.full_name = full_name.strip()
    member.trainer_name = trainer_name.strip()
    member.has_diet_plan = has_diet_plan
    member.diet_details = diet_details.strip() if (has_diet_plan and diet_details) else None

    # Update password if entered
    if password and password.strip():
        member.password_hash = auth.hash_password(password.strip())

    # Update 7-day workout plans
    form_data = await request.form()
    existing_plans = {p.day_of_week: p for p in member.workout_plans}

    for day in DAYS_OF_WEEK:
        muscle = form_data.get(f"muscle_{day}", "REST & RECOVERY").strip()
        exercises = form_data.get(f"exercises_{day}", "Rest day.").strip()

        if day in existing_plans:
            existing_plans[day].muscle_group = muscle
            existing_plans[day].exercise_list = exercises
        else:
            db.add(models.WorkoutPlan(
                member_id=member.id,
                day_of_week=day,
                muscle_group=muscle,
                exercise_list=exercises
            ))

    db.commit()

    return RedirectResponse(
        url=f"/admin/dashboard?success=Dossier+for+{member.full_name}+updated+successfully!",
        status_code=status.HTTP_302_FOUND
    )


@app.post("/admin/members/{member_id}/delete")
async def admin_delete_member(
    member_id: int,
    request: Request,
    csrf_token: str = Form(...),
    db: Session = Depends(get_db)
):
    admin_auth = admin_auth_for_request(db, request)
    if not admin_auth:
        return RedirectResponse(url="/admin/login", status_code=status.HTTP_302_FOUND)
    if not csrf_is_valid(request, admin_auth[1].csrf_token, csrf_token):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Request rejected")

    member = db.query(models.Member).filter(models.Member.id == member_id).first()
    if member:
        name = member.full_name
        db.delete(member)
        db.commit()
        return RedirectResponse(
            url=f"/admin/dashboard?success=Athlete+{name}+erased+from+roster.",
            status_code=status.HTTP_302_FOUND
        )

    return RedirectResponse(url="/admin/dashboard?error=Athlete+not+found", status_code=status.HTTP_302_FOUND)


@app.post("/admin/logout")
async def admin_logout(request: Request, csrf_token: str = Form(...), db: Session = Depends(get_db)):
    expected = auth.admin_session_csrf_token(db, request)
    if expected and not csrf_is_valid(request, expected, csrf_token):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Request rejected")
    if expected:
        auth.revoke_admin_session(db, request)
    response = RedirectResponse(url="/admin/login?success=Admin+session+terminated", status_code=status.HTTP_303_SEE_OTHER)
    response.delete_cookie(auth.ADMIN_SESSION_COOKIE, path="/", secure=request.url.scheme == "https", httponly=True, samesite="lax")
    return response
