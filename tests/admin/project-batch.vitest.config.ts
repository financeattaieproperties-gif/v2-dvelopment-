import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/admin/project-batch.validation.test.ts'],
  },
});
