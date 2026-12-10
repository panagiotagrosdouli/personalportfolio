/** Replies may arrive after an in-flight image pair was cleared by a
 * mode change, visibility loss, landing or WebGL teardown. Only the exact
 * active request may release the worker slot or update the estimator. */
export function isCurrentVisionReply<T extends {id:number}>(pending:T|undefined,replyId:number):pending is T{
 return pending!==undefined&&Number.isSafeInteger(replyId)&&pending.id===replyId;
}
