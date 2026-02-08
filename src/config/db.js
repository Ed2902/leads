// db.js (ESM)
import mongoose from 'mongoose'

function buildMongoUri() {
  const {
    // 1) URI completa (tiene prioridad)
    MONGODB_URI,

    // 2) Formato "Coolify / otro sistema"
    MONGO_URI,
    MONGO_USER,
    MONGO_PASS,
    AUTH_SOURCE,

    // 3) Formato alterno (por si lo usas en otros entornos)
    DB_HOST,
    DB_PORT,
    DB_USER,
    DB_PASS,

    // Nombre de BD
    DB_NAME,
    MONGODB_DB_NAME,
  } = process.env

  const dbName = DB_NAME || MONGODB_DB_NAME
  const authSource = AUTH_SOURCE

  // A) Si ya te llega completa, úsala tal cual
  if (MONGODB_URI) return MONGODB_URI

  // B) Si tienes MONGO_URI (ej: mongodb://<host>:27017)
  //    construimos la URI final con credenciales y dbName
  if (MONGO_URI) {
    const base = MONGO_URI.replace(/\/+$/, '') // quitar "/" al final si existe
    if (MONGO_USER && MONGO_PASS) {
      // Convertir mongodb://host:27017 -> mongodb://user:pass@host:27017
      const withAuth = base.replace(
        /^mongodb:\/\//,
        `mongodb://${encodeURIComponent(MONGO_USER)}:${encodeURIComponent(
          MONGO_PASS
        )}@`
      )
      return dbName
        ? `${withAuth}/${dbName}?authSource=${encodeURIComponent(authSource)}`
        : `${withAuth}/?authSource=${encodeURIComponent(authSource)}`
    }
    // Sin user/pass (no recomendado, pero soportado)
    return dbName ? `${base}/${dbName}` : base
  }

  // C) Compatibilidad: DB_HOST/DB_PORT/DB_USER/DB_PASS
  const host = DB_HOST || '127.0.0.1'
  const port = DB_PORT || '27017'

  if (DB_USER && DB_PASS) {
    const user = encodeURIComponent(DB_USER)
    const pass = encodeURIComponent(DB_PASS)
    return `mongodb://${user}:${pass}@${host}:${port}/${dbName}?authSource=${encodeURIComponent(
      authSource
    )}`
  }

  return `mongodb://${host}:${port}/${dbName}`
}

export async function connectDB() {
  const dbName = process.env.DB_NAME || process.env.MONGODB_DB_NAME
  const uri = buildMongoUri()

  mongoose.set('strictQuery', true)

  mongoose.connection.on('connected', () =>
    console.log(`✅ MongoDB conectado${dbName ? ` (db ${dbName})` : ''}`)
  )
  mongoose.connection.on('error', err =>
    console.error('❌ Error MongoDB:', err.message)
  )
  mongoose.connection.on('disconnected', () =>
    console.log('⚠️  MongoDB desconectado')
  )

  await mongoose.connect(uri, dbName ? { dbName } : undefined)
}
