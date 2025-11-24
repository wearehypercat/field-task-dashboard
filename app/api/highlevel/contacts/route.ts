import { NextRequest, NextResponse } from 'next/server';
import { createHighLevelService } from '@/lib/highlevel-client';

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
    const contacts = await service.getContacts();
    
    return NextResponse.json({
      success: true,
      contacts: contacts.contacts || [],
      meta: {
        total: contacts.meta?.total || 0,
        count: contacts.contacts?.length || 0,
      },
    });
  } catch (error) {
    console.error('Error fetching HighLevel contacts:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch contacts',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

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

    const service = createHighLevelService(locationId);
    const contacts = await service.getContacts();
    
    return NextResponse.json({
      success: true,
      contacts: contacts.contacts || [],
      meta: {
        total: contacts.meta?.total || 0,
        count: contacts.contacts?.length || 0,
      },
    });
  } catch (error) {
    console.error('Error fetching HighLevel contacts:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch contacts',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
