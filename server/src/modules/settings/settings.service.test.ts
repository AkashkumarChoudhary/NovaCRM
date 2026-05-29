import { describe, it, expect } from 'vitest';
import { settingsService } from './settings.service';

describe('settingsService customFields', () => {
  it('returns an empty config by default', async () => {
    const cfg = await settingsService.getCustomFields();
    expect(cfg).toEqual({ contact: [], company: [], deal: [] });
  });
  it('saves and reads back a custom-fields config', async () => {
    await settingsService.setCustomFields({
      contact: [{ key: 'linkedin', label: 'LinkedIn', type: 'text' }],
      company: [], deal: [],
    });
    const cfg = await settingsService.getCustomFields();
    expect(cfg.contact[0].key).toBe('linkedin');
  });
});
