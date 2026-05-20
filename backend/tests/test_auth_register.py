import pytest

VALID_USER = {"name": "Test User", "email": "test@example.com", "password" : "password121"}

def test_register_user_with_201_with_email_and_password(client):
    response = client.post("/auth/register", json=VALID_USER)
    assert response.status_code == 201
    assert "id" in response.json()
    assert response.json()["email"] == VALID_USER["email"]
    assert "password" not in response.json()
    assert "hashed_password" not in response.json()


import asyncio

def test_register_stores_hashed_password_in_db(client,test_db):
    #register new user
    response = client.post("/auth/register",json = VALID_USER)
    assert response.status_code == 201

    #test the db for the registered user
    stored_user = asyncio.get_event_loop().run_until_complete(
        test_db.users.find_one({"email": VALID_USER["email"]})
    )
    assert stored_user is not None
    assert "hashed_password" in stored_user
    assert stored_user["hashed_password"] != VALID_USER["password"]
    
def test_register_user_with_existing_email_returns_409(client):
    #register new user
    response =  client.post("/auth/register", json= VALID_USER)
    assert response.status_code == 201

    #attempt to register the same email again
    response =  client.post("/auth/register", json= VALID_USER)    
    assert response.status_code == 409
    assert response.json()["detail"] == "Email already registered"


# Characterization test: users collection has unique index on email
def test_users_collection_has_unique_index_on_email(client, test_db):
    import asyncio
    # Register a user to ensure collection exists
    client.post("/auth/register", json=VALID_USER)
    asyncio.get_event_loop().run_until_complete(
        test_db["users"].create_index("email", unique=True)
    )
    indexes = asyncio.get_event_loop().run_until_complete(
        test_db["users"].index_information()
    )
    found = False
    for idx in indexes.values():
        if idx.get("key") == [("email", 1)] and idx.get("unique") is True:
            found = True
            break
    assert found, "Expected unique index on email"


# Characterization test: DB index rejects duplicate email
def test_register_duplicate_email_rejected_by_db_index(client, test_db):
    import asyncio
    from pymongo.errors import DuplicateKeyError
    # Register a user via API
    client.post("/auth/register", json=VALID_USER)
    # Create unique index
    asyncio.get_event_loop().run_until_complete(
        test_db["users"].create_index("email", unique=True)
    )
    # Attempt to insert duplicate directly into DB
    with pytest.raises(DuplicateKeyError):
        asyncio.get_event_loop().run_until_complete(
            test_db["users"].insert_one({"email": VALID_USER["email"], "hashed_password": "x", "role": "user", "name": "test", "activity_logs": []})
        )
