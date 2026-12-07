import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, formatCurrency, formatDate, formatNumber, formatRelativeTime, getPluralCategory, normalizeLocale, resolveLocale } from '../packages/localization/src/index.mjs';

test('publishes the six supported NVTS regional locales', () => {
    assert.deepEqual(SUPPORTED_LOCALES, ['es-419', 'es-AR', 'es-MX', 'es-ES', 'en-US', 'en-GB']);
    assert.equal(DEFAULT_LOCALE, 'es-AR');
});

test('normalizes requested locales and resolves language fallbacks', () => {
    assert.equal(normalizeLocale('en-GB'), 'en-GB');
    assert.equal(normalizeLocale('fr-FR'), 'es-AR');
    assert.equal(resolveLocale('es-CO'), 'es-419');
    assert.equal(resolveLocale('en-AU'), 'en-US');
});

test('formats numbers, dates, currencies and relative time with locale-aware Intl APIs', () => {
    assert.match(formatNumber(1234.5, 'es-AR'), /1\.234,5/);
    assert.ok(formatDate(new Date('2026-01-02T12:00:00Z'), 'en-GB').length > 0);
    assert.match(formatCurrency(1234.5, 'USD', 'en-US'), /\$/);
    assert.ok(formatRelativeTime(-1, 'day', 'es-ES').length > 0);
    assert.equal(getPluralCategory(1, 'en-US'), 'one');
});
