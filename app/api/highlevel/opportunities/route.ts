import { NextRequest, NextResponse } from 'next/server';
import { createHighLevelService, getHighLevelClient } from '@/lib/highlevel-client';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const locationId = searchParams.get('locationId');

    if (!locationId) {
      return NextResponse.json(
        { error: 'Location ID is required' },
        { status: 400 }
      );
    }

    const service = createHighLevelService(locationId);
    const opportunities = await service.getOpportunities();
    
    return NextResponse.json({
      success: true,
      opportunities: opportunities.opportunities || [],
      meta: {
        total: opportunities.meta?.total || 0,
        count: opportunities.opportunities?.length || 0,
      },
    });
  } catch (error) {
    console.error('Error fetching HighLevel opportunities:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch opportunities',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { locationId, ...opportunityData } = body;

    if (!locationId) {
      return NextResponse.json(
        { error: 'Location ID is required' },
        { status: 400 }
      );
    }

    // If creating a new opportunity
    if (opportunityData.name && opportunityData.contactId) {
      const client = getHighLevelClient();
      const service = createHighLevelService(locationId);
      const newOpportunity = await service.createOpportunity(opportunityData);

      return NextResponse.json({
        success: true,
        opportunity: newOpportunity,
      });
    }

    // Otherwise, fetch opportunities
    const service = createHighLevelService(locationId);
    const opportunities = await service.getOpportunities();
    
    return NextResponse.json({
      success: true,
      opportunities: opportunities.opportunities || [],
      meta: {
        total: opportunities.meta?.total || 0,
        count: opportunities.opportunities?.length || 0,
      },
    });
  } catch (error) {
    console.error('Error with HighLevel opportunities:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to process opportunities request',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
