const dailyUsage = new Map<string, number>()

export function oneAiBucket(key: string) {
  const day = new Date().toISOString().slice(0, 10)
  if (dailyUsage.size > 5000) {
    for (const k of dailyUsage.keys()) {
      if (!k.endsWith(':' + day)) dailyUsage.delete(k)
    }
  }
  return `${key}:${day}`
}

export function getOneAiUsed(key: string): number {
  return dailyUsage.get(oneAiBucket(key)) || 0
}

export function incrementOneAiUsed(key: string): number {
  const bucket = oneAiBucket(key)
  const next = (dailyUsage.get(bucket) || 0) + 1
  dailyUsage.set(bucket, next)
  return next
}
