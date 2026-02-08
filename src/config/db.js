import mongoose from 'mongoose'

function buildMongoUri() {
  const {
    MONGODB_URI,
    MONGO_URI,
    MONGO_USER,
    MONGO_PASS,
    AUTH_SOURCE,
    DB_HOST,
    DB_PORT,
    DB_USER,
    DB_PASS,
    DB_NAME,
    MONGODB_DB_NAME,
  } = process.env

  const dbName = DB_NAME || MONGODB_DB_NAME || ''
  // Si AUTH_SOURCE no existe, usamos el mismo dbName como fallback
  const authSource = AUTH_SOURCE || dbName

  // A) Prioridad absoluta a la URI completa
  if (MONGODB_URI) return MONGODB_URI

  // B) Construcción basada en MONGO_URI (Coolify/Docker)
  if (MONGO_URI) {
    const base = MONGO_URI.replace(/\/+$/, '')
    if (MONGO_USER && MONGO_PASS) {
      const withAuth = base.replace(
        /^mongodb:\/\//,
        `mongodb://${encodeURIComponent(MONGO_USER)}:${encodeURIComponent(MONGO_PASS)}@`
      )
      const query = authSource
        ? `?authSource=${encodeURIComponent(authSource)}`
        : ''
      return `${withAuth}/${dbName}${query}`
    }
    return dbName ? `${base}/${dbName}` : base
  }

  // C) Construcción manual clásica
  const host = DB_HOST || '127.0.0.1'
  const port = DB_PORT || '27017'

  if (DB_USER && DB_PASS) {
    const user = encodeURIComponent(DB_USER)
    const pass = encodeURIComponent(DB_PASS)
    const query = authSource
      ? `?authSource=${encodeURIComponent(authSource)}`
      : ''
    return `mongodb://${user}:${pass}@${host}:${port}/${dbName}${query}`
  }

  return `mongodb://${host}:${port}/${dbName}`
}

export async function connectDB() {
  const uri = buildMongoUri()

  // Debug opcional: quita el comentario si sigues teniendo problemas
  // console.log('Intentando conectar a:', uri)

  mongoose.set('strictQuery', true)

  // Eventos de monitoreo
  mongoose.connection.on('connected', () =>
    console.log(`✅ MongoDB conectado exitosamente`)
  )
  mongoose.connection.on('error', err =>
    console.error('❌ Error MongoDB:', err.message)
  )
  mongoose.connection.on('disconnected', () =>
    console.log('⚠️  MongoDB desconectado')
  )

  try {
    // IMPORTANTE: Ya no pasamos { dbName } aquí porque la URI ya lo incluye.
    // Pasar ambos causa el error 'leads/leads'.
    await mongoose.connect(uri)
  } catch (error) {
    console.error('❌ Fallo crítico en la conexión:', error.message)
    process.exit(1)
  }
}
