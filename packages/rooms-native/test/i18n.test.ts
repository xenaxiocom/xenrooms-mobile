import { describe, expect, it } from 'vitest';
import de from '../locales/de.json';
import en from '../locales/en.json';
import ru from '../locales/ru.json';
import uk from '../locales/uk.json';
import { format } from '../src/i18n/format';
import { createTranslator, type Messages, messageKeys, pickLocale } from '../src/i18n/index';

describe('messages', () => {
  it('fills arguments and leaves unknown ones', () => {
    expect(format('Hallo {name}', { name: 'Anna' })).toBe('Hallo Anna');
    expect(format('Hallo {name}')).toBe('Hallo {name}');
  });

  it('picks the plural form of the language', () => {
    const msg = '{count, plural, =0 {keine} one {# Nachricht von {name}} other {# Nachrichten}}';
    expect(format(msg, { count: 0 }, 'de')).toBe('keine');
    expect(format(msg, { count: 1, name: 'Max' }, 'de')).toBe('1 Nachricht von Max');
    expect(format(msg, { count: 5 }, 'de')).toBe('5 Nachrichten');
  });

  it('German, then English, then the key; the app adds its own keys', () => {
    const t = createTranslator('de', { de: { app: { name: 'XenRooms' } }, en: { app: { name: 'XenRooms', only_en: 'Only English' } } });
    expect(t('app.name')).toBe('XenRooms');
    expect(t('app.only_en')).toBe('Only English');
    expect(t('no.such.key')).toBe('no.such.key');
    expect(t('common.cancel')).toBe((de as { common: { cancel: string } }).common.cancel);
  });

  it('German, Russian and Ukrainian devices get their language, everything else English', () => {
    expect(pickLocale(['de-AT', 'en-US'])).toBe('de');
    expect(pickLocale(['fr-FR', 'en-GB'])).toBe('en');
    expect(pickLocale(['uk-UA'])).toBe('uk');
    expect(pickLocale(['ru_RU', 'de-DE'])).toBe('ru');
    expect(pickLocale(['fr-FR'])).toBe('en');
    expect(pickLocale([])).toBe('en');
  });

  it('picks the Russian and Ukrainian plural forms', () => {
    const msg = '{count, plural, one {# сообщение} few {# сообщения} many {# сообщений} other {# сообщения}}';
    expect(format(msg, { count: 1 }, 'ru')).toBe('1 сообщение');
    expect(format(msg, { count: 3 }, 'ru')).toBe('3 сообщения');
    expect(format(msg, { count: 11 }, 'ru')).toBe('11 сообщений');
    const uk1 = '{count, plural, one {# повідомлення} few {# повідомлення} many {# повідомлень} other {# повідомлення}}';
    expect(format(uk1, { count: 25 }, 'uk')).toBe('25 повідомлень');
  });

  it('the copied texts of the web client have the same keys in German and English', () => {
    expect(messageKeys(de as Messages).sort()).toEqual(messageKeys(en as Messages).sort());
    expect(messageKeys(de as Messages).length).toBeGreaterThan(500);
    expect(messageKeys(ru as Messages).sort()).toEqual(messageKeys(en as Messages).sort());
    expect(messageKeys(uk as Messages).sort()).toEqual(messageKeys(en as Messages).sort());
  });
});
