import { prisma } from '../../config/prisma';
import { customFieldsConfig, CustomFieldsConfig } from './settings.schemas';

const KEY = 'customFields';
const EMPTY: CustomFieldsConfig = { contact: [], company: [], deal: [] };

export const settingsService = {
  async getCustomFields(): Promise<CustomFieldsConfig> {
    const row = await prisma.setting.findUnique({ where: { key: KEY } });
    if (!row) return EMPTY;
    const parsed = customFieldsConfig.safeParse(row.value);
    return parsed.success ? parsed.data : EMPTY;
  },
  async setCustomFields(config: CustomFieldsConfig): Promise<CustomFieldsConfig> {
    const value = customFieldsConfig.parse(config);
    await prisma.setting.upsert({ where: { key: KEY }, update: { value }, create: { key: KEY, value } });
    return value;
  },
};
