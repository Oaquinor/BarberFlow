"""Public location catalog. External CC0 data, bounded process cache, no SQL tables."""
from collections import OrderedDict
from threading import RLock
from time import monotonic
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
import json
import math
from fastapi import HTTPException
from tzfpy import get_tz

_BASE = 'https://api.placedb.org/v1/'
_cache = OrderedDict()
_lock = RLock()
_TTL = 3600


def _fetch(path):
    with _lock:
        cached = _cache.get(path)
        if cached and monotonic() - cached[0] < _TTL:
            _cache.move_to_end(path)
            return cached[1]
        try:
            request = Request(_BASE + path, headers={'User-Agent': 'KingFlowBarber/1.0', 'Accept': 'application/json'})
            with urlopen(request, timeout=10) as response:
                raw = response.read(8 * 1024 * 1024 + 1)
            if len(raw) > 8 * 1024 * 1024:
                raise ValueError('Catalog response too large')
            data = json.loads(raw)
            if not isinstance(data, dict):
                raise ValueError('Invalid catalog')
        except HTTPError as exc:
            if exc.code == 404:
                raise HTTPException(404, 'Ubicación no encontrada en el catálogo') from exc
            raise HTTPException(503, 'No se pudo consultar el catálogo de ubicaciones. Intenta de nuevo.') from exc
        except (URLError, TimeoutError, ValueError, OSError) as exc:
            raise HTTPException(503, 'No se pudo consultar el catálogo de ubicaciones. Intenta de nuevo.') from exc
        _cache[path] = (monotonic(), data)
        _cache.move_to_end(path)
        while len(_cache) > 32:
            _cache.popitem(last=False)
        return data


def countries():
    return [{'code': row['code'], 'name': row['name']} for row in _fetch('countries.json').get('countries', [])]


def regions(country_code):
    return [{'id': row['id'], 'name': row['name']} for row in _fetch(f'regions/{country_code}.json').get('regions', [])]


def cities(country_code, region_id):
    return [{'id': row['id'], 'name': row['name']} for row in _fetch(f'cities/{country_code}/{region_id}.json').get('settlements', [])]


def resolve(country_code, region_id, city_id):
    country = next((row for row in countries() if row['code'] == country_code), None)
    region = next((row for row in regions(country_code) if row['id'] == region_id), None)
    city = next((row for row in _fetch(f'cities/{country_code}/{region_id}.json').get('settlements', []) if row['id'] == city_id), None)
    if not country or not region or not city:
        raise HTTPException(422, 'Selecciona un país, provincia y ciudad válidos')
    try:
        longitude, latitude = float(city['lon']), float(city['lat'])
        if not math.isfinite(longitude) or not math.isfinite(latitude) or not -180 <= longitude <= 180 or not -90 <= latitude <= 90:
            raise ValueError('Invalid coordinates')
        zone = get_tz(longitude, latitude)
        ZoneInfo(zone)
    except (KeyError, TypeError, ValueError, ZoneInfoNotFoundError) as exc:
        raise HTTPException(422, 'No se pudo determinar la hora local de esa ciudad. Selecciona otra localidad cercana.') from exc
    return {'country': country['name'], 'state': region['name'], 'city': city['name'], 'timezone': zone}
