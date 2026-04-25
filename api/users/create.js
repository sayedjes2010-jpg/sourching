const { supabase, cors, auth } = require('../_lib');

module.exports = async (req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const user = await auth(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const { data: caller } = await supabase
      .from('profiles').select('role').eq('id', user.id).single();
    if (!caller || caller.role !== 'admin')
      return res.status(403).json({ error: 'Admin access required' });

    const { email, password, full_name, role, permissions } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: 'Email and password are required' });

    const { data, error } = await supabase.auth.admin.createUser({
      email, password, email_confirm: true,
      user_metadata: { full_name: full_name || '' },
    });
    if (error) return res.status(400).json({ error: error.message });

    if (data.user?.id) {
      await supabase.from('profiles').upsert({
        id:          data.user.id,
        email,
        full_name:   full_name || '',
        role:        role || 'manager',
        permissions: role === 'admin' ? {} : (permissions || {}),
      });
    }

    res.json({ user: data.user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Failed to create user' });
  }
};
