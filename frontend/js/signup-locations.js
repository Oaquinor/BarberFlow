"use strict";
(() => {
  const country = document.getElementById('country');
  const region = document.getElementById('state');
  const city = document.getElementById('city');
  const status = document.getElementById('locationStatus');
  const retry = document.getElementById('retryLocations');
  if (!country || !region || !city) return;
  const root = (window.KINGFLOW_CONFIG?.apiBaseUrl || window.location.origin).replace(/\/$/, '');
  let countries = [], regions = [], cities = [];
  let regionRequest = 0, cityRequest = 0;
  let retryAction = loadCountries;
  const displayNames = new Intl.DisplayNames(['es'], {type:'region'});
  function reset(select, placeholder) {
    select.replaceChildren(new Option(placeholder, ''));
    select.disabled = true;
  }
  function populate(select, items, key, placeholder, label = item => item.name) {
    reset(select, placeholder);
    items.slice().sort((a,b) => label(a).localeCompare(label(b),'es')).forEach(item => select.add(new Option(label(item), String(item[key]))));
    select.disabled = document.getElementById('signupForm')?.dataset.registrationClosed === 'true';
  }
  async function fetchItems(path) {
    const response = await fetch(root + '/api/v1/locations/' + path, {signal:AbortSignal.timeout(15000)});
    const data = await response.json();
    if (!response.ok || !Array.isArray(data.items)) throw new Error('No se pudo cargar el catálogo de ubicaciones. Vuelve a intentarlo.');
    return data.items;
  }
  function loading(text, action) { status.textContent = text; retry.hidden = true; retryAction = action; }
  function failed(error) { status.textContent = error.message || 'No se pudo consultar el catálogo. Vuelve a intentarlo.'; retry.hidden = false; }
  async function loadCountries() {
    loading('Cargando países…', loadCountries);
    try {
      countries = await fetchItems('countries');
      populate(country,countries,'code','Selecciona tu país',item => displayNames.of(item.code) || item.name);
      status.textContent = 'Selecciona el país donde está tu barbería.';
    } catch (error) { failed(error); }
  }
  async function loadRegions() {
    const sequence = ++regionRequest; ++cityRequest;
    regions = []; cities = [];
    reset(region,'Cargando provincias…'); reset(city,'Selecciona primero una provincia');
    if (!country.value) { reset(region,'Selecciona primero un país'); status.textContent = 'Selecciona tu país.'; return; }
    const code = country.value;
    loading('Cargando provincias / estados…', loadRegions);
    try {
      const items = await fetchItems(encodeURIComponent(code) + '/regions');
      if (sequence !== regionRequest || code !== country.value) return;
      regions = items;
      populate(region,regions,'id','Selecciona tu provincia / estado');
      status.textContent = items.length ? 'Selecciona la provincia o estado de tu barbería.' : 'El catálogo no tiene provincias para este país. Prueba otra ubicación.';
    } catch (error) { if (sequence === regionRequest) failed(error); }
  }
  async function loadCities() {
    const sequence = ++cityRequest;
    cities = []; reset(city,'Cargando ciudades…');
    if (!region.value) { reset(city,'Selecciona primero una provincia'); return; }
    const code = country.value, id = region.value;
    loading('Cargando ciudades / municipios…', loadCities);
    try {
      const items = await fetchItems(`${encodeURIComponent(code)}/regions/${encodeURIComponent(id)}/cities`);
      if (sequence !== cityRequest || code !== country.value || id !== region.value) return;
      cities = items; populate(city,cities,'id','Selecciona tu ciudad / municipio');
      status.textContent = items.length ? 'Selecciona la localidad. Escribe la calle y el número en Dirección.' : 'No hay ciudades disponibles en esta provincia. Selecciona otra provincia cercana.';
    } catch (error) { if (sequence === cityRequest) failed(error); }
  }
  country.addEventListener('change',loadRegions);
  region.addEventListener('change',loadCities);
  retry.addEventListener('click',() => retryAction());
  window.KingFlowLocations = {
    getSelection() {
      const selectedCountry = countries.find(row => row.code === country.value);
      const selectedRegion = regions.find(row => String(row.id) === region.value);
      const selectedCity = cities.find(row => String(row.id) === city.value);
      if (!selectedCountry || !selectedRegion || !selectedCity || country.disabled || region.disabled || city.disabled) return null;
      return { country:selectedCountry.name, state:selectedRegion.name, city:selectedCity.name, location_country_code:selectedCountry.code, location_region_id:selectedRegion.id, location_city_id:selectedCity.id };
    },
  };
  void loadCountries();
})();
