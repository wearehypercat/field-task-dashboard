import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3'

interface HighLevelPipelineStage {
  id: string
  name: string
  position: number
}

interface HighLevelPipeline {
  id: string
  name: string
  locationId: string
  stages: HighLevelPipelineStage[]
  dateAdded?: string
  dateUpdated?: string
}

interface HighLevelPipelinesResponse {
  pipelines: HighLevelPipeline[]
}

/**
 * Fetch pipelines from HighLevel API
 */
async function fetchHighLevelPipelines(
  accessToken: string,
  locationId: string
): Promise<HighLevelPipelinesResponse> {
  const response = await fetch(
    `https://services.leadconnectorhq.com/opportunities/pipelines?locationId=${locationId}`,
    {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Version': '2021-07-28',
        'Content-Type': 'application/json',
      },
    }
  )

  if (!response.ok) {
    throw new Error(`HighLevel API error: ${response.statusText}`)
  }

  const data = await response.json()

  return {
    pipelines: data.pipelines || [],
  }
}

/**
 * Map HighLevel pipeline to Pipeline model
 */
function mapPipelineToDB(
  pipeline: HighLevelPipeline,
  organizationId: string
) {
  return {
    id: `pipeline_${pipeline.id}`,
    organization_id: organizationId,
    highlevel_pipeline_id: pipeline.id,
    name: pipeline.name,
    stages: pipeline.stages.map(stage => ({
      id: stage.id,
      name: stage.name,
      position: stage.position,
    })),
    last_synced_at: new Date().toISOString(),
  }
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    })
  }

  try {
    // Parse request body
    const { accessToken, locationId, organizationId } = await req.json()

    if (!accessToken || !locationId || !organizationId) {
      return new Response(
        JSON.stringify({
          error: 'Missing required fields: accessToken, locationId, organizationId',
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Fetch pipelines from HighLevel
    console.log(`Fetching pipelines from HighLevel for location: ${locationId}`)
    const { pipelines } = await fetchHighLevelPipelines(accessToken, locationId)
    console.log(`Fetched ${pipelines.length} pipelines from HighLevel`)

    let synced = 0
    const errors: string[] = []

    // Sync each pipeline to database
    for (const pipeline of pipelines) {
      try {
        const pipelineData = mapPipelineToDB(pipeline, organizationId)

        // Check if pipeline already exists by highlevel_pipeline_id
        const { data: existingPipelines, error: checkError } = await supabase
          .from('pipelines')
          .select('id')
          .eq('highlevel_pipeline_id', pipeline.id)
          .eq('organization_id', organizationId)

        if (checkError) throw checkError

        if (existingPipelines && existingPipelines.length > 0) {
          // Update existing pipeline
          const existingPipeline = existingPipelines[0]
          const { error: updateError } = await supabase
            .from('pipelines')
            .update({
              ...pipelineData,
              updated_at: new Date().toISOString(),
            })
            .eq('id', existingPipeline.id)

          if (updateError) throw updateError
        } else {
          // Create new pipeline
          const { error: insertError } = await supabase
            .from('pipelines')
            .insert([pipelineData])

          if (insertError) throw insertError
        }

        synced++
      } catch (error) {
        console.error(`Error syncing pipeline ${pipeline.id}:`, error)
        errors.push(`Failed to sync ${pipeline.name || pipeline.id}`)
      }
    }

    console.log(`Successfully synced ${synced} pipelines`)

    return new Response(
      JSON.stringify({
        success: true,
        synced,
        total: pipelines.length,
        errors,
        message: `Successfully synced ${synced} of ${pipelines.length} pipelines from HighLevel`,
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    )
  } catch (error) {
    console.error('Error in sync function:', error)
    return new Response(
      JSON.stringify({
        error: error.message || 'Failed to sync pipelines from HighLevel',
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    )
  }
})
