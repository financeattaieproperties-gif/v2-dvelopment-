import type { VisualConfig, LandingHeroConfig } from '../../shared/visual-config';

const STORAGE_KEY = 'attaie_visual_config_draft';
const BASE_URL = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '') + '/visual-config'
  : '/visual-config';

function rememberDraft(config: VisualConfig): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(config)); }
  catch { /* The server response remains authoritative when local storage is unavailable. */ }
}

async function confirmedResponse(response: Response): Promise<{ revision?: string }> {
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || `HTTP ${response.status}`);
  if (!data || typeof data !== 'object') throw new Error('The server returned an invalid visual configuration response.');
  return data;
}

export const visualConfigApi = {
  /**
   * Loads the current draft (or published) visual configuration.
   */
  async getConfig(): Promise<VisualConfig> {
    const response = await fetch(`${BASE_URL}/admin.php`, { credentials: 'include' });
    const data = await confirmedResponse(response) as VisualConfig;
    if (!data.projects || typeof data.projects !== 'object') throw new Error('The server returned an invalid visual configuration.');
    rememberDraft(data);
    return data;
  },

  /**
   * Saves changes to draft visual configuration.
   */
  async saveDraft(config: VisualConfig): Promise<{ success: boolean; revision: string }> {
    const updated = { ...config, updatedAt: new Date().toISOString(), revision: `rev_${Date.now()}` };
    // Preserve the user's local draft even if the server rejects the save.
    rememberDraft(updated);
    const response = await fetch(`${BASE_URL}/admin.php`, {
      method: 'PUT', credentials: 'include', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    const data = await confirmedResponse(response);
    return { success: true, revision: data.revision || updated.revision };
  },

  /**
   * Publishes the current draft to the public site.
   */
  async publish(config: VisualConfig): Promise<{ success: boolean; revision: string }> {
    const published = { ...config, updatedAt: new Date().toISOString(), revision: `pub_${Date.now()}` };
    const response = await fetch(`${BASE_URL}/admin.php`, {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(published),
    });
    const data = await confirmedResponse(response);
    rememberDraft(published);
    try { sessionStorage.setItem('attaie_visual_preview_config', JSON.stringify(published)); }
    catch { /* Publishing already succeeded; local preview storage is optional. */ }
    return { success: true, revision: data.revision || published.revision };
  },

  /**
   * Updates only landing hero background configuration.
   */
  async updateLandingHero(hero: LandingHeroConfig): Promise<void> {
    const current = await this.getConfig();
    current.landingHero = hero;
    await this.publish(current);
  },

  /**
   * Updates per-role login page background images.
   */
  async updateLoginBackgrounds(loginBackgrounds: Record<string, string | null>): Promise<void> {
    const current = await this.getConfig();
    current.loginBackgrounds = loginBackgrounds;
    await this.publish(current);
  },
};