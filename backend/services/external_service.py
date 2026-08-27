import time

import httpx
from fastapi import HTTPException

import config

# tiny in-memory cache so we don't hammer the public api on every page load
_cache = {"data": None, "at": 0.0}
CACHE_SECONDS = 300


async def fetch_external_users() -> list[dict]:
    if _cache["data"] is not None and time.time() - _cache["at"] < CACHE_SECONDS:
        return _cache["data"]

    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get(config.EXTERNAL_USERS_API)
            resp.raise_for_status()
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="External API timed out")
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail="Could not reach external API")

    try:
        results = resp.json().get("results", [])
        users = [
            {
                "name": f"{u['name']['first']} {u['name']['last']}",
                "email": u["email"],
                "location": f"{u['location']['city']}, {u['location']['country']}",
                "picture": u["picture"]["thumbnail"],
            }
            for u in results
        ]
    except (KeyError, ValueError):
        raise HTTPException(status_code=502, detail="Unexpected response from external API")

    _cache["data"] = users
    _cache["at"] = time.time()
    return users
