import os
from pathlib import Path
import secrets
from datetime import datetime
from contextlib import asynccontextmanager
from urllib.parse import quote_plus, urlparse

from fastapi import Depends, FastAPI, Form, HTTPException, Query, Request, status
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from starlette.middleware.sessions import SessionMiddleware
from sqlalchemy.orm import Session

from database import get_db
import auth
import membership_service
import models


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

    plans = db.query(models.WorkoutPlan).filter(models.WorkoutPlan.member_id == member.id).all()
    plans_dict = {p.day_of_week: p for p in plans}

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
    q: str = Query(""),
    status_filter: str = Query("all", alias="status"),
    plan: str = Query("all"),
    error: str = None,
    success: str = None
):
    admin_auth = admin_auth_for_request(db, request)
    if not admin_auth:
        return RedirectResponse(url="/admin/login?error=Staff+command+authentication+required", status_code=status.HTTP_302_FOUND)
    admin, admin_session = admin_auth

    dashboard = membership_service.get_dashboard_data(
        db,
        query=q,
        status_filter=status_filter,
        plan_filter=plan,
    )

    return templates.TemplateResponse(
        request=request,
        name="admin_dashboard.html",
        context={
            "session": {"user_type": "admin", "username": admin.username},
            "members": dashboard["members"],
            "overviews": dashboard["filtered_overviews"],
            "plans": dashboard["plans"],
            "stats": dashboard["stats"],
            "upcoming_expiries": dashboard["upcoming_expiries"],
            "plan_distribution": dashboard["plan_distribution"],
            "filters": dashboard["filters"],
            "today_ist": dashboard["today_ist"],
            "active_trainers_count": dashboard["active_trainers_count"],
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
    trainer_name: str = Form("Floor Trainer (General)"),
    has_diet_plan: bool = Form(False),
    diet_details: str = Form(None),
    plan_code: str = Form(""),
    joined_date: str = Form(None),
    notes: str = Form(None),
    csrf_token: str = Form(...),
    db: Session = Depends(get_db)
):
    admin_auth = admin_auth_for_request(db, request)
    if not admin_auth:
        return RedirectResponse(url="/admin/login", status_code=status.HTTP_302_FOUND)
    admin, admin_session = admin_auth
    if not csrf_is_valid(request, admin_session.csrf_token, csrf_token):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Request rejected")

    form_data = await request.form()
    workout_splits = [
        (
            day,
            str(form_data.get(f"muscle_{day}", "REST & RECOVERY")),
            str(form_data.get(f"exercises_{day}", "Rest day protocol.")),
        )
        for day in DAYS_OF_WEEK
    ]

    try:
        new_member, _initial_membership = membership_service.create_member_with_membership(
            db,
            full_name=full_name,
            username=username,
            password=password,
            trainer_name=trainer_name,
            has_diet_plan=has_diet_plan,
            diet_details=diet_details,
            plan_code=plan_code,
            joined_date_raw=joined_date,
            workout_splits=workout_splits,
            admin_id=admin.id,
            notes=notes,
        )
    except (membership_service.DuplicateMemberError, membership_service.MembershipValidationError) as exc:
        return RedirectResponse(
            url=f"/admin/dashboard?error={quote_plus(str(exc))}",
            status_code=status.HTTP_303_SEE_OTHER,
        )

    return RedirectResponse(
        url=f"/admin/members/{new_member.id}?success={quote_plus(f'Athlete {new_member.full_name} enrolled successfully!')}",
        status_code=status.HTTP_303_SEE_OTHER,
    )


@app.get("/admin/members/{member_id}", response_class=HTMLResponse)
async def admin_member_profile(
    member_id: int,
    request: Request,
    db: Session = Depends(get_db),
    error: str = None,
    success: str = None,
):
    admin_auth = admin_auth_for_request(db, request)
    if not admin_auth:
        return RedirectResponse(url="/admin/login?error=Staff+command+authentication+required", status_code=status.HTTP_302_FOUND)
    admin, admin_session = admin_auth

    detail = membership_service.get_member_with_history(db, member_id)
    if detail is None:
        return RedirectResponse(url="/admin/dashboard?error=Athlete+not+found", status_code=status.HTTP_303_SEE_OTHER)

    overview, history, plans_dict = detail
    plans = membership_service.ensure_membership_plans(db)
    today_ist = membership_service.today_ist()

    if (Path("templates") / "admin_member_detail.html").is_file():
        return templates.TemplateResponse(
            request=request,
            name="admin_member_detail.html",
            context={
                "session": {"user_type": "admin", "username": admin.username},
                "member": overview.member,
                "overview": overview,
                "history": history,
                "plans": plans,
                "plans_dict": plans_dict,
                "days_order": DAYS_OF_WEEK,
                "today_ist": today_ist,
                "error": error,
                "success": success,
                "csrf_token": admin_session.csrf_token,
            },
        )

    # Minimal fallback until Stage 3 adds templates/admin_member_detail.html
    return HTMLResponse(
        f"<html><body><h1>{overview.member.full_name}</h1>"
        f"<p>Status: {overview.status}</p>"
        f"<p>History entries: {len(history)}</p></body></html>"
    )


@app.post("/admin/members/{member_id}/renew")
async def admin_renew_member(
    member_id: int,
    request: Request,
    plan_code: str = Form(""),
    notes: str = Form(None),
    csrf_token: str = Form(...),
    db: Session = Depends(get_db),
):
    admin_auth = admin_auth_for_request(db, request)
    if not admin_auth:
        return RedirectResponse(url="/admin/login", status_code=status.HTTP_302_FOUND)
    admin, admin_session = admin_auth
    if not csrf_is_valid(request, admin_session.csrf_token, csrf_token):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Request rejected")

    try:
        renewed = membership_service.renew_membership(
            db,
            member_id=member_id,
            plan_code=plan_code,
            admin_id=admin.id,
            notes=notes,
        )
    except membership_service.MemberNotFoundError:
        return RedirectResponse(url="/admin/dashboard?error=Athlete+not+found", status_code=status.HTTP_303_SEE_OTHER)
    except (membership_service.MembershipValidationError, membership_service.MembershipRuleError) as exc:
        return RedirectResponse(
            url=f"/admin/members/{member_id}?error={quote_plus(str(exc))}",
            status_code=status.HTTP_303_SEE_OTHER,
        )

    msg = f"Membership updated: {renewed.start_date.strftime('%d %b %Y')} to {renewed.expiry_date.strftime('%d %b %Y')}."
    return RedirectResponse(
        url=f"/admin/members/{member_id}?success={quote_plus(msg)}",
        status_code=status.HTTP_303_SEE_OTHER,
    )


@app.post("/admin/members/{member_id}/deactivate")
async def admin_deactivate_member(
    member_id: int,
    request: Request,
    csrf_token: str = Form(...),
    next_target: str = Form("profile"),
    db: Session = Depends(get_db),
):
    admin_auth = admin_auth_for_request(db, request)
    if not admin_auth:
        return RedirectResponse(url="/admin/login", status_code=status.HTTP_302_FOUND)
    _admin, admin_session = admin_auth
    if not csrf_is_valid(request, admin_session.csrf_token, csrf_token):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Request rejected")

    redirect_base = "/admin/dashboard" if next_target == "dashboard" else f"/admin/members/{member_id}"
    try:
        member = membership_service.deactivate_member(db, member_id=member_id)
    except membership_service.MemberNotFoundError:
        return RedirectResponse(url="/admin/dashboard?error=Athlete+not+found", status_code=status.HTTP_303_SEE_OTHER)
    except membership_service.MembershipRuleError as exc:
        return RedirectResponse(url=f"{redirect_base}?error={quote_plus(str(exc))}", status_code=status.HTTP_303_SEE_OTHER)

    msg = f"Athlete {member.full_name} deactivated. Workout and membership history preserved."
    return RedirectResponse(url=f"{redirect_base}?success={quote_plus(msg)}", status_code=status.HTTP_303_SEE_OTHER)


@app.post("/admin/members/{member_id}/reactivate")
async def admin_reactivate_member(
    member_id: int,
    request: Request,
    csrf_token: str = Form(...),
    next_target: str = Form("profile"),
    db: Session = Depends(get_db),
):
    admin_auth = admin_auth_for_request(db, request)
    if not admin_auth:
        return RedirectResponse(url="/admin/login", status_code=status.HTTP_302_FOUND)
    _admin, admin_session = admin_auth
    if not csrf_is_valid(request, admin_session.csrf_token, csrf_token):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Request rejected")

    redirect_base = "/admin/dashboard" if next_target == "dashboard" else f"/admin/members/{member_id}"
    try:
        member = membership_service.reactivate_member(db, member_id=member_id)
    except membership_service.MemberNotFoundError:
        return RedirectResponse(url="/admin/dashboard?error=Athlete+not+found", status_code=status.HTTP_303_SEE_OTHER)
    except membership_service.MembershipRuleError as exc:
        return RedirectResponse(url=f"{redirect_base}?error={quote_plus(str(exc))}", status_code=status.HTTP_303_SEE_OTHER)

    msg = f"Athlete {member.full_name} reactivated."
    return RedirectResponse(url=f"{redirect_base}?success={quote_plus(msg)}", status_code=status.HTTP_303_SEE_OTHER)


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
    trainer_name: str = Form("Floor Trainer (General)"),
    has_diet_plan: bool = Form(False),
    diet_details: str = Form(None),
    joined_date: str = Form(None),
    notes: str = Form(None),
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
        return RedirectResponse(url="/admin/dashboard?error=Athlete+not+found", status_code=status.HTTP_303_SEE_OTHER)

    try:
        clean_name, clean_phone, clean_trainer, clean_password = membership_service.validate_member_fields(
            full_name=full_name,
            username=username,
            trainer_name=trainer_name,
            password=password,
            password_required=False,
        )
        parsed_joined = (
            membership_service.parse_iso_date(joined_date)
            if (joined_date is not None and joined_date.strip())
            else member.joined_date
        )
    except membership_service.MembershipValidationError as exc:
        return RedirectResponse(
            url=f"/admin/members/{member.id}/edit?error={quote_plus(str(exc))}",
            status_code=status.HTTP_303_SEE_OTHER,
        )

    if clean_phone != member.username:
        clash = (
            db.query(models.Member)
            .filter(models.Member.username == clean_phone, models.Member.id != member.id)
            .first()
        )
        if clash:
            return RedirectResponse(
                url=f"/admin/members/{member.id}/edit?error={quote_plus(f'Phone {clean_phone} is already registered to another member!')}",
                status_code=status.HTTP_303_SEE_OTHER,
            )

    form_data = await request.form()
    try:
        member.username = clean_phone
        member.full_name = clean_name
        member.trainer_name = clean_trainer
        member.has_diet_plan = bool(has_diet_plan)
        member.diet_details = diet_details.strip() if (has_diet_plan and diet_details and diet_details.strip()) else None
        member.joined_date = parsed_joined
        if notes is not None:
            member.notes = notes.strip() or None

        if clean_password:
            member.password_hash = auth.hash_password(clean_password)

        existing_plans = {p.day_of_week: p for p in member.workout_plans}
        for day in DAYS_OF_WEEK:
            muscle = str(form_data.get(f"muscle_{day}", "REST & RECOVERY")).strip()[:100]
            exercises = str(form_data.get(f"exercises_{day}", "Rest day.")).strip()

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
    except Exception:
        db.rollback()
        raise

    return RedirectResponse(
        url=f"/admin/members/{member.id}?success={quote_plus(f'Dossier for {member.full_name} updated successfully!')}",
        status_code=status.HTTP_303_SEE_OTHER,
    )


@app.post("/admin/members/{member_id}/delete")
async def admin_delete_member_disabled(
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
    raise HTTPException(
        status_code=status.HTTP_410_GONE,
        detail="Hard deletion is disabled to protect membership history. Deactivate the member instead.",
    )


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
