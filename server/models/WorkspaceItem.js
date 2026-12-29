const workspaceRoutes = require('./routes/workspaceRoutes');

app.use(tenantResolver);                 // must come first
app.use('/api/auth', authRoutes);
app.use('/api/workspace', workspaceRoutes);