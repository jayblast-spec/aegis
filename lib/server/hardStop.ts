import type { Queryable } from './db'

/** Written to the append-only log. The latest of these two reasons is the workspace switch. */
export const HARD_STOP_ON = 'Emergency Hard Stop activated by human owner'
export const HARD_STOP_OFF = 'Emergency Hard Stop resumed by human owner'
/** Returned on every blocked action while the stop is on. */
export const HARD_STOP_REASON = 'Emergency Hard Stop active: blocked by human owner'

/**
 * Hard Stop is stored as log lines, not a new column, so the current database
 * can enforce it without a migration. Prior rules stay on each policy and
 * apply again as soon as the resume line is the latest one.
 */
export async function hardStopActive(q: Queryable, ownerId: string): Promise<boolean> {
  const { rows } = await q.query<{ reason: string }>(
    `select reason from aegis.decision_log
      where owner_id = $1 and reason in ($2, $3)
      order by id desc
      limit 1`,
    [ownerId, HARD_STOP_ON, HARD_STOP_OFF],
  )
  return rows[0]?.reason === HARD_STOP_ON
}
