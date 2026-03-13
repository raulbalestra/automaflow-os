import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

Deno.serve(async () => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  const targetEmail = 'vinicyusmalucelli6@gmail.com'

  // Check if user already exists
  const { data: userList } = await supabase.auth.admin.listUsers()
  const exists = userList?.users?.find(u => u.email === targetEmail)

  if (exists) {
    return new Response(JSON.stringify({ message: 'Admin user already exists', id: exists.id }), {
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email: targetEmail,
    password: 'GearTech@123',
    email_confirm: true,
    user_metadata: { name: 'Vinicyus Malucelli', role: 'admin' },
  })

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  return new Response(JSON.stringify({ message: 'Admin user created', id: data.user.id }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
