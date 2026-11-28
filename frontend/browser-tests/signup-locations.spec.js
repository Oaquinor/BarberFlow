const {test,expect}=require('@playwright/test');
const countries={items:[{code:'DO',name:'Dominican Republic'},{code:'US',name:'United States'}]};
test('signup uses linked selectors and submits identifiers without asking for timezone or postal code',async({page})=>{
 let payload;
 await page.route('**/api/v1/saas/registration-status',r=>r.fulfill({json:{registrations_enabled:true,free_period_days:30}}));
 await page.route('**/api/v1/locations/**',r=>{
  const url=new URL(r.request().url());
  let data=countries;
  if(url.pathname.endsWith('/regions')) data={items:[{id:1,name:'Distrito Nacional'}]};
  if(url.pathname.endsWith('/cities')) data={items:[{id:10,name:'Santo Domingo'}]};
  return r.fulfill({json:data});
 });
 await page.route('**/api/v1/saas/register',r=>{payload=r.request().postDataJSON();return r.fulfill({status:422,json:{detail:'Test registration not persisted'}});});
 await page.goto('/signup.html');
 await expect(page.locator('#timezone')).toHaveCount(0);
 await expect(page.locator('#postal_code')).toHaveCount(0);
 await page.getByLabel('País',{exact:true}).selectOption('DO');
 await page.getByLabel('Provincia / Estado').selectOption('1');
 await page.getByLabel('Ciudad / Municipio').selectOption('10');
 for(const [id,value] of Object.entries({owner_first_name:'Demo',owner_last_name:'Owner',owner_email:'owner@example.com',owner_password:'ExamplePassword123',owner_phone:'8095550101',barbershop_name:'Demo Shop',barbershop_email:'shop@example.com',barbershop_phone:'8095550102',address_line1:'Calle 123'})) await page.locator('#'+id).fill(value);
 await page.getByRole('button',{name:'Crear cuenta y barbería'}).click();
 await expect(page.locator('#result')).toContainText('Test registration not persisted');
 expect(payload).toMatchObject({country:'Dominican Republic',state:'Distrito Nacional',city:'Santo Domingo',location_country_code:'DO',location_region_id:1,location_city_id:10,currency:'DOP'});
 expect(payload).not.toHaveProperty('timezone');expect(payload).not.toHaveProperty('postal_code');
 await page.getByLabel('País',{exact:true}).selectOption('US');
 await expect(page.getByLabel('Ciudad / Municipio')).toHaveValue('');
 await expect(page.getByLabel('Ciudad / Municipio')).toBeDisabled();
});

test('catalog failure explains the issue and retry restores country selection',async({page})=>{
 let fail=true;
 await page.route('**/api/v1/saas/registration-status',r=>r.fulfill({json:{registrations_enabled:true}}));
 await page.route('**/api/v1/locations/countries',r=>r.fulfill(fail?{status:503,json:{detail:'Unavailable'}}:{json:countries}));
 await page.goto('/signup.html');
 await expect(page.locator('#retryLocations')).toBeVisible();
 await expect(page.getByLabel('País',{exact:true})).toBeDisabled();
 fail=false;await page.locator('#retryLocations').click();
 await expect(page.getByLabel('País',{exact:true})).toBeEnabled();
 await page.setViewportSize({width:320,height:800});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 await page.screenshot({path:'test-results/signup-location-mobile.png',fullPage:true});
});
