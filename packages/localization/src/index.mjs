export const SUPPORTED_LOCALES = Object.freeze(['es-419', 'es-AR', 'es-MX', 'es-ES', 'en-US', 'en-GB']);
export const DEFAULT_LOCALE = 'es-AR';

const LOCALE_FALLBACKS = Object.freeze({
    'es-419': 'es-AR',
    'es-AR': 'es-419',
    'es-MX': 'es-419',
    'es-ES': 'es-419',
    'en-US': 'en-GB',
    'en-GB': 'en-US',
});

export function normalizeLocale(locale, fallback = DEFAULT_LOCALE) {
    if (SUPPORTED_LOCALES.includes(locale)) return locale;
    return SUPPORTED_LOCALES.includes(fallback) ? fallback : DEFAULT_LOCALE;
}

export function resolveLocale(requested, available = SUPPORTED_LOCALES, fallback = DEFAULT_LOCALE) {
    const candidate = String(requested ?? '').trim();
    if (available.includes(candidate)) return candidate;
    const base = candidate.split('-')[0].toLowerCase();
    if (base) {
        const matching = available.find((locale) => locale.split('-')[0].toLowerCase() === base);
        if (matching) return matching;
    }
    return available.includes(fallback) ? fallback : available[0] ?? DEFAULT_LOCALE;
}

export function formatNumber(value, locale = DEFAULT_LOCALE, options = {}) {
    return new Intl.NumberFormat(normalizeLocale(locale), options).format(value);
}

export function formatDate(value, locale = DEFAULT_LOCALE, options = {}) {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) throw new TypeError('A valid date is required.');
    return new Intl.DateTimeFormat(normalizeLocale(locale), options).format(date);
}

export function formatDateTime(value, locale = DEFAULT_LOCALE, options = {}) {
    return formatDate(value, locale, { dateStyle: 'medium', timeStyle: 'short', ...options });
}

export function formatCurrency(value, currency, locale = DEFAULT_LOCALE, options = {}) {
    if (!currency || typeof currency !== 'string') throw new TypeError('A three-letter currency code is required.');
    return new Intl.NumberFormat(normalizeLocale(locale), { style: 'currency', currency, ...options }).format(value);
}

export function formatRelativeTime(value, unit, locale = DEFAULT_LOCALE, options = {}) {
    return new Intl.RelativeTimeFormat(normalizeLocale(locale), { numeric: 'auto', ...options }).format(value, unit);
}

export function getPluralCategory(value, locale = DEFAULT_LOCALE, options = {}) {
    return new Intl.PluralRules(normalizeLocale(locale), options).select(value);
}
