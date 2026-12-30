from fastapi import HTTPException, status
from app.models.user import (
    MemberCreate, MemberResponse, PermissionsUpdate, UserInDB, clean_permissions, log_entry, now_utc,
)
from app.repository.utils import UserRepository
from app.core.exceptions import DuplicateEmailError
from app.auth.utils import hash_password

NOT_FOUND = "User not found"


def to_member(user: UserInDB) -> MemberResponse:
    return MemberResponse(
        name=user.name, email=user.email, permissions=user.permissions, is_owner=user.is_owner, createdAt=user.createdAt
    )


class UserAdminController:
    """Admins create logins in their own workspace and decide what each one can do."""

    def __init__(self, repository: UserRepository):
        self.repository = repository

    @staticmethod
    def _only_own_permissions(actor: UserInDB, permissions: set[str]) -> None:
        # Nobody can hand out a power they don't have, or take one away.
        if not permissions <= set(actor.permissions):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only grant or remove permissions you have yourself",
            )

    async def _target(self, actor: UserInDB, email: str, action: str) -> UserInDB:
        # Someone in another workspace looks exactly like someone who doesn't exist.
        target = await self.repository.find_user_in_workspace(email, actor.workspace_id)
        if target is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=NOT_FOUND)
        if target.email == actor.email:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=f"You can't {action} your own account")
        if target.is_owner:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=f"You can't {action} the workspace owner")
        return target

    async def list_members(self, actor: UserInDB) -> list[MemberResponse]:
        return [to_member(u) for u in await self.repository.list_users_in_workspace(actor.workspace_id)]

    async def create_member(self, actor: UserInDB, payload: MemberCreate) -> MemberResponse:
        permissions = clean_permissions(payload.permissions)
        self._only_own_permissions(actor, set(permissions))
        if await self.repository.find_user_by_email(payload.email):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

        user = UserInDB(
            name=payload.name,
            email=payload.email,
            hashed_password=hash_password(payload.password),
            workspace_id=actor.workspace_id,
            permissions=permissions,
            is_owner=False,
            createdAt=now_utc(),
        )
        user.activity_logs.append(log_entry("account_created", f"Account created by {actor.email}"))
        try:
            await self.repository.create_user(user)
        except DuplicateEmailError:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")
        await self.repository.append_activity_log(actor.email, log_entry("user_created", f"Created a login for {user.email}"))
        return to_member(user)

    async def set_permissions(self, actor: UserInDB, email: str, payload: PermissionsUpdate) -> MemberResponse:
        target = await self._target(actor, email, "change the permissions of")
        new = clean_permissions(payload.permissions)
        self._only_own_permissions(actor, set(new) ^ set(target.permissions))
        await self.repository.set_permissions(target.email, actor.workspace_id, new)
        summary = ", ".join(new) if new else "none"
        await self.repository.append_activity_log(actor.email, log_entry("permissions_changed", f"Set {target.email} to: {summary}"))
        await self.repository.append_activity_log(target.email, log_entry("permissions_changed", f"{actor.email} set your permissions to: {summary}"))
        target.permissions = new
        return to_member(target)

    async def remove_member(self, actor: UserInDB, email: str) -> None:
        target = await self._target(actor, email, "remove")
        await self.repository.delete_user(target.email, actor.workspace_id)
        await self.repository.append_activity_log(actor.email, log_entry("user_removed", f"Removed the login for {target.email}"))
