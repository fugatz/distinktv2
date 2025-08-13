/**
 * TikTok Display API utilities for content management
 */

interface TikTokDisplayConfig {
  creatorId: number;
  accessToken?: string;
}

export class TikTokDisplayAPI {
  private static instance: TikTokDisplayAPI;
  private isInitialized = false;

  public static getInstance(): TikTokDisplayAPI {
    if (!TikTokDisplayAPI.instance) {
      TikTokDisplayAPI.instance = new TikTokDisplayAPI();
    }
    return TikTokDisplayAPI.instance;
  }

  /**
   * Initialize TikTok Display API
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      this.isInitialized = true;
      console.log('✅ [TIKTOK] Display API initialized successfully');
    } catch (error) {
      console.error('❌ [TIKTOK] Failed to initialize Display API:', error);
      throw error;
    }
  }

  /**
   * Add TikTok content using Display API - fetches user's videos
   */
  public async addTikTokContent(creatorId: number | string): Promise<void> {
    try {
      // Ensure creatorId is properly formatted
      const validCreatorId = typeof creatorId === 'object' ? 
        (creatorId as any)?.id || (creatorId as any)?.creatorId || String(creatorId) : 
        String(creatorId);

      console.log('📥 [TIKTOK] Fetching TikTok content for creator:', validCreatorId);

      // Call backend API to fetch and import TikTok videos
      const response = await fetch(`/api/tiktok/videos/${validCreatorId}`, {
        method: 'GET',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to fetch TikTok videos');
      }

      const data = await response.json();
      console.log('✅ [TIKTOK] Successfully fetched TikTok videos:', data.videos?.length || 0);
      
      return data;
    } catch (error) {
      console.error('❌ [TIKTOK] Add content failed:', error);
      throw new Error(`Failed to add TikTok content: ${error}`);
    }
  }

  /**
   * Check TikTok connection status
   */
  public async checkConnectionStatus(creatorId: number | string): Promise<any> {
    try {
      const validCreatorId = typeof creatorId === 'object' ? 
        (creatorId as any)?.id || (creatorId as any)?.creatorId || String(creatorId) : 
        String(creatorId);

      const response = await fetch(`/api/tiktok/status/${validCreatorId}`, {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to check TikTok status');
      }

      return await response.json();
    } catch (error) {
      console.error('❌ [TIKTOK] Status check failed:', error);
      throw error;
    }
  }


}



// Export singleton instance
export const tiktokDisplayAPI = TikTokDisplayAPI.getInstance();