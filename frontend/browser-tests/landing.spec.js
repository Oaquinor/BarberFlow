const {test,expect}=require('@playwright/test');

test('product landing connects existing entry points and has keyboard-operable demo tabs',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/v1/saas/registration-status',route=>route.fulfill({json:{registrations_enabled:true,free_period_days:14}}));
 await page.goto('/landing.html');
 await expect(page.getByRole('heading',{level:1})).toContainText('El talento es tuyo.');
 await expect(page.locator('#registration-note')).toContainText('14 días');
 await expect(page.getByRole('link',{name:'Iniciar sesión',exact:true}).first()).toHaveAttribute('href','/index.html');
 for(const link of await page.locator('[data-register-link]').all()) await expect(link).toHaveAttribute('href','/signup.html');
 await page.getByRole('tab',{name:'Recibe reservas'}).click();
 await expect(page.getByRole('tabpanel')).toContainText('Tu próximo cliente empieza en tu página.');
 await page.getByRole('tab',{name:'Recibe reservas'}).press('ArrowRight');
 await expect(page.getByRole('tab',{name:'Revisa la caja'})).toBeFocused();
 await expect(page.getByRole('tab',{name:'Revisa la caja'})).toHaveAttribute('aria-selected','true');
 await expect(page.getByRole('tabpanel')).toContainText('Esperado y declarado');
 await page.locator('#preguntas summary').filter({hasText:'¿Puedo poner mis fotos, precios y colores?'}).click();
 await expect(page.getByText('Sí. Desde el panel puedes configurar',{exact:false})).toBeVisible();
 for(const width of [320,390,768,1366]){
  await page.setViewportSize({width,height:900});
  const metrics=await page.evaluate(()=>({viewport:document.documentElement.clientWidth,document:document.documentElement.scrollWidth}));
  expect(metrics.document).toBeLessThanOrEqual(metrics.viewport+1);
  if([390,1366].includes(width)) await page.screenshot({path:`test-results/kingflow-landing-${width}.png`,fullPage:true});
 }
 expect(errors).toEqual([]);
});

test('landing respects closed registration without inventing an offer',async({page})=>{
 await page.route('**/api/v1/saas/registration-status',route=>route.fulfill({json:{registrations_enabled:false,free_period_days:30}}));
 await page.goto('/landing.html');
 await expect(page.locator('#registration-note')).toContainText('temporalmente cerrado');
 await expect(page.locator('#registration-note')).not.toContainText('30');
 const cta=page.locator('#planes [data-register-link]');
 await expect(cta).toHaveAttribute('aria-disabled','true');
 await expect(page.getByRole('link',{name:'Ya tengo cuenta'})).toHaveAttribute('href','/index.html');
});

test('landing preserves access links if registration status cannot be read',async({page})=>{
 await page.route('**/api/v1/saas/registration-status',route=>route.fulfill({status:503,json:{detail:'Unavailable'}}));
 await page.goto('/landing.html');
 await expect(page.locator('#registration-note')).toContainText('condiciones vigentes');
 await expect(page.locator('#planes [data-register-link]')).not.toHaveAttribute('aria-disabled','true');
});
