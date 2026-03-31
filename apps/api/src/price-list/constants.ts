export const PRICE_LIST_QUEUE = 'price-list'

export const PRICE_LIST_JOB = 'process'

/** How many BullMQ workers process jobs in parallel (each spawns a worker thread) */
export const PRICE_LIST_CONCURRENCY = parseInt(process.env.PRICE_LIST_CONCURRENCY ?? '2', 10)

/** Temp directory for uploaded files */
export const UPLOAD_DIR = process.env.UPLOAD_DIR ?? '/tmp/sip-uploads'
