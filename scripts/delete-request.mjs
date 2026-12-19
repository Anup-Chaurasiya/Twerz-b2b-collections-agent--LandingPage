import { createInterface } from 'node:readline/promises'
import { contactKey } from '../src/pilot.ts'
import { deleteVerified, storagePaths } from '../server/retention.mjs'

if (!process.stdin.isTTY || !process.stdout.isTTY || process.argv.length !== 2) {
  throw new Error('Run privately without arguments. Never put contact details in shell history.')
}
const terminal = createInterface({ input: process.stdin, output: process.stdout })
try {
  const paths = storagePaths(process.env)
  const contact = contactKey(await terminal.question('Original email or phone number: '))
  if (!contact) throw new Error()
  const confirmed = await terminal.question(
    'After verifying control via the original email or phone, type VERIFIED DELETE to proceed: ')
  deleteVerified(paths, contact, confirmed === 'VERIFIED DELETE')
  console.log('Removal recorded. Matching request and follow-up jobs cleared.')
} catch {
  console.error('Removal not confirmed. Check verification, contact and private storage.')
  process.exitCode = 1
} finally {
  terminal.close()
}
