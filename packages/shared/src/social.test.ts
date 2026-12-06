import { describe, expect, it } from 'vitest';
import { cleanSocialLinks, socialLinkError } from './social';

describe('socialLinkError', () => {
  it('accepts https links and empty values', () => {
    expect(socialLinkError('https://www.linkedin.com/in/sidi')).toBeUndefined();
    expect(socialLinkError('  https://github.com/sidi ')).toBeUndefined();
    expect(socialLinkError('')).toBeUndefined();
    expect(socialLinkError('   ')).toBeUndefined();
  });

  it('refuses email addresses and phone numbers', () => {
    expect(socialLinkError('mailto:me@example.com')).toMatch(/Email addresses and phone numbers/);
    expect(socialLinkError('TEL:+31612345678')).toMatch(/Email addresses and phone numbers/);
  });

  it('refuses links that are not https', () => {
    expect(socialLinkError('http://github.com/sidi')).toMatch(/https/);
    expect(socialLinkError('github.com/sidi')).toMatch(/https/);
    expect(socialLinkError('javascript:alert(1)')).toMatch(/https/);
    expect(socialLinkError('https://user:pass@github.com/sidi')).toMatch(/username/);
    expect(socialLinkError('https://localhost')).toMatch(/https/);
  });
});

describe('cleanSocialLinks', () => {
  it('keeps filled-in links, trimmed', () => {
    expect(cleanSocialLinks({ linkedin: ' https://a.example/x ', github: '', x: '  ' })).toEqual({
      linkedin: 'https://a.example/x',
    });
  });
});
