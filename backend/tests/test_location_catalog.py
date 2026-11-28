import pytest
from fastapi import HTTPException
from app.services import location_catalog as catalog
from app.schemas.platform import TenantRegistrationRequest

DATA = {
 'countries.json': {'countries': [{'code':'DO','name':'Dominican Republic'},{'code':'US','name':'United States'}]},
 'regions/DO.json': {'regions':[{'id':1,'name':'Distrito Nacional'}]},
 'cities/DO/1.json': {'settlements':[{'id':10,'name':'Santo Domingo','lat':18.4861,'lon':-69.9312}]},
 'regions/US.json': {'regions':[{'id':2,'name':'California'}]},
 'cities/US/2.json': {'settlements':[{'id':20,'name':'Los Angeles','lat':34.0522,'lon':-118.2437}]},
}

def test_city_resolves_actual_timezone_without_using_browser_or_supplied_timezone(monkeypatch):
 monkeypatch.setattr(catalog,'_fetch',lambda path:DATA[path])
 assert catalog.resolve('DO',1,10)['timezone']=='America/Santo_Domingo'
 assert catalog.resolve('US',2,20)['timezone']=='America/Los_Angeles'
 with pytest.raises(HTTPException) as error:
  catalog.resolve('DO',1,20)
 assert error.value.status_code==422


def test_registration_accepts_catalog_selection_and_omitted_postal_code():
 payload=dict(owner_email='owner@example.com',owner_password='ExamplePassword123',owner_first_name='Demo',owner_last_name='Owner',owner_phone='8095550101',barbershop_name='Demo Shop',barbershop_email='shop@example.com',barbershop_phone='8095550102',address_line1='Calle 123',country='Dominican Republic',state='Distrito Nacional',city='Santo Domingo',currency='DOP',location_country_code='DO',location_region_id=1,location_city_id=10)
 record=TenantRegistrationRequest(**payload)
 assert record.postal_code==''
 assert record.timezone is None
 with pytest.raises(ValueError):
  TenantRegistrationRequest(**{**payload,'location_city_id':None})


def test_catalog_cache_reuses_upstream_and_does_not_use_database(monkeypatch):
 calls=[]
 class Response:
  def __enter__(self):return self
  def __exit__(self,*args):pass
  def read(self,limit):return b'{"countries":[{"code":"DO","name":"Dominican Republic"}]}'
 def upstream(*args,**kwargs):calls.append(args[0].full_url);return Response()
 monkeypatch.setattr(catalog,'urlopen',upstream)
 catalog._cache.clear()
 try:
  assert catalog.countries()==catalog.countries()
  assert calls==['https://api.placedb.org/v1/countries.json']
 finally:catalog._cache.clear()
