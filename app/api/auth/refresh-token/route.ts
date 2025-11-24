import { NextRequest, NextResponse } from 'next/server'
import { refreshHighLevelToken, getValidHighLevelToken } from '@/lib/highlevel-token-refresh'

/**
 * Manually trigger a token refresh for testing/debugging
 */
export async function POST(req: NextRequest) {
  try {
    console.log('[Manual Refresh] Starting token refresh...')

    const result = await refreshHighLevelToken()

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: 'Token refreshed successfully',
        expiresAt: result.expiresAt,
      })
    } else {
      return NextResponse.json({
        success: false,
        error: result.error,
      }, { status: 400 })
    }
  } catch (error: any) {
    console.error('[Manual Refresh] Error:', error)
    return NextResponse.json({
      success: false,
      error: error.message || 'Failed to refresh token'
    }, { status: 500 })
  }
}

/**
 * Get current token status
 */
export async function GET(req: NextRequest) {
  try {
    const tokenData = await getValidHighLevelToken()

    if (tokenData) {
      return NextResponse.json({
        valid: true,
        message: 'Valid token available',
        tokenPreview: tokenData.accessToken.substring(0, 20) + '...',
        locationId: tokenData.locationId
      })
    } else {
      return NextResponse.json({
        valid: false,
        message: 'No valid token available',
      })
    }
  } catch (error: any) {
    return NextResponse.json({
      error: error.message
    }, { status: 500 })
  }
}
