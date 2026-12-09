// Takes the screenshots in docs/screenshots from a running preview server
// (make screenshots does it all). Games are built with the real domain
// (Node runs the TypeScript directly, see examples.mjs) and loaded through
// localStorage, so the pictures always show legal, realistic boards.
//
// Env: BASE (default http://localhost:4173/ludo-mesa/), CHROME (path to a
// Chrome/Chromium binary), PLAYWRIGHT (module to import playwright-core from).

import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { describeOption } from '../src/ui/format.ts';
import { beforeFirstFinish, beforeLock, bonusGame, finishedGame, midGame, turboGame } from './examples.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright-core');
const BASE = process.env.BASE ?? 'http://localhost:4173/ludo-mesa/';
const OUT = fileURLToPath(new URL('../docs/screenshots/', import.meta.url));

const mid = midGame();
const bonus = bonusGame();
const finish = beforeFirstFinish();
const lock = beforeLock();
const finished = finishedGame();
const turbo = turboGame();

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome' });
await mkdir(OUT, { recursive: true });

const saveOf = (game) => JSON.stringify({ schemaVersion: 2, savedAt: '2026-12-04T21:30:00.000Z', game });

const VIEWPORTS = {
  // A phone, upright.
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true },
  // A tablet lying on the table: the main use.
  tablet: { viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, hasTouch: true },
};

/**
 * One screenshot. `game` is saved before the page loads and opened from the
 * resume screen (`resume: false` stops there); `saved` stores raw text
 * instead. `before` interacts with the page; `full` takes the whole page.
 */
async function shoot(name, { device, theme, game, saved, resume = true, before, full = false }) {
  // Animations off (the CSS honors prefers-reduced-motion), so every run
  // gives the same pictures; a fixed locale and time zone for the dates.
  const context = await browser.newContext({
    ...VIEWPORTS[device],
    colorScheme: theme,
    reducedMotion: 'reduce',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  });
  // Desktop Chrome on Linux has no share sheet: sharing copies to the clipboard.
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const page = await context.newPage();
  await page.goto(BASE);
  await page.evaluate(
    ([raw, theme]) => {
      localStorage.clear();
      localStorage.setItem('ludo-mesa:theme', theme);
      if (raw !== null) localStorage.setItem('ludo-mesa:game', raw);
    },
    [saved ?? (game === undefined ? null : saveOf(game)), theme],
  );
  await page.reload();
  if (game !== undefined && resume) await page.getByRole('button', { name: /Continuar partida|Ver resultado/ }).click();
  await before?.(page);
  await page.screenshot({ path: `${OUT}${name}.png`, fullPage: full });
  await context.close();
  console.log(`docs/screenshots/${name}.png`);
}

const roll = (value) => (page) => page.getByRole('button', { name: `Saiu ${value}`, exact: true }).click();
const fillPlayers = async (page) => {
  await page.getByLabel('Verde', { exact: true }).check();
  await page.getByLabel('Azul', { exact: true }).check();
  for (const [color, name] of [['vermelho', 'Ana'], ['verde', 'Bia'], ['amarelo', 'Caio'], ['azul', 'Duda']]) {
    await page.getByLabel(`Nome de quem joga com o ${color}`).fill(name);
  }
  await page.evaluate(() => document.activeElement?.blur());
};
const finishFirst = async (page) => {
  await roll(finish.roll)(page);
  await page.locator('.option', { hasText: 'chega ao centro' }).first().click();
  await page.getByRole('dialog').waitFor();
};

// Setup
await shoot('setup-phone', { device: 'phone', theme: 'light', before: fillPlayers, full: true });
await shoot('setup-phone-dark', { device: 'phone', theme: 'dark', before: fillPlayers });
await shoot('setup-tablet', { device: 'tablet', theme: 'light', before: fillPlayers });
await shoot('rules-editor-phone', {
  device: 'phone',
  theme: 'light',
  before: (page) => page.getByRole('radio', { name: /Personalizado/ }).click({ force: true }),
});

// Game
await shoot('game-tablet', { device: 'tablet', theme: 'light', game: mid.game, before: roll(mid.roll) });
await shoot('game-tablet-dark', { device: 'tablet', theme: 'dark', game: mid.game, before: roll(mid.roll) });
await shoot('game-phone', { device: 'phone', theme: 'light', game: mid.game });
await shoot('game-phone-pick', { device: 'phone', theme: 'light', game: mid.game, before: roll(mid.roll), full: true });
await shoot('game-phone-dark', { device: 'phone', theme: 'dark', game: mid.game, before: roll(mid.roll) });
await shoot('game-phone-bonus', { device: 'phone', theme: 'light', game: bonus, full: true });
await shoot('game-tablet-finish', { device: 'tablet', theme: 'light', game: finish.game, before: finishFirst });
// The move that locks the next player behind a tower: their turn passes at once.
await shoot('game-tablet-locked', {
  device: 'tablet',
  theme: 'light',
  game: lock.game,
  before: async (page) => {
    await roll(lock.roll)(page);
    await page.locator('.option').filter({ hasText: describeOption(lock.game.config, lock.option, lock.roll) }).click();
    await page.locator('.toast').waitFor();
  },
});

// Result
await shoot('result-phone', { device: 'phone', theme: 'light', game: finished, full: true });
await shoot('result-phone-dark', { device: 'phone', theme: 'dark', game: finished });
await shoot('result-phone-turbo', { device: 'phone', theme: 'light', game: turbo });
await shoot('result-tablet', {
  device: 'tablet',
  theme: 'light',
  game: finished,
  before: async (page) => {
    await page.getByRole('button', { name: 'Compartilhar resultado' }).click();
    await page.getByText('Resultado copiado').waitFor();
  },
});

// Rules, saved games, dialogs
const openRules = (page) => page.getByRole('button', { name: 'Regras', exact: true }).click();
await shoot('rules-phone', { device: 'phone', theme: 'light', before: openRules });
await shoot('rules-tablet', { device: 'tablet', theme: 'dark', game: mid.game, before: openRules });
await shoot('resume-phone', { device: 'phone', theme: 'light', game: mid.game, resume: false });
await shoot('invalid-save-phone', { device: 'phone', theme: 'light', saved: '{"schemaVersion":1,"game":{"moves":"?"}}' });
await shoot('discard-phone', {
  device: 'phone',
  theme: 'dark',
  game: mid.game,
  before: (page) => page.getByRole('button', { name: 'Descartar' }).click(),
});

await browser.close();
