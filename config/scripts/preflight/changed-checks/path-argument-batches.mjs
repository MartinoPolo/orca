// Windows caps a command line near 32K characters; a scan over more paths runs in batches.
const MAX_PATH_ARGUMENT_CHARS = 24_000

/** Splits paths into batches whose joined length stays under the Windows command-line cap. */
export function batchPathArguments(paths, maxChars = MAX_PATH_ARGUMENT_CHARS) {
  const batches = [[]]
  let batchLength = 0
  for (const filePath of paths) {
    const argumentLength = filePath.length + 1
    if (batches.at(-1).length > 0 && batchLength + argumentLength > maxChars) {
      batches.push([])
      batchLength = 0
    }
    batches.at(-1).push(filePath)
    batchLength += argumentLength
  }
  return batches
}
