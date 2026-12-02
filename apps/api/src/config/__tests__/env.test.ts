import { getApiEnvironment } from '@config/env.js';

const DOC_TOGGLE_KEYS = ['NODE_ENV', 'API_DOCS_ENABLED'] as const;
type DocToggleKey = (typeof DOC_TOGGLE_KEYS)[number];
const originalValues = new Map<DocToggleKey, string | undefined>(
  DOC_TOGGLE_KEYS.map((key) => [key, process.env[key]]),
);

function setEnvironment(values: Partial<Record<DocToggleKey, string>>): void {
  for (const key of DOC_TOGGLE_KEYS) {
    const value = values[key];
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
}

afterEach(() => {
  setEnvironment(Object.fromEntries(originalValues) as Partial<Record<DocToggleKey, string>>);
});

describe('API environment', () => {
  it('enables docs by default outside production', () => {
    setEnvironment({ NODE_ENV: 'development' });

    expect(getApiEnvironment().API_DOCS_ENABLED).toBe(true);
  });

  it('disables docs by default in production', () => {
    setEnvironment({ NODE_ENV: 'production' });

    expect(getApiEnvironment().API_DOCS_ENABLED).toBe(false);
  });

  it('accepts explicit documentation overrides', () => {
    setEnvironment({ NODE_ENV: 'production', API_DOCS_ENABLED: 'true' });
    expect(getApiEnvironment().API_DOCS_ENABLED).toBe(true);

    setEnvironment({ NODE_ENV: 'development', API_DOCS_ENABLED: '0' });
    expect(getApiEnvironment().API_DOCS_ENABLED).toBe(false);
  });
});
