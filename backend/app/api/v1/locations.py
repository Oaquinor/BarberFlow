"""Read-only location reference endpoints; no catalog is persisted in MySQL."""
from fastapi import APIRouter, Path
from app.services import location_catalog

router = APIRouter(prefix='/locations', tags=['Locations'])

@router.get('/countries')
def country_list():
    return {'items': location_catalog.countries(), 'source': 'https://placedb.org/'}

@router.get('/{country_code}/regions')
def region_list(country_code: str = Path(pattern=r'^[A-Z]{2}$')):
    return {'items': location_catalog.regions(country_code)}

@router.get('/{country_code}/regions/{region_id}/cities')
def city_list(country_code: str = Path(pattern=r'^[A-Z]{2}$'), region_id: int = Path(ge=0)):
    return {'items': location_catalog.cities(country_code, region_id)}
