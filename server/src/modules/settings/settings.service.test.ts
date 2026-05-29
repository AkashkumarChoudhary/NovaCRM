import { describe, it, expect } from 'vitest';
import { settingsService } from './settings.service';
import { prisma } from '../../config/prisma';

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
  it('returns EMPTY when the stored config is malformed', async () => {
    const malformed = { contact: 'not-an-array', unexpected: true };
    await prisma.setting.upsert({
      where: { key: 'customFields' },
      update: { value: malformed },
      create: { key: 'customFields', value: malformed },
    });
    const cfg = await settingsService.getCustomFields();
    expect(cfg).toEqual({ contact: [], company: [], deal: [] });
  });
});
