// @ts-check
import { test, expect } from '@playwright/test';

/**
 * Escenario negativo: compra sin código postal.
 *
 * Protege: que no se pueda tramitar un pedido con datos de cliente incompletos,
 * que el cliente reciba un mensaje claro y que no pierda lo que tenía en el carrito.
 */

// saucedemo expone atributos data-test estables: getByTestId los usará en este fichero
test.use({ testIdAttribute: 'data-test' });

const BASE_URL = 'https://www.saucedemo.com/';
const USUARIO = { username: 'standard_user', password: 'secret_sauce' };
const CLIENTE = { firstName: 'Ana', lastName: 'García' }; // sin código postal a propósito
const PRODUCTO = 'Sauce Labs Backpack';

test('no permite continuar la compra sin código postal', async ({ page }) => {
  // 1. Login
  await page.goto(BASE_URL);
  await page.getByTestId('username').fill(USUARIO.username);
  await page.getByTestId('password').fill(USUARIO.password);
  await page.getByTestId('login-button').click();
  await expect(page).toHaveURL(/inventory\.html/);

  // 2. Añadir 1 producto
  const tarjeta = page.getByTestId('inventory-item').filter({ hasText: PRODUCTO });
  await tarjeta.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByTestId('shopping-cart-badge')).toHaveText('1');

  // 3. Ir al carrito y empezar el checkout
  await page.getByTestId('shopping-cart-link').click();
  await expect(page).toHaveURL(/cart\.html/);
  await page.getByTestId('checkout').click();
  await expect(page).toHaveURL(/checkout-step-one\.html/);

  // 4. Rellenar los datos dejando vacío el código postal
  await page.getByTestId('firstName').fill(CLIENTE.firstName);
  await page.getByTestId('lastName').fill(CLIENTE.lastName);
  await expect(page.getByTestId('postalCode')).toBeEmpty();
  await page.getByTestId('continue').click();

  // 5. Aparece el error y no se avanza al resumen
  await expect(page.getByTestId('error')).toBeVisible();
  await expect(page.getByTestId('error')).toContainText('Postal Code is required');
  await expect(page).toHaveURL(/checkout-step-one\.html/);
  await expect(page.getByTestId('subtotal-label')).toHaveCount(0);

  // 6. El producto sigue en el carrito
  await expect(page.getByTestId('shopping-cart-badge')).toHaveText('1');
  await page.getByTestId('shopping-cart-link').click();
  await expect(page).toHaveURL(/cart\.html/);
  const lineasCarrito = page.getByTestId('inventory-item');
  await expect(lineasCarrito).toHaveCount(1);
  await expect(lineasCarrito).toContainText(PRODUCTO);
});
