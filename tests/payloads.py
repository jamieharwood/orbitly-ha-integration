"""Sample Orbitly payloads shaped like the public endpoints."""

from __future__ import annotations

SAMPLE_DATA: dict[str, object] = {
    "moonPhaseName": "Waxing Crescent",
    "moonIlluminationPercent": 4,
    "moonAgeDays": 2,
    "daysUntilFullMoon": 13,
    "nextNewMoon": "2027-01-07T20:23:31Z",
    "nextFullMoon": "2026-12-24T01:34:36Z",
    "issAltitudeKm": 423.80468662701605,
    "tiangongAltitudeKm": 393.52378595718073,
    "hubbleAltitudeKm": 475.24217180725645,
    "starlinkSatelliteCount": 12354,
    "totalSatellitesInOrbit": 25746,
    "auroraKpIndex": 0.67,
    "issCrew": 7,
    "totalPeopleInSpace": 10,
    "craftOccupancy": {"Crew-13 Dragon": 4, "Soyuz MS-29": 3},
    "lastUpdated": "2026-12-11T00:00:00",
    "sunriseTime": "07:55",
    "sunsetTime": "15:51",
}

SAMPLE_EVENTS: list[dict[str, object]] = [
    {
        "kind": "meteor_shower",
        "key": "geminids",
        "name": "Geminids",
        "date": "2026-12-14",
        "daysFromToday": 3,
        "detail": "up to ~150/hr · Moon 21% lit (dark skies)",
        "zhr": 150,
        "moonLitPercent": 21,
    },
    {
        "kind": "meteor_shower",
        "key": "past_shower",
        "name": "Past Shower",
        "date": "2026-12-01",
        "daysFromToday": -10,
        "detail": "already peaked",
        "zhr": 5,
        "moonLitPercent": 10,
    },
    {
        "kind": "solar_eclipse",
        "key": "solar_annular",
        "name": "Annular solar eclipse",
        "date": "2027-02-06",
        "daysFromToday": 57,
        "detail": "South America, Atlantic, Africa (partial)",
    },
    {
        "kind": "lunar_eclipse",
        "key": "lunar_penumbral",
        "name": "Penumbral lunar eclipse",
        "date": "2027-02-20",
        "daysFromToday": 71,
        "detail": "Americas, Europe, Africa, Asia",
    },
]
