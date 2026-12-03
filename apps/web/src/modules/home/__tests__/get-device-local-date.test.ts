import { getDeviceLocalDate } from '../utils/get-device-local-date';

describe('getDeviceLocalDate', () => {
  it('formats the calendar fields in the device local timezone', () => {
    const date = new Date(2026, 10, 27, 0, 15, 0);

    expect(getDeviceLocalDate(date)).toBe('2026-11-27');
  });

  it('pads single-digit month and day values', () => {
    const date = new Date(2026, 0, 5, 23, 45, 0);

    expect(getDeviceLocalDate(date)).toBe('2026-01-05');
  });
});
