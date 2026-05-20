import pytest
from unittest.mock import MagicMock, AsyncMock
import app.core.settings as settings
from app.db.mongo_db import get_client


@pytest.mark.asyncio
async def test_mongo_connection_ok(test_db):
    assert test_db is not None
    assert test_db.name == settings.settings.MONGO_TEST_DB_NAME


@pytest.mark.asyncio
async def test_mongo_connection_ping(test_db):
    ping_result = await test_db.command("ping")
    assert ping_result["ok"] == 1.0


@pytest.mark.asyncio
async def test_mongo_client_ping():
    client = await get_client()
    result = await client.admin.command("ping")
    assert result["ok"] == 1.0


#to test the insertion of a document 
async def test_mongo_connection_test_db_insert_and_find(test_db):
    await test_db["test_collection"].insert_one({"name": "test", "role": "engineer"})
    result = await test_db["test_collection"].find_one({"name": "test"})
    assert result is not None
    assert result["name"] == "test"
    assert result["role"] == "engineer"


@pytest.mark.asyncio
async def test_mongo_connection_testdb_mock_ping(test_db):
    fake_client = MagicMock()
    fake_client.admin.command = AsyncMock(return_value={"ok": 1.0})
    result = await fake_client.admin.command("ping")
    assert result["ok"] == 1.0

#tdb and mongodb 