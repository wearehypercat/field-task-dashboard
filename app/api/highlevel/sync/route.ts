import { NextRequest, NextResponse } from 'next/server';
import { performFullSync } from '@/lib/highlevel-sync';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { locationId } = body;

    if (!locationId) {
      return NextResponse.json(
        { error: 'Location ID is required' },
        { status: 400 }
      );
    }

    const { jobs, customers } = await performFullSync(locationId);
    
    return NextResponse.json({
      success: true,
      data: {
        jobs,
        customers,
      },
      meta: {
        jobsCount: jobs.length,
        customersCount: customers.length,
        syncTime: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error during HighLevel sync:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to sync HighLevel data',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// GET endpoint for checking sync status
export async function GET() {
  return NextResponse.json({
    success: true,
    message: 'HighLevel sync endpoint is ready',
    timestamp: new Date().toISOString(),
  });
}
