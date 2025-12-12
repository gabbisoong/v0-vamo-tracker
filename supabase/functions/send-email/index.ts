const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const body = await req.json();
  const { to, subject, html, from = 'onboarding@resend.dev' } = body;

  const params = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from,
      to,
      subject,
      html,
    }),
  };

  // Uncomment for debugging
  // console.log(`Params: ${JSON.stringify(params)}`)

  const res = await fetch('https://api.resend.com/emails', params);
  const data = await res.json()

  if (res.ok)
    console.log(`Email responded ok. Data: ${JSON.stringify(data)}`);
  else {
    console.error('Email delivery failed', { status: res.status, statusText: res.statusText });
    throw new Error('Email delivery failed', { cause: res.statusText });
  }

  return new Response(JSON.stringify(data), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
    },
  })
}

Deno.serve(handler)
