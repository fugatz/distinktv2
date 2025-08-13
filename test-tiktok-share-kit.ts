#!/usr/bin/env tsx

/**
 * Test TikTok Share Kit functionality
 * Run with: npx tsx test-tiktok-share-kit.ts
 */

import { describe, test, expect } from '@jest/globals';

// Mock the DOM environment for testing
global.window = {
  open: jest.fn(),
  TikTok: undefined,
  document: {
    createElement: jest.fn(() => ({
      src: '',
      async: false,
      crossOrigin: '',
      onload: null,
      onerror: null,
    })),
    head: {
      appendChild: jest.fn(),
    },
  },
} as any;

// Import after setting up mocks
import { tiktokShareKit } from './client/src/utils/tiktok-share-kit';

describe('TikTok Share Kit', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should properly format creator ID from number', () => {
    const creatorId = 123;
    const expectedUrl = 'https://distinkt.co/portfolio/creator/123';
    
    // Test the sharePortfolio method
    tiktokShareKit.sharePortfolio(creatorId);
    
    // Verify window.open was called with correct URL format
    expect(global.window.open).toHaveBeenCalledWith(
      expect.stringContaining('url=https%3A%2F%2Fdistinkt.co%2Fportfolio%2Fcreator%2F123'),
      'tiktok-share',
      'width=600,height=700,scrollbars=yes,resizable=yes'
    );
  });

  test('should properly format creator ID from string', () => {
    const creatorId = '456';
    const expectedUrl = 'https://distinkt.co/portfolio/creator/456';
    
    tiktokShareKit.sharePortfolio(creatorId);
    
    expect(global.window.open).toHaveBeenCalledWith(
      expect.stringContaining('url=https%3A%2F%2Fdistinkt.co%2Fportfolio%2Fcreator%2F456'),
      'tiktok-share',
      'width=600,height=700,scrollbars=yes,resizable=yes'
    );
  });

  test('should handle object with id property', () => {
    const creatorId = { id: 789 };
    
    tiktokShareKit.sharePortfolio(creatorId as any);
    
    expect(global.window.open).toHaveBeenCalledWith(
      expect.stringContaining('url=https%3A%2F%2Fdistinkt.co%2Fportfolio%2Fcreator%2F789'),
      'tiktok-share',
      'width=600,height=700,scrollbars=yes,resizable=yes'
    );
  });

  test('should handle object with creatorId property', () => {
    const creatorId = { creatorId: 999 };
    
    tiktokShareKit.sharePortfolio(creatorId as any);
    
    expect(global.window.open).toHaveBeenCalledWith(
      expect.stringContaining('url=https%3A%2F%2Fdistinkt.co%2Fportfolio%2Fcreator%2F999'),
      'tiktok-share',
      'width=600,height=700,scrollbars=yes,resizable=yes'
    );
  });

  test('should include custom description and hashtags', () => {
    const creatorId = 123;
    const config = {
      desc: 'Check out my amazing work!',
      hashtag: 'portfolio,creative,design'
    };
    
    tiktokShareKit.sharePortfolio(creatorId, config);
    
    expect(global.window.open).toHaveBeenCalledWith(
      expect.stringContaining('desc=Check%20out%20my%20amazing%20work!'),
      'tiktok-share',
      'width=600,height=700,scrollbars=yes,resizable=yes'
    );
    
    expect(global.window.open).toHaveBeenCalledWith(
      expect.stringContaining('hashtag=portfolio%2Ccreative%2Cdesign'),
      'tiktok-share',
      'width=600,height=700,scrollbars=yes,resizable=yes'
    );
  });
});

console.log('✅ TikTok Share Kit tests defined. Run with: npm test or npx jest test-tiktok-share-kit.ts');